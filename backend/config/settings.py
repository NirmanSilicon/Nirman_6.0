"""
Django settings for config project.
"""
from pathlib import Path
import secrets
import environ

from django.core.exceptions import ImproperlyConfigured

BASE_DIR = Path(__file__).resolve().parent.parent
env = environ.Env()
env.read_env(BASE_DIR.parent / ".env")

DEBUG = env.bool("DJANGO_DEBUG", default=False)

secret_key = env("DJANGO_SECRET_KEY", default="").strip()
insecure_secret_values = {
    "",
    "your-secret-key-here",
    "replace-with-a-long-random-secret-key",
    "local-development-only-change-me",
    "change-me",
}
if secret_key.lower() in insecure_secret_values:
    if not DEBUG:
        raise ImproperlyConfigured(
            "Set DJANGO_SECRET_KEY to a unique, randomly generated value when "
            "DJANGO_DEBUG is False."
        )
    # A per-process key is acceptable for local development only. Set a stable
    # secret in .env for sessions/tokens that must survive server restarts.
    secret_key = secrets.token_urlsafe(50)
SECRET_KEY = secret_key

TRANSIT_TWIN_MODE = env("TRANSIT_TWIN_MODE", default="HYBRID").upper()
if TRANSIT_TWIN_MODE not in {"SIMULATION", "HYBRID", "LIVE"}:
    raise ImproperlyConfigured(
        "TRANSIT_TWIN_MODE must be SIMULATION, HYBRID, or LIVE."
    )

TOMTOM_API_KEY = env("TOMTOM_API_KEY", default="")
DEMO_AUTH_ENABLED = env.bool("DEMO_AUTH_ENABLED", default=DEBUG)
ALLOWED_HOSTS = env.list(
    "DJANGO_ALLOWED_HOSTS",
    default=["localhost", "127.0.0.1"],
)
CSRF_TRUSTED_ORIGINS = env.list("CSRF_TRUSTED_ORIGINS", default=[])

INSTALLED_APPS = [
    "daphne",
    "django.contrib.admin",
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "django.contrib.staticfiles",
    "rest_framework",
    "channels",
    "core",
    "simulation",
    "prediction",
    "optimization",
]

MIDDLEWARE = [
    "django.middleware.security.SecurityMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
]

ROOT_URLCONF = "config.urls"

TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "DIRS": [],
        "APP_DIRS": True,
        "OPTIONS": {
            "context_processors": [
                "django.template.context_processors.request",
                "django.contrib.auth.context_processors.auth",
                "django.contrib.messages.context_processors.messages",
            ],
        },
    },
]

WSGI_APPLICATION = "config.wsgi.application"
ASGI_APPLICATION = "config.asgi.application"

# Prefer an explicit connection URL in hosted environments. For local Docker
# development, the POSTGRES_* variables in .env select the PostGIS container.
database_url = (
    env("DATABASE_URL", default="")
    or env("POSTGRES_URL", default="")
).strip()

if database_url:
    DATABASES = {"default": env.db_url_config(database_url)}
elif env("POSTGRES_HOST", default="").strip():
    DATABASES = {
        "default": {
            "ENGINE": "django.db.backends.postgresql",
            "NAME": env("POSTGRES_DB", default="transittwin"),
            "USER": env("POSTGRES_USER", default="postgres"),
            "PASSWORD": env("POSTGRES_PASSWORD", default=""),
            "HOST": env("POSTGRES_HOST"),
            "PORT": env("POSTGRES_PORT", default="5432"),
            "OPTIONS": {
                "sslmode": env("POSTGRES_SSLMODE", default="prefer"),
            },
        }
    }
else:
    # SQLite remains available when no PostgreSQL settings are supplied.
    DATABASES = {
        "default": {
            "ENGINE": "django.db.backends.sqlite3",
            "NAME": BASE_DIR / "db.sqlite3",
            "OPTIONS": {"timeout": 30},
        }
    }

if "sqlite" in DATABASES["default"].get("ENGINE", ""):
    from django.db.backends.signals import connection_created

    def set_sqlite_pragma(sender, connection, **kwargs):
        if connection.vendor == "sqlite":
            with connection.cursor() as cursor:
                cursor.execute("PRAGMA journal_mode=WAL;")
                cursor.execute("PRAGMA busy_timeout=30000;")

    connection_created.connect(set_sqlite_pragma)

# Use Redis for cross-process WebSocket groups and caching when configured.
# In-memory/local-memory backends are convenient for tests and local fallback,
# but are not suitable for multi-worker production deployments.
redis_url = env("REDIS_URL", default="").strip()
if redis_url:
    CHANNEL_LAYERS = {
        "default": {
            "BACKEND": "channels_redis.core.RedisChannelLayer",
            "CONFIG": {"hosts": [redis_url]},
        }
    }
    CACHES = {
        "default": {
            "BACKEND": "django.core.cache.backends.redis.RedisCache",
            "LOCATION": redis_url,
        }
    }
else:
    CHANNEL_LAYERS = {
        "default": {"BACKEND": "channels.layers.InMemoryChannelLayer"}
    }
    CACHES = {
        "default": {
            "BACKEND": "django.core.cache.backends.locmem.LocMemCache",
            "LOCATION": "transittwin_cache",
        }
    }

AUTH_PASSWORD_VALIDATORS = [
    {"NAME": "django.contrib.auth.password_validation.UserAttributeSimilarityValidator"},
    {"NAME": "django.contrib.auth.password_validation.MinimumLengthValidator"},
    {"NAME": "django.contrib.auth.password_validation.CommonPasswordValidator"},
    {"NAME": "django.contrib.auth.password_validation.NumericPasswordValidator"},
]

LANGUAGE_CODE = "en-us"
TIME_ZONE = "UTC"
USE_I18N = True
USE_TZ = True

STATIC_URL = "static/"
DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"

# The Vite build creates this directory. Do not require generated frontend
# artefacts to exist when running Django tests or backend-only commands.
FRONTEND_DIST_DIR = BASE_DIR.parent / "frontend" / "dist"
frontend_assets_dir = FRONTEND_DIST_DIR / "assets"
STATICFILES_DIRS = [frontend_assets_dir] if frontend_assets_dir.is_dir() else []
STATIC_ROOT = BASE_DIR / "staticfiles"

SESSION_COOKIE_SECURE = env.bool("SESSION_COOKIE_SECURE", default=not DEBUG)
CSRF_COOKIE_SECURE = env.bool("CSRF_COOKIE_SECURE", default=not DEBUG)
SECURE_SSL_REDIRECT = env.bool("DJANGO_SECURE_SSL_REDIRECT", default=False)
SECURE_CONTENT_TYPE_NOSNIFF = True
X_FRAME_OPTIONS = "DENY"
