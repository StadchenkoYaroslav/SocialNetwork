
from django.shortcuts import render, redirect, get_object_or_404
from django.views.generic import *
from django.contrib.auth.views import LoginView, LogoutView
from django.contrib.auth import login
from django.conf import settings
from django.core.mail import send_mail
from django.http import JsonResponse, HttpRequest
from django.contrib.auth.mixins import LoginRequiredMixin
from profile_app.models import Profile

from profile_app.models import Profile

from .models import VerifyCode
from .utils.get_friend_sections import (
    get_friend_requests,
    get_friend_recommendations,
    get_friends
)
from .utils.friend_actions import (
    add_friend_request,
    ignore_recommendation,
    accept_friend_request,
    delete_friendship,
    cancel_friend_request,
    reject_friend_request,
)
from .forms import *
from post_app.models import Post, Tag
from django.views import View
from django.urls import reverse
from django.core.paginator import Paginator
from django.template.loader import render_to_string
from django.contrib.auth import get_user_model

User = get_user_model()


class RegistrationView(CreateView):
    form_class = RegisterForm

    def form_valid(self, form):
        user = form.save(commit=False)
        user.is_active = False
        user.save()
        Profile.objects.create(user=user)

        verify_code = VerifyCode.objects.create(
            code=0,
            user=user
        )
        verify_code.generate_code()

        try:
            send_mail(
                subject="Verify code",
                message=f"Your code: {verify_code.code}",
                from_email=settings.EMAIL_HOST_USER,
                recipient_list=[user.email],
                fail_silently=False
            )
        except Exception as error:
            print("EMAIL ERROR:", error)
            return JsonResponse({
                "success": False,
                "message": "Не вдалося надіслати код підтвердження."
            }, status=500)

        self.request.session["email"] = user.email

        return JsonResponse({
            "success": True,
            "email": user.email
        })

    def form_invalid(self, form):
        return JsonResponse({
            "success": False,
            "errors": form.errors.get_json_data()
        })


class CustomLoginView(LoginView):
    form_class = LoginForm

    def form_valid(self, form):
        user = form.get_user()

        if not user.is_active:
            form.add_error(
                None,
                "Користувач не активний. Підтвердіть електронну пошту."
            )
            return self.form_invalid(form)

        login(request=self.request, user=user)

        return JsonResponse({"success": True})

    def form_invalid(self, form):
        return JsonResponse({
            "success": False,
            "errors": form.errors.get_json_data()
        })


class VerifyCodeView(FormView):
    form_class = VerifyCodeForm

    def form_valid(self, form):
        code = form.cleaned_data.get("code")

        verify_code = VerifyCode.objects.filter(
            code=code
        ).first()

        if verify_code and verify_code.is_valid():
            verify_code.user.is_active = True
            verify_code.user.save()

            self.request.session.pop("email", None)
            verify_code.delete()

            return JsonResponse({"success": True})

        form.add_error(
            "code",
            "Такого коду не існує або термін його дії закінчився."
        )

        return self.form_invalid(form)

    def form_invalid(self, form):
        return JsonResponse({
            "success": False,
            "errors": form.errors.get_json_data()
        })

class FirstEntryView(LoginRequiredMixin, FormView):
    form_class = FirstEntryForm
    http_method_names = ["post"]

    def form_valid(self, form):
        user = self.request.user

        user.username = form.cleaned_data.get("username")
        user.save()

        profile, created = Profile.objects.get_or_create(user=user)
        profile.pseudonym = form.cleaned_data.get("pseudonym")
        profile.save()

        return JsonResponse({"success": True})

    def form_invalid(self, form):
        return JsonResponse({"success": False, "errors": form.errors})

class AuthView(TemplateView):
    template_name = "user_app/auth.html"

    def get_context_data(self, **kwargs):
        email = self.request.session.get("email")
        current_form = "register"

        if email:
            user = User.objects.filter(email=email).first()

            if user and not user.is_active:
                current_form = "verify_code"
            else:
                self.request.session.pop("email", None)

        context = {
            "register_form": RegisterForm(),
            "login_form": LoginForm(),
            "verify_code_form": VerifyCodeForm(),
            "current_form": current_form,
            "email": email
        }

        return context


