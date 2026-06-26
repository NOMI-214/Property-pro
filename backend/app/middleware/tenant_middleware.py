"""
Tenant middleware for multi-tenancy enforcement.

This middleware extracts and validates company context from the JWT token.
Actual per-query company_id filtering is enforced in the service layer —
every service method takes a company_id parameter derived from the
authenticated user's JWT claims.
"""

from fastapi import Request, HTTPException, status
from fastapi.responses import JSONResponse
from starlette.middleware.base import BaseHTTPMiddleware

from app.core.security import decode_token


class TenantMiddleware(BaseHTTPMiddleware):
    """
    Optional middleware that can attach tenant context to the request state.
    Routes that don't need auth (like /health, /docs, /auth/register, /auth/login)
    are excluded from enforcement.
    """

    EXCLUDED_PATHS = {
        "/health",
        "/docs",
        "/openapi.json",
        "/redoc",
        "/api/v1/auth/register",
        "/api/v1/auth/login",
        "/api/v1/auth/forgot-password",
        "/api/v1/auth/reset-password",
        "/api/v1/auth/refresh",
    }

    async def dispatch(self, request: Request, call_next):
        path = request.url.path

        # Skip excluded paths
        if path in self.EXCLUDED_PATHS or path.startswith("/uploads"):
            return await call_next(request)

        # Try to extract company context from auth header (best-effort)
        auth_header = request.headers.get("Authorization", "")
        if auth_header.startswith("Bearer "):
            token = auth_header.split(" ", 1)[1]
            payload = decode_token(token)
            if payload:
                request.state.user_id = payload.get("sub")
                request.state.company_id = payload.get("company_id")
                request.state.role = payload.get("role")

        response = await call_next(request)
        return response
