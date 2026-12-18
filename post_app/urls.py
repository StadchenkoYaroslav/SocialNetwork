from django.urls import path
from .views import *

urlpatterns = [
    path("", PostView.as_view(), name="my_posts"),
    path("create/", CreatePostView.as_view(), name="create_post"),
    path("profile/<int:profile_id>/", ProfileView.as_view(), name="profile")
]