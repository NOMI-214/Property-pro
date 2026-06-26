import uuid
from typing import Optional
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from fastapi import HTTPException, status

from app.models.tenant import Tenant
from app.schemas.tenant import TenantCreate, TenantUpdate, TenantResponse, TenantListResponse


async def get_tenants(
    db: AsyncSession,
    company_id: uuid.UUID,
    skip: int = 0,
    limit: int = 20,
    search: Optional[str] = None,
) -> TenantListResponse:
    query = select(Tenant).where(Tenant.company_id == company_id)

    if search:
        query = query.where(
            Tenant.name.ilike(f"%{search}%") | Tenant.email.ilike(f"%{search}%")
        )

    count_query = select(func.count()).select_from(query.subquery())
    total_result = await db.execute(count_query)
    total = total_result.scalar_one()

    result = await db.execute(
        query.offset(skip).limit(limit).order_by(Tenant.created_at.desc())
    )
    tenants = result.scalars().all()

    return TenantListResponse(
        items=[TenantResponse.model_validate(t) for t in tenants],
        total=total,
        skip=skip,
        limit=limit,
    )


async def get_tenant(
    db: AsyncSession, tenant_id: uuid.UUID, company_id: uuid.UUID
) -> Tenant:
    result = await db.execute(
        select(Tenant).where(
            Tenant.id == tenant_id, Tenant.company_id == company_id
        )
    )
    tenant = result.scalar_one_or_none()
    if not tenant:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Tenant not found"
        )
    return tenant


async def create_tenant(
    db: AsyncSession, data: TenantCreate, company_id: uuid.UUID
) -> Tenant:
    tenant = Tenant(
        id=uuid.uuid4(),
        company_id=company_id,
        user_id=data.user_id,
        name=data.name,
        email=data.email,
        phone=data.phone,
        national_id=data.national_id,
        occupation=data.occupation,
        emergency_contact_name=data.emergency_contact_name,
        emergency_contact_phone=data.emergency_contact_phone,
    )
    db.add(tenant)
    await db.commit()
    await db.refresh(tenant)
    return tenant


async def update_tenant(
    db: AsyncSession,
    tenant_id: uuid.UUID,
    data: TenantUpdate,
    company_id: uuid.UUID,
) -> Tenant:
    tenant = await get_tenant(db, tenant_id, company_id)
    update_data = data.model_dump(exclude_unset=True)

    for key, value in update_data.items():
        setattr(tenant, key, value)

    await db.commit()
    await db.refresh(tenant)
    return tenant


async def delete_tenant(
    db: AsyncSession, tenant_id: uuid.UUID, company_id: uuid.UUID
) -> bool:
    tenant = await get_tenant(db, tenant_id, company_id)
    await db.delete(tenant)
    await db.commit()
    return True
