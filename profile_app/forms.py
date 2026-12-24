from django import forms
from django.contrib.auth import get_user_model
from .models import Profile

User = get_user_model()


class ProfileInfoForm(forms.ModelForm):
    class Meta:
        model = Profile
        fields = ["pseudonym", "birth_date"]


class AvatarForm(forms.ModelForm):
    class Meta:
        model = Profile
        fields = ["avatar"]


class SignatureForm(forms.ModelForm):
    class Meta:
        model = Profile
        fields = ["signature", "is_image_signature", "is_text_signature"]


class AccountForm(forms.ModelForm):
    class Meta:
        model = User
        fields = ["email"]