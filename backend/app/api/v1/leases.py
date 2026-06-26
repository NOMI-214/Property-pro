from uuid import UUID
from typing import Optional
from fastapi import APIRouter, Depends, status, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import get_db
from app.api.deps import get_current_active_user, get_property_manager
from app.models.user import User
from app.models.lease import LeaseStatus
from app.schemas.lease import (
    LeaseCreate,
    LeaseUpdate,
    LeaseDetailResponse,
    LeaseListResponse,
    LeaseRenewRequest,
    LeaseTerminateRequest,
)
from app.services import lease_service

router = APIRouter(prefix="/leases", tags=["Leases"])


@router.get("/", response_model=LeaseListResponse)
async def list_leases(
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    lease_status: Optional[LeaseStatus] = Query(None, alias="status"),
    property_id: Optional[UUID] = Query(None),
    tenant_id: Optional[UUID] = Query(None),
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
):
    return await lease_service.get_leases(
        db,
        current_user.company_id,
        skip,
        limit,
        lease_status.value if lease_status else None,
        property_id,
        tenant_id,
    )


@router.post("/", response_model=LeaseDetailResponse, status_code=status.HTTP_201_CREATED)
async def create_lease(
    data: LeaseCreate,
    current_user: User = Depends(get_property_manager),
    db: AsyncSession = Depends(get_db),
):
    lease = await lease_service.create_lease(db, data, current_user.company_id)
    return LeaseDetailResponse.model_validate(lease)


@router.get("/{lease_id}", response_model=LeaseDetailResponse)
async def get_lease(
    lease_id: UUID,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
):
    lease = await lease_service.get_lease(db, lease_id, current_user.company_id)
    return LeaseDetailResponse.model_validate(lease)


@router.put("/{lease_id}", response_model=LeaseDetailResponse)
async def update_lease(
    lease_id: UUID,
    data: LeaseUpdate,
    current_user: User = Depends(get_property_manager),
    db: AsyncSession = Depends(get_db),
):
    lease = await lease_service.update_lease(
        db, lease_id, data, current_user.company_id
    )
    return LeaseDetailResponse.model_validate(lease)


@router.post("/{lease_id}/renew", response_model=LeaseDetailResponse)
async def renew_lease(
    lease_id: UUID,
    data: LeaseRenewRequest,
    current_user: User = Depends(get_property_manager),
    db: AsyncSession = Depends(get_db),
):
    lease = await lease_service.renew_lease(db, lease_id, data, current_user.company_id)
    return LeaseDetailResponse.model_validate(lease)


@router.post("/{lease_id}/terminate", response_model=LeaseDetailResponse)
async def terminate_lease(
    lease_id: UUID,
    data: LeaseTerminateRequest,
    current_user: User = Depends(get_property_manager),
    db: AsyncSession = Depends(get_db),
):
    lease = await lease_service.terminate_lease(
        db, lease_id, current_user.company_id, data.reason
    )
    return LeaseDetailResponse.model_validate(lease)
