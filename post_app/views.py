
from django.views.generic import TemplateView, CreateView
from django.contrib.auth.mixins import LoginRequiredMixin
from .forms import PostForm
from django.http import JsonResponse
from .models import *
from django.core.paginator import Paginator
from django.template.loader import render_to_string
from django.contrib.auth import get_user_model
from django.shortcuts import get_object_or_404
from user_app.utils.get_friend_sections import get_friend_status



class PostView(LoginRequiredMixin, TemplateView):
    template_name = 'post_app/posts.html'

    def get_context_data(self, **kwargs):
        context = super().get_context_data(**kwargs)

        context["tags"] = Tag.objects.all()[:10]

        posts = (
            Post.objects
            .filter(author=self.request.user)
            .select_related("author")
            .prefetch_related("tags", "images")
            .order_by("-id")
        )

        paginator = Paginator(posts, 10)
        page_number = self.request.GET.get("page", 1)
        page_obj = paginator.get_page(page_number)

        context["posts"] = page_obj.object_list

        return context

    def get(self, request, *args, **kwargs):
        if request.headers.get("X-Requested-With") == "XMLHttpRequest":
            page_number = request.GET.get("page", 1)

            posts = (
                Post.objects
                .filter(author=request.user)
                .select_related("author")
                .prefetch_related("tags", "images")
                .order_by("-id")
            )

            paginator = Paginator(posts, 10)

            if int(page_number) > paginator.num_pages:
                return JsonResponse({"success": False})

            post_list = paginator.get_page(page_number)

            html = render_to_string(
                "post_app/post_list.html",
                {"posts": post_list},
                request=request
            )

            return JsonResponse({
                "success": True,
                "html": html
            })

        return super().get(request, *args, **kwargs)

class CreatePostView(LoginRequiredMixin, CreateView):
    form_class = PostForm
    http_method_names = ["post"]

    def get_form_kwargs(self):
        kwargs = super().get_form_kwargs()
        kwargs['author'] = self.request.user
        return kwargs

    def form_valid(self, form):
        form.save()

        return JsonResponse({"success": True})

    def form_invalid(self, form):
        return JsonResponse({
            "success": False,
            "errors": form.errors.get_json_data()
        })

class ProfileView(LoginRequiredMixin, TemplateView):
    template_name = "post_app/profile.html"

    def get_context_data(self, **kwargs):
        context = super().get_context_data(**kwargs)

        profile = get_object_or_404(
            get_user_model(),
            id=self.kwargs["profile_id"]
        )

        posts = (
            Post.objects
            .filter(author=profile)
            .select_related("author")
            .prefetch_related("tags", "images")
            .order_by("-id")
        )

        context["profile"] = profile
        context["posts"] = Paginator(posts, 10).get_page(1).object_list
        context["friend_status"] = get_friend_status(
            self.request.user,
            profile
        )

        return context