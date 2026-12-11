
from django.views.generic import TemplateView, CreateView
from django.contrib.auth.mixins import LoginRequiredMixin
from django.http import JsonResponse
from django import forms
from django.db import transaction
from django.core.files.base import ContentFile
from django.core.paginator import Paginator
from django.template.loader import render_to_string

from PIL import Image
from io import BytesIO

from .models import *


MAX_COMPRESSED_IMAGE_SIZE = 5 * 1024 * 1024


class PostForm(forms.ModelForm):
    tags = forms.ModelMultipleChoiceField(
        queryset=Tag.objects.all(),
        required=False
    )
    new_tags = forms.CharField(required=False)
    links = forms.CharField(required=False)
    images = forms.ImageField(required=False)

    class Meta:
        model = Post
        fields = ['title', 'topic', 'content']

    def __init__(self, *args, author=None, **kwargs):
        super().__init__(*args, **kwargs)
        self.author = author

    def clean_new_tags(self):
        result = []

        for tag in self.data.getlist("new_tags"):
            tag = tag.strip()

            if len(tag) > 30:
                raise forms.ValidationError(
                    "Тег не может быть длиннее 30-и символов"
                )

            if tag and tag not in result:
                result.append(tag)

        return result

    def clean_links(self):
        result = []

        for link in self.data.getlist("links"):
            link = link.strip()

            if link:
                result.append(forms.URLField().clean(link))

        return result

    def clean_images(self):
        files = self.files.getlist("images")

        if len(files) > 10:
            raise forms.ValidationError(
                'Кількість зображень має бути менше 10'
            )

        for image in files:
            forms.ImageField().clean(image)
            image.seek(0)

        return files

    @transaction.atomic
    def save(self, commit=True):
        post = super().save(commit=False)
        post.author = self.author

        if commit:
            post.save()
            post.tags.set(self.cleaned_data['tags'])

            for tag_name in self.cleaned_data['new_tags']:
                tag, _ = Tag.objects.get_or_create(name=tag_name)
                post.tags.add(tag)

            for url in self.cleaned_data['links']:
                PostLink.objects.create(
                    post=post,
                    url=url
                )

            for image in self.cleaned_data['images']:
                PostImage.objects.create(
                    post=post,
                    original_image=image,
                    compressed_image=self.compress_image(image)
                )

        return post

    def compress_image(self, uploaded_image):
        uploaded_image.seek(0)
        image = Image.open(uploaded_image).convert("RGB")

        quality = 85
        width, height = image.size

        while True:
            buffer = BytesIO()

            image.save(
                buffer,
                format="JPEG",
                quality=quality,
                optimize=True
            )

            if buffer.tell() < MAX_COMPRESSED_IMAGE_SIZE:
                break

            if quality > 35:
                quality -= 10
            else:
                width = max(1, int(width * 0.9))
                height = max(1, int(height * 0.9))

                image = image.resize(
                    (width, height),
                    Image.Resampling.LANCZOS
                )

        image_name = (
            f"compressed_{uploaded_image.name.rsplit('.', 1)[0]}.jpg"
        )

        return ContentFile(
            buffer.getvalue(),
            name=image_name
        )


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

