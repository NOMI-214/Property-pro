from fastapi import APIRouter
from app.api.v1 import (
    auth,
    users,
    properties,
    tenants,
    leases,
    payments,
    maintenance,
    dashboard,
    notifications,
    reports,
)

api_router = APIRouter()

api_router.include_router(auth.router)
api_router.include_router(users.router)
api_router.include_router(properties.router)
api_router.include_router(tenants.router)
api_router.include_router(leases.router)
api_router.include_router(payments.router)
api_router.include_router(maintenance.router)
api_router.include_router(dashboard.router)
api_router.include_router(notifications.router)
api_router.include_router(reports.router)
