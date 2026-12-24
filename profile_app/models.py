from django.db import models
from user_app.models import User

# Create your models here.

class Profile(models.Model):
    signature = models.ImageField(upload_to="profile_app/signatures/")
    birth_date = models.DateField(blank=True, null=True)
    user = models.OneToOneField(
        User,
        on_delete=models.CASCADE,
        related_name="profile"
    )
    avatar = models.ImageField(upload_to='profile_app/avatars/')
    pseudonym = models.TextField(
        max_length=30,
        unique=True,
        null=True,
        blank=True
    )
    is_image_signature = models.BooleanField(default=False)
    is_text_signature = models.BooleanField(default=False)
\
    def __str__(self):
        return f"<Profile: of {self.user.username}>"