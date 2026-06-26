from uuid import UUID
from typing import Optional
from fastapi import APIRouter, Depends, status, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import get_db
from app.api.deps import get_current_active_user, get_property_manager
from app.models.user import User
from app.models.maintenance import MaintenancePriority, MaintenanceStatus
from app.schemas.maintenance import (
    MaintenanceCreate,
    MaintenanceUpdate,
    MaintenanceResponse,
    MaintenanceListResponse,
    MaintenanceAssignRequest,
)
from app.services import maintenance_service

router = APIRouter(prefix="/maintenance", tags=["Maintenance"])


@router.get("/", response_model=MaintenanceListResponse)
async def list_maintenance_requests(
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    req_status: Optional[MaintenanceStatus] = Query(None, alias="status"),
    priority: Optional[MaintenancePriority] = Query(None),
    property_id: Optional[UUID] = Query(None),
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
):
    return await maintenance_service.get_maintenance_requests(
        db,
        current_user.company_id,
        skip,
        limit,
        req_status.value if req_status else None,
        priority.value if priority else None,
        property_id,
    )


@router.post(
    "/", response_model=MaintenanceResponse, status_code=status.HTTP_201_CREATED
)
async def create_maintenance_request(
    data: MaintenanceCreate,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
):
    req = await maintenance_service.create_maintenance_request(
        db, data, current_user.company_id
    )
    return MaintenanceResponse.model_validate(req)


@router.get("/{request_id}", response_model=MaintenanceResponse)
async def get_maintenance_request(
    request_id: UUID,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
):
    req = await maintenance_service.get_maintenance_request(
        db, request_id, current_user.company_id
    )
    return MaintenanceResponse.model_validate(req)


@router.put("/{request_id}", response_model=MaintenanceResponse)
async def update_maintenance_request(
    request_id: UUID,
    data: MaintenanceUpdate,
    current_user: User = Depends(get_property_manager),
    db: AsyncSession = Depends(get_db),
):
    req = await maintenance_service.update_maintenance_request(
        db, request_id, data, current_user.company_id
    )
    return MaintenanceResponse.model_validate(req)


@router.post("/{request_id}/assign", response_model=MaintenanceResponse)
async def assign_maintenance_request(
    request_id: UUID,
    data: MaintenanceAssignRequest,
    current_user: User = Depends(get_property_manager),
    db: AsyncSession = Depends(get_db),
):
    req = await maintenance_service.assign_maintenance_request(
        db, request_id, data, current_user.company_id
    )
    return MaintenanceResponse.model_validate(req)
