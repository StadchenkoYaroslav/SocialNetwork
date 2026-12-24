from django.urls import path
from .views import *

urlpatterns = [
    path('register/', RegistrationView.as_view(), name='register'),
    path('login/', CustomLoginView.as_view(), name='login'),
    path('logout/', LogoutView.as_view(next_page='auth'), name='logout'),
    path('verify_code/', VerifyCodeView.as_view(), name='verify_code'),
    path('first_entry/', FirstEntryView.as_view(), name='first_entry'),
    path('', AuthView.as_view(), name='auth'),
    path('main/', MainView.as_view(), name='main'),
    path('friends/', FriendsView.as_view(), name='friends'),
    path('friends/get/', GetFriendSectionView.as_view(), name='get_friends'),
    path('friends/action/', FriendActionView.as_view(), name='friend_action'),
]