import json
import base64
import hashlib
import hmac
import time
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from django.contrib.auth.models import User
from django.conf import settings
from django.utils import timezone


# Simple JWT-like token generator for stateless auth without heavy external deps
SECRET_KEY = settings.SECRET_KEY

ALLOWED_USER_ROLES = {'OPERATOR', 'PASSENGER', 'PLANNER'}


def get_requested_role(request, default_role="PASSENGER"):
    # User-selected roles are for the explicitly enabled hackathon demo only.
    # Outside demo mode, public signup/login cannot self-assign elevated roles.
    if not settings.DEMO_AUTH_ENABLED:
        return default_role
    role = str(request.data.get("role", "OPERATOR")).strip().upper()
    return role if role in ALLOWED_USER_ROLES else None

def generate_user_token(user_id, email, role):
    """Generate a lightweight signature-verified token."""
    header = base64.urlsafe_b64encode(json.dumps({"alg": "HS256", "typ": "JWT"}).encode()).decode().rstrip("=")
    payload = base64.urlsafe_b64encode(json.dumps({
        "user_id": user_id,
        "email": email,
        "role": role,
        "exp": int(time.time()) + (30 * 86400) # 30 days
    }).encode()).decode().rstrip("=")
    sig_input = f"{header}.{payload}"
    signature = hmac.new(SECRET_KEY.encode(), sig_input.encode(), hashlib.sha256).digest()
    sig_str = base64.urlsafe_b64encode(signature).decode().rstrip("=")
    return f"{header}.{payload}.{sig_str}"

def decode_user_token(token):
    """Verify and decode token."""
    try:
        parts = token.split(".")
        if len(parts) != 3:
            return None
        header, payload, signature = parts
        sig_input = f"{header}.{payload}"
        expected_sig = hmac.new(SECRET_KEY.encode(), sig_input.encode(), hashlib.sha256).digest()
        actual_sig = base64.urlsafe_b64decode(signature + "=" * (-len(signature) % 4))
        if not hmac.compare_digest(expected_sig, actual_sig):
            return None
        payload_data = json.loads(base64.urlsafe_b64decode(payload + "=" * (-len(payload) % 4)).decode())
        if payload_data.get("exp", 0) < time.time():
            return None
        return payload_data
    except Exception:
        return None


class GoogleAuthView(APIView):
    """
    Handles Google / Gmail Authentication.
    Supports:
    1. Real Google JWT credentials (from Google Identity Services OAuth)
    2. Simulated / Demo 1-Click Google profiles for fast hackathon jury review
    """
    def post(self, request):
        if not settings.DEMO_AUTH_ENABLED:
            return Response(
                {"error": "Demo Google authentication is disabled. Configure verified Google OAuth before enabling this endpoint."},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )

        role = get_requested_role(request)
        if role is None:
            return Response({"error": "Role must be OPERATOR, PASSENGER, or PLANNER."}, status=status.HTTP_400_BAD_REQUEST)

        credential = request.data.get("credential")
        email = request.data.get("email")
        name = request.data.get("name")
        avatar = request.data.get("avatar")

        # 1. If Google JWT credential provided, attempt decode
        if credential and not email:
            try:
                # Basic decode of Google JWT payload
                parts = credential.split(".")
                if len(parts) >= 2:
                    payload = json.loads(base64.urlsafe_b64decode(parts[1] + "=" * (-len(parts[1]) % 4)).decode())
                    email = payload.get("email")
                    name = payload.get("name", name or email.split("@")[0])
                    avatar = payload.get("picture", avatar)
            except Exception:
                pass

        if not email:
            return Response({"error": "Valid email or Google credential is required."}, status=status.HTTP_400_BAD_REQUEST)

        # Normalize email and username
        email = email.lower().strip()
        username = email.split("@")[0]

        # 2. Get or create Django User
        user = User.objects.filter(email=email).first()
        if not user:
            # Handle username collision
            base_username = username
            count = 1
            while User.objects.filter(username=username).exists():
                username = f"{base_username}_{count}"
                count += 1

            first_name = name.split(" ")[0] if name else username
            last_name = " ".join(name.split(" ")[1:]) if name and " " in name else ""
            user = User.objects.create_user(
                username=username,
                email=email,
                first_name=first_name,
                last_name=last_name
            )

        # Avatar fallback
        if not avatar:
            avatar = f"https://api.dicebear.com/7.x/bottts/svg?seed={username}"

        token = generate_user_token(user.id, user.email, role)

        return Response({
            "token": token,
            "user": {
                "id": user.id,
                "email": user.email,
                "name": name or user.get_full_name() or user.username,
                "username": user.username,
                "avatar": avatar,
                "role": role,
                "auth_provider": "google",
                "is_staff": user.is_staff
            },
            "message": "Successfully authenticated with Google."
        }, status=status.HTTP_200_OK)


class EmailSignupView(APIView):
    """Registers a new user via Email/Gmail + Password."""
    def post(self, request):
        email = request.data.get("email", "").lower().strip()
        password = request.data.get("password")
        name = request.data.get("name", "").strip()
        role = get_requested_role(request)
        if role is None:
            return Response({"error": "Role must be OPERATOR, PASSENGER, or PLANNER."}, status=status.HTTP_400_BAD_REQUEST)

        if not email or "@" not in email:
            return Response({"error": "A valid email address is required."}, status=status.HTTP_400_BAD_REQUEST)
        if not password or len(password) < 6:
            return Response({"error": "Password must be at least 6 characters long."}, status=status.HTTP_400_BAD_REQUEST)

        if User.objects.filter(email=email).exists():
            return Response({"error": "An account with this email already exists. Please log in."}, status=status.HTTP_400_BAD_REQUEST)

        username = email.split("@")[0]
        base_username = username
        count = 1
        while User.objects.filter(username=username).exists():
            username = f"{base_username}_{count}"
            count += 1

        first_name = name.split(" ")[0] if name else username
        last_name = " ".join(name.split(" ")[1:]) if name and " " in name else ""

        user = User.objects.create_user(
            username=username,
            email=email,
            password=password,
            first_name=first_name,
            last_name=last_name
        )

        avatar = f"https://api.dicebear.com/7.x/bottts/svg?seed={username}"
        token = generate_user_token(user.id, user.email, role)

        return Response({
            "token": token,
            "user": {
                "id": user.id,
                "email": user.email,
                "name": name or user.get_full_name() or user.username,
                "username": user.username,
                "avatar": avatar,
                "role": role,
                "auth_provider": "email",
                "is_staff": user.is_staff
            },
            "message": "Account created successfully."
        }, status=status.HTTP_201_CREATED)


class EmailLoginView(APIView):
    """Authenticates existing user with Email + Password."""
    def post(self, request):
        email = request.data.get("email", "").lower().strip()
        password = request.data.get("password")
        role = get_requested_role(request)
        if role is None:
            return Response({"error": "Role must be OPERATOR, PASSENGER, or PLANNER."}, status=status.HTTP_400_BAD_REQUEST)

        if not email or not password:
            return Response({"error": "Email and password are required."}, status=status.HTTP_400_BAD_REQUEST)

        user = User.objects.filter(email=email).first()
        if not user:
            # Check by username as fallback
            user = User.objects.filter(username=email).first()

        if not user or not user.check_password(password):
            return Response({"error": "Invalid email or password."}, status=status.HTTP_401_UNAUTHORIZED)

        if not settings.DEMO_AUTH_ENABLED:
            role = "OPERATOR" if user.is_staff else "PASSENGER"

        avatar = f"https://api.dicebear.com/7.x/bottts/svg?seed={user.username}"
        token = generate_user_token(user.id, user.email, role)

        return Response({
            "token": token,
            "user": {
                "id": user.id,
                "email": user.email,
                "name": user.get_full_name() or user.username,
                "username": user.username,
                "avatar": avatar,
                "role": role,
                "auth_provider": "email",
                "is_staff": user.is_staff
            },
            "message": "Logged in successfully."
        }, status=status.HTTP_200_OK)


class CurrentUserView(APIView):
    """Returns active session details from Bearer token."""
    def get(self, request):
        auth_header = request.headers.get("Authorization", "")
        token = auth_header.replace("Bearer ", "").strip() if "Bearer " in auth_header else auth_header.strip()

        if not token:
            return Response({"error": "Authentication token missing."}, status=status.HTTP_401_UNAUTHORIZED)

        payload = decode_user_token(token)
        if not payload:
            return Response({"error": "Token expired or invalid."}, status=status.HTTP_401_UNAUTHORIZED)

        user = User.objects.filter(id=payload.get("user_id")).first()
        if not user:
            return Response({"error": "User no longer exists."}, status=status.HTTP_404_NOT_FOUND)

        avatar = f"https://api.dicebear.com/7.x/bottts/svg?seed={user.username}"
        return Response({
            "user": {
                "id": user.id,
                "email": user.email,
                "name": user.get_full_name() or user.username,
                "username": user.username,
                "avatar": avatar,
                "role": payload.get("role", "OPERATOR"),
                "is_staff": user.is_staff
            }
        }, status=status.HTTP_200_OK)
