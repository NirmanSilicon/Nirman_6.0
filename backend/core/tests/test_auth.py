import pytest
from rest_framework.test import APIClient
from django.contrib.auth.models import User
from django.test import override_settings


@pytest.mark.django_db
class TestAuthenticationAPI:
    def setup_method(self):
        self.client = APIClient()

    @override_settings(DEMO_AUTH_ENABLED=True)
    def test_google_auth_demo_success(self):
        response = self.client.post("/api/v1/auth/google/", {
            "email": "aditya.bisoi@gmail.com",
            "name": "Aditya Bisoi",
            "role": "OPERATOR"
        }, format="json")
        assert response.status_code == 200
        data = response.json()
        assert "token" in data
        assert data["user"]["email"] == "aditya.bisoi@gmail.com"
        assert data["user"]["role"] == "OPERATOR"
        assert User.objects.filter(email="aditya.bisoi@gmail.com").exists()

    @override_settings(DEMO_AUTH_ENABLED=False)
    def test_google_auth_demo_disabled(self):
        response = self.client.post("/api/v1/auth/google/", {
            "email": "someone@example.com",
            "role": "OPERATOR"
        }, format="json")
        assert response.status_code == 503

    @override_settings(DEMO_AUTH_ENABLED=False)
    def test_non_demo_signup_cannot_assign_operator(self):
        signup = self.client.post("/api/v1/auth/signup/", {
            "email": "new.user@example.com",
            "name": "New User",
            "password": "securepassword123",
            "role": "OPERATOR"
        }, format="json")
        assert signup.status_code == 201
        assert signup.json()["user"]["role"] == "PASSENGER"

        login = self.client.post("/api/v1/auth/login/", {
            "email": "new.user@example.com",
            "password": "securepassword123",
            "role": "OPERATOR"
        }, format="json")
        assert login.status_code == 200
        assert login.json()["user"]["role"] == "PASSENGER"

    @override_settings(DEMO_AUTH_ENABLED=True)
    def test_email_signup_and_login_flow(self):
        # 1. Sign up
        signup_res = self.client.post("/api/v1/auth/signup/", {
            "email": "planner.demo@transit.gov",
            "name": "Urban Planner",
            "password": "securepassword123",
            "role": "PLANNER"
        }, format="json")
        assert signup_res.status_code == 201
        signup_data = signup_res.json()
        token = signup_data["token"]
        assert signup_data["user"]["role"] == "PLANNER"

        # 2. Login
        login_res = self.client.post("/api/v1/auth/login/", {
            "email": "planner.demo@transit.gov",
            "password": "securepassword123",
            "role": "PLANNER"
        }, format="json")
        assert login_res.status_code == 200
        login_data = login_res.json()
        assert login_data["user"]["email"] == "planner.demo@transit.gov"

        # 3. Check /me with token
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {token}")
        me_res = self.client.get("/api/v1/auth/me/")
        assert me_res.status_code == 200
        me_data = me_res.json()
        assert me_data["user"]["email"] == "planner.demo@transit.gov"
        assert me_data["user"]["role"] == "PLANNER"

    def test_invalid_login_rejected(self):
        response = self.client.post("/api/v1/auth/login/", {
            "email": "nonexistent@gmail.com",
            "password": "wrongpassword"
        }, format="json")
        assert response.status_code == 401
