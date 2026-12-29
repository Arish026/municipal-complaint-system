"""
Django settings for Municipal Complaint Management System (MCMS).
"""

import os
from pathlib import Path
from urllib.parse import urlparse, parse_qs
from dotenv import load_dotenv

# Build paths inside the project like this: BASE_DIR / 'subdir'.
BASE_DIR = Path(__file__).resolve().parent.parent

# Load environment variables from .env if present
load_dotenv(BASE_DIR / ".env")
load_dotenv(BASE_DIR.parent / ".env")

SECRET_KEY = os.getenv(
    "SECRET_KEY", "django-insecure-municipal-complaint-system-dev-key-change-in-prod"
)

DEBUG = os.getenv("DEBUG", "True").lower() in ("true", "1", "yes")

DEFAULT_HOSTS = "localhost,127.0.0.1,backend,testserver"
ALLOWED_HOSTS = (
    ["*"]
    if DEBUG
    else [
        host.strip()
        for host in os.getenv("ALLOWED_HOSTS", DEFAULT_HOSTS).split(",")
        if host.strip()
    ]
)

# Application definition
INSTALLED_APPS = [
    "django.contrib.admin",
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "django.contrib.staticfiles",
    # Third party apps
    "rest_framework",
    "corsheaders",
    # Local apps
    "complaints",
]

MIDDLEWARE = [
    "corsheaders.middleware.CorsMiddleware",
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
                "django.template.context_processors.debug",
                "django.template.context_processors.request",
                "django.contrib.auth.context_processors.auth",
                "django.contrib.messages.context_processors.messages",
            ],
        },
    },
]

WSGI_APPLICATION = "config.wsgi.application"

# Database configuration
# Uses PostgreSQL if DB_HOST / DB_NAME is set,
# otherwise falls back to SQLite3 for dev/testing.
DATABASE_URL = os.getenv("DATABASE_URL", "").strip()
DB_NAME = os.getenv("DB_NAME", os.getenv("POSTGRES_DB", ""))
DB_USER = os.getenv("DB_USER", os.getenv("POSTGRES_USER", ""))
DB_PASSWORD = os.getenv("DB_PASSWORD", os.getenv("POSTGRES_PASSWORD", ""))
DB_HOST = os.getenv("DB_HOST", "")
DB_PORT = os.getenv("DB_PORT", "5432")

if DATABASE_URL:
    _parsed = urlparse(DATABASE_URL)
    _query = parse_qs(_parsed.query)
    _db_options = {}
    if "sslmode" in _query and _query["sslmode"]:
        _db_options["sslmode"] = _query["sslmode"][0]
    DATABASES = {
        "default": {
            "ENGINE": "django.db.backends.postgresql",
            "NAME": (_parsed.path or "/postgres").lstrip("/"),
            "USER": _parsed.username or "postgres",
            "PASSWORD": _parsed.password or "",
            "HOST": _parsed.hostname or "localhost",
            "PORT": str(_parsed.port or 5432),
            "CONN_MAX_AGE": 600,
            "OPTIONS": _db_options,
        }
    }
elif DB_HOST:
    DATABASES = {
        "default": {
            "ENGINE": "django.db.backends.postgresql",
            "NAME": DB_NAME or "municipal_db",
            "USER": DB_USER or "postgres",
            "PASSWORD": DB_PASSWORD or "postgres",
            "HOST": DB_HOST,
            "PORT": DB_PORT,
        }
    }
else:
    DATABASES = {
        "default": {
            "ENGINE": "django.db.backends.sqlite3",
            "NAME": BASE_DIR / "db.sqlite3",
        }
    }

# Password validation
_AUTH_PREFIX = "django.contrib.auth.password_validation"
AUTH_PASSWORD_VALIDATORS = [
    {
        "NAME": f"{_AUTH_PREFIX}.UserAttributeSimilarityValidator",
    },
    {
        "NAME": f"{_AUTH_PREFIX}.MinimumLengthValidator",
    },
    {
        "NAME": f"{_AUTH_PREFIX}.CommonPasswordValidator",
    },
    {
        "NAME": f"{_AUTH_PREFIX}.NumericPasswordValidator",
    },
]

# Internationalization
LANGUAGE_CODE = "en-us"
TIME_ZONE = "UTC"
USE_I18N = True
USE_TZ = True

# Static files (CSS, JavaScript, Images)
STATIC_URL = "static/"
STATIC_ROOT = BASE_DIR / "staticfiles"

# Default primary key field type
DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"

# REST Framework Settings
REST_FRAMEWORK = {
    "DEFAULT_PERMISSION_CLASSES": [
        "rest_framework.permissions.AllowAny",
    ],
    "DEFAULT_RENDERER_CLASSES": [
        "rest_framework.renderers.JSONRenderer",
        "rest_framework.renderers.BrowsableAPIRenderer",
    ],
}

# CORS Settings
DEFAULT_CORS = "http://localhost:3000,http://127.0.0.1:3000"
CORS_ALLOW_ALL_ORIGINS = DEBUG
CORS_ALLOWED_ORIGINS = [
    origin.strip()
    for origin in os.getenv("CORS_ALLOWED_ORIGINS", DEFAULT_CORS).split(",")
    if origin.strip()
]

CSRF_TRUSTED_ORIGINS = [
    origin.strip()
    for origin in os.getenv("CSRF_TRUSTED_ORIGINS", os.getenv("CORS_ALLOWED_ORIGINS", DEFAULT_CORS)).split(",")
    if origin.strip() and origin.strip().startswith(("http://", "https://"))
]
