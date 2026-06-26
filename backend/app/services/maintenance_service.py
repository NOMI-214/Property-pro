import uuid
from datetime import datetime, timezone
from typing import Optional
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from fastapi import HTTPException, status

from app.models.maintenance import MaintenanceRequest, MaintenanceStatus
from app.models.property import Property
from app.models.user import User
from app.schemas.maintenance import (
    MaintenanceCreate,
    MaintenanceUpdate,
    MaintenanceResponse,
    MaintenanceListResponse,
    MaintenanceAssignRequest,
)


async def get_maintenance_requests(
    db: AsyncSession,
    company_id: uuid.UUID,
    skip: int = 0,
    limit: int = 20,
    req_status: Optional[str] = None,
    priority: Optional[str] = None,
    property_id: Optional[uuid.UUID] = None,
) -> MaintenanceListResponse:
    query = (
        select(MaintenanceRequest)
        .join(Property, MaintenanceRequest.property_id == Property.id)
        .where(Property.company_id == company_id)
    )

    if req_status:
        query = query.where(MaintenanceRequest.status == req_status)
    if priority:
        query = query.where(MaintenanceRequest.priority == priority)
    if property_id:
        query = query.where(MaintenanceRequest.property_id == property_id)

    count_query = select(func.count()).select_from(query.subquery())
    total_result = await db.execute(count_query)
    total = total_result.scalar_one()

    result = await db.execute(
        query.offset(skip).limit(limit).order_by(MaintenanceRequest.created_at.desc())
    )
    requests = result.scalars().all()

    return MaintenanceListResponse(
        items=[MaintenanceResponse.model_validate(r) for r in requests],
        total=total,
        skip=skip,
        limit=limit,
    )


async def get_maintenance_request(
    db: AsyncSession, request_id: uuid.UUID, company_id: uuid.UUID
) -> MaintenanceRequest:
    result = await db.execute(
        select(MaintenanceRequest)
        .join(Property, MaintenanceRequest.property_id == Property.id)
        .where(
            MaintenanceRequest.id == request_id, Property.company_id == company_id
        )
    )
    req = result.scalar_one_or_none()
    if not req:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Maintenance request not found",
        )
    return req


async def create_maintenance_request(
    db: AsyncSession, data: MaintenanceCreate, company_id: uuid.UUID
) -> MaintenanceRequest:
    # Validate property belongs to company
    prop_result = await db.execute(
        select(Property).where(
            Property.id == data.property_id, Property.company_id == company_id
        )
    )
    if not prop_result.scalar_one_or_none():
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Property not found"
        )

    req = MaintenanceRequest(
        id=uuid.uuid4(),
        property_id=data.property_id,
        tenant_id=data.tenant_id,
        title=data.title,
        description=data.description,
        priority=data.priority.value,
        status=MaintenanceStatus.OPEN.value,
    )
    db.add(req)
    await db.commit()
    await db.refresh(req)
    return req


async def update_maintenance_request(
    db: AsyncSession,
    request_id: uuid.UUID,
    data: MaintenanceUpdate,
    company_id: uuid.UUID,
) -> MaintenanceRequest:
    req = await get_maintenance_request(db, request_id, company_id)
    update_data = data.model_dump(exclude_unset=True)

    # If status is being set to completed, set resolved_at
    if update_data.get("status") == MaintenanceStatus.COMPLETED.value or (
        hasattr(update_data.get("status"), "value")
        and update_data["status"].value == MaintenanceStatus.COMPLETED.value
    ):
        req.resolved_at = datetime.now(timezone.utc)

    for key, value in update_data.items():
        if hasattr(value, "value"):
            value = value.value
        setattr(req, key, value)

    await db.commit()
    await db.refresh(req)
    return req


async def assign_maintenance_request(
    db: AsyncSession,
    request_id: uuid.UUID,
    data: MaintenanceAssignRequest,
    company_id: uuid.UUID,
) -> MaintenanceRequest:
    req = await get_maintenance_request(db, request_id, company_id)

    # Validate assigned user belongs to company
    user_result = await db.execute(
        select(User).where(
            User.id == data.assigned_to, User.company_id == company_id
        )
    )
    if not user_result.scalar_one_or_none():
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Assigned user not found in this company",
        )

    req.assigned_to = data.assigned_to
    req.status = MaintenanceStatus.ASSIGNED.value
    if data.notes:
        req.notes = data.notes

    await db.commit()
    await db.refresh(req)
    return req
