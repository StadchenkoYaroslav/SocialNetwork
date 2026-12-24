from django.shortcuts import render

# Create your views here.

from django.contrib.auth.mixins import LoginRequiredMixin
from django.views.generic import TemplateView
from .forms import ProfileInfoForm, AvatarForm, SignatureForm, AccountForm
from .models import Profile


class SettingsView(LoginRequiredMixin, TemplateView):
    template_name = "profile_app/settings.html"

    def get_context_data(self, **kwargs):
        context = super().get_context_data(**kwargs)

        profile, _ = Profile.objects.get_or_create(user=self.request.user)

        context["profile_info_form"] = ProfileInfoForm(instance=profile)
        context["avatar_form"] = AvatarForm(instance=profile)
        context["signature_form"] = SignatureForm(instance=profile)
        context["account_form"] = AccountForm(instance=self.request.user)

        return context