
from django.shortcuts import render, redirect
from django.views.generic import *
from django.contrib.auth.views import LoginView, LogoutView
from django.contrib.auth import login
from django.conf import settings
from django.core.mail import send_mail
from django.http import JsonResponse
from django.contrib.auth.mixins import LoginRequiredMixin

from .models import VerifyCode
from .forms import *
from post_app.models import Post, Tag

from django.core.paginator import Paginator
from django.template.loader import render_to_string


class RegistrationView(CreateView):
    form_class = RegisterForm

    def form_valid(self, form):
        user = form.save(commit=False)
        user.is_active = False
        user.save()

        verify_code = VerifyCode.objects.create(
            code=0,
            user=user
        )
        verify_code.generate_code()

        send_mail(
            subject="Verify code",
            message=f"Your code: {verify_code.code}",
            from_email=settings.EMAIL_HOST_USER,
            recipient_list=[user.email],
            fail_silently=True
        )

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