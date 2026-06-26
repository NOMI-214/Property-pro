import sys
import os

# Add backend to import path before importing app
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'backend'))

from app.main import app  # noqa: F401 — Vercel discovers the ASGI `app` here