class MainView(LoginRequiredMixin, TemplateView):
    template_name = "user_app/main.html"
    login_url = "auth"

    def get_posts(self):
        return (
            Post.objects
            .select_related("author")
            .prefetch_related("tags", "images", "links")
            .order_by("-id")
        )

    def get_context_data(self, **kwargs):
        context = super().get_context_data(**kwargs)

        context["tags"] = Tag.objects.all()[:10]

        paginator = Paginator(self.get_posts(), 10)
        page_obj = paginator.get_page(1)

        context["posts"] = page_obj.object_list

        return context

    def get(self, request, *args, **kwargs):
        if request.headers.get("X-Requested-With") == "XMLHttpRequest":
            page_number = request.GET.get("page", "1")

            if not page_number.isdigit():
                return JsonResponse({"success": False})

            paginator = Paginator(self.get_posts(), 10)

            if int(page_number) < 1 or int(page_number) > paginator.num_pages:
                return JsonResponse({"success": False})

            page_obj = paginator.page(page_number)

            html = render_to_string(
                "post_app/post_list.html",
                {"posts": page_obj},
                request=request
            )

            return JsonResponse({
                "success": True,
                "html": html
            })

        return super().get(request, *args, **kwargs)

    

class FriendsView(LoginRequiredMixin, TemplateView):
    template_name = "user_app/friends.html"
    login_url = "auth"

    def get_context_data(self, **kwargs):
        context = super().get_context_data(**kwargs)
        context["sections"] = {
            "requests": {
                "title": "Запити",
                "users": get_friend_requests(self.request.user)[:6]
            },
            "recommendations": {
                "title": "Рекомендації",
                "users": get_friend_recommendations(self.request.user)[:6]
            },
            "friends": {
                "title": "Друзі",
                "users": get_friends(self.request.user)[:6]
            },
        }
        return context


class GetFriendSectionView(View):
    paginate_by = 5

    def get(self, request: HttpRequest):
        if request.headers.get("X-Requested-With") == "XMLHttpRequest":
            page_number = request.GET.get("page", 1)
            section_name = request.GET.get("section", 1)

            users = []
            if section_name == "requests":
                users = get_friend_requests(request.user)
            elif section_name == "recommendations":
                users = get_friend_recommendations(request.user)
            elif section_name == "friends":
                users = get_friends(request.user)
            else:
                return JsonResponse({
                    "success": False,
                    "has_next": False
                })

            paginator = Paginator(users, self.paginate_by)

            if int(page_number) > paginator.num_pages:
                return JsonResponse({
                    "success": False,
                    "has_next": False
                })

            friends_list = paginator.get_page(page_number)

            html = render_to_string(
                template_name="user_app/particles/friends/card.html",
                context={
                    "users": friends_list,
                    "section": section_name
                },
                request=request
            )

            return JsonResponse({
                "success": True,
                "html": html,
                "has_next": friends_list.has_next()
            })

        return JsonResponse({
            "success": False,
            "has_next": False
        })

class FriendActionView(LoginRequiredMixin, View):

    def post(self, request, *args, **kwargs):
        action = request.POST.get("action")
        user_id = request.POST.get("user_id")

        another_user = get_object_or_404(User, id=user_id)

        if action == "add":
            add_friend_request(request.user, another_user)

        elif action == "ignore":
            ignore_recommendation(request.user, another_user)

        elif action == "accept":
            accept_friend_request(request.user, another_user)

        elif action == "delete":
            delete_friendship(request.user, another_user)

        elif action == "cancel":
            cancel_friend_request(request.user, another_user)

        elif action == "reject":
            reject_friend_request(request.user, another_user)

        else:
            return JsonResponse({"success": False})

        return JsonResponse({
            "success": True,
            "redirect_url": reverse("friends") if action in ["add", "accept"] else None
        })