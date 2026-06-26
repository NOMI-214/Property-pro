import uuid
from datetime import date, datetime, timezone
from typing import Optional
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from sqlalchemy.orm import selectinload
from fastapi import HTTPException, status

from app.models.lease import Lease, LeaseStatus
from app.models.property import Property, PropertyStatus, PropertyImage
from app.models.tenant import Tenant
from app.schemas.lease import (
    LeaseCreate,
    LeaseUpdate,
    LeaseDetailResponse,
    LeaseListResponse,
    LeaseRenewRequest,
)


def _lease_query():
    return select(Lease).options(
        selectinload(Lease.property).selectinload(Property.images),
        selectinload(Lease.tenant),
    )


async def get_leases(
    db: AsyncSession,
    company_id: uuid.UUID,
    skip: int = 0,
    limit: int = 20,
    lease_status: Optional[str] = None,
    property_id: Optional[uuid.UUID] = None,
    tenant_id: Optional[uuid.UUID] = None,
) -> LeaseListResponse:
    # Build the filter base (without selectinload, for count)
    base = (
        select(Lease)
        .join(Property, Lease.property_id == Property.id)
        .where(Property.company_id == company_id)
    )
    if lease_status:
        base = base.where(Lease.status == lease_status)
    if property_id:
        base = base.where(Lease.property_id == property_id)
    if tenant_id:
        base = base.where(Lease.tenant_id == tenant_id)

    count_query = select(func.count()).select_from(base.subquery())
    total_result = await db.execute(count_query)
    total = total_result.scalar_one()

    # Same filters with selectinload for actual data fetch
    query = (
        _lease_query()
        .join(Property, Lease.property_id == Property.id)
        .where(Property.company_id == company_id)
    )
    if lease_status:
        query = query.where(Lease.status == lease_status)
    if property_id:
        query = query.where(Lease.property_id == property_id)
    if tenant_id:
        query = query.where(Lease.tenant_id == tenant_id)

    result = await db.execute(
        query.offset(skip).limit(limit).order_by(Lease.created_at.desc())
    )
    leases = result.scalars().all()

    return LeaseListResponse(
        items=[LeaseDetailResponse.model_validate(l) for l in leases],
        total=total,
        skip=skip,
        limit=limit,
    )


async def get_lease(
    db: AsyncSession, lease_id: uuid.UUID, company_id: uuid.UUID
) -> Lease:
    result = await db.execute(
        _lease_query()
        .join(Property, Lease.property_id == Property.id)
        .where(Lease.id == lease_id, Property.company_id == company_id)
    )
    lease = result.scalar_one_or_none()
    if not lease:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Lease not found"
        )
    return lease


async def create_lease(
    db: AsyncSession, data: LeaseCreate, company_id: uuid.UUID
) -> Lease:
    # Validate property belongs to company
    prop_result = await db.execute(
        select(Property).where(
            Property.id == data.property_id, Property.company_id == company_id
        )
    )
    prop = prop_result.scalar_one_or_none()
    if not prop:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Property not found"
        )

    if prop.status == PropertyStatus.OCCUPIED.value:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Property is already occupied",
        )

    # Validate tenant belongs to company
    tenant_result = await db.execute(
        select(Tenant).where(
            Tenant.id == data.tenant_id, Tenant.company_id == company_id
        )
    )
    if not tenant_result.scalar_one_or_none():
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Tenant not found"
        )

    # Check for overlapping active leases on the same property
    overlap_result = await db.execute(
        select(Lease).where(
            Lease.property_id == data.property_id,
            Lease.status == LeaseStatus.ACTIVE.value,
        )
    )
    if overlap_result.scalar_one_or_none():
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An active lease already exists for this property",
        )

    lease = Lease(
        id=uuid.uuid4(),
        property_id=data.property_id,
        tenant_id=data.tenant_id,
        start_date=data.start_date,
        end_date=data.end_date,
        monthly_rent=data.monthly_rent,
        security_deposit=data.security_deposit,
        status=LeaseStatus.ACTIVE.value,
        notes=data.notes,
    )
    db.add(lease)

    # Update property status to occupied
    prop.status = PropertyStatus.OCCUPIED.value

    await db.commit()

    # Re-fetch with relationships loaded
    result = await db.execute(_lease_query().where(Lease.id == lease.id))
    return result.scalar_one()


async def update_lease(
    db: AsyncSession,
    lease_id: uuid.UUID,
    data: LeaseUpdate,
    company_id: uuid.UUID,
) -> Lease:
    lease = await get_lease(db, lease_id, company_id)
    update_data = data.model_dump(exclude_unset=True)

    for key, value in update_data.items():
        if hasattr(value, "value"):
            value = value.value
        setattr(lease, key, value)

    await db.commit()

    result = await db.execute(_lease_query().where(Lease.id == lease_id))
    return result.scalar_one()


async def renew_lease(
    db: AsyncSession,
    lease_id: uuid.UUID,
    data: LeaseRenewRequest,
    company_id: uuid.UUID,
) -> Lease:
    lease = await get_lease(db, lease_id, company_id)

    if lease.status != LeaseStatus.ACTIVE.value:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only active leases can be renewed",
        )

    if data.new_end_date <= lease.end_date:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="New end date must be after current end date",
        )

    lease.end_date = data.new_end_date
    if data.monthly_rent is not None:
        lease.monthly_rent = data.monthly_rent

    await db.commit()

    result = await db.execute(_lease_query().where(Lease.id == lease_id))
    return result.scalar_one()


async def terminate_lease(
    db: AsyncSession,
    lease_id: uuid.UUID,
    company_id: uuid.UUID,
    reason: Optional[str] = None,
) -> Lease:
    lease = await get_lease(db, lease_id, company_id)

    if lease.status not in [LeaseStatus.ACTIVE.value, LeaseStatus.PENDING.value]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Lease cannot be terminated in its current status",
        )

    lease.status = LeaseStatus.TERMINATED.value
    if reason:
        lease.notes = f"{lease.notes or ''}\nTermination reason: {reason}".strip()

    # Update property status back to available
    prop_result = await db.execute(
        select(Property).where(Property.id == lease.property_id)
    )
    prop = prop_result.scalar_one_or_none()
    if prop:
        prop.status = PropertyStatus.AVAILABLE.value

    await db.commit()

    result = await db.execute(_lease_query().where(Lease.id == lease_id))
    return result.scalar_one()
