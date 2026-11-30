from django.urls import path
from .views import AcceptInviteView, LoginView, MeView, RefreshView, RegisterView

urlpatterns = [
    path("login/", LoginView.as_view(), name="auth-login"),
    path("register/", RegisterView.as_view(), name="auth-register"),
    path("accept-invite/", AcceptInviteView.as_view(), name="auth-accept-invite"),
    path("refresh/", RefreshView.as_view(), name="auth-refresh"),
    path("me/", MeView.as_view(), name="auth-me"),
]
