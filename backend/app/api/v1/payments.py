from uuid import UUID
from typing import Optional
from datetime import date
from fastapi import APIRouter, Depends, status, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import get_db
from app.api.deps import get_current_active_user, require_role
from app.models.user import User, UserRole
from app.models.payment import PaymentStatus
from app.schemas.payment import (
    PaymentCreate,
    PaymentUpdate,
    PaymentResponse,
    PaymentListResponse,
    PaymentReceiptResponse,
)
from app.services import payment_service

router = APIRouter(prefix="/payments", tags=["Payments"])

# Accountant, property manager, company admin and super admin can manage payments
_payment_access = require_role(
    UserRole.ACCOUNTANT,
    UserRole.PROPERTY_MANAGER,
    UserRole.COMPANY_ADMIN,
    UserRole.SUPER_ADMIN,
)


@router.get("/", response_model=PaymentListResponse)
async def list_payments(
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    lease_id: Optional[UUID] = Query(None),
    payment_status: Optional[PaymentStatus] = Query(None, alias="status"),
    from_date: Optional[date] = Query(None),
    to_date: Optional[date] = Query(None),
    current_user: User = Depends(_payment_access),
    db: AsyncSession = Depends(get_db),
):
    return await payment_service.get_payments(
        db,
        current_user.company_id,
        skip,
        limit,
        lease_id,
        payment_status.value if payment_status else None,
        from_date,
        to_date,
    )


@router.post("/", response_model=PaymentResponse, status_code=status.HTTP_201_CREATED)
async def create_payment(
    data: PaymentCreate,
    current_user: User = Depends(_payment_access),
    db: AsyncSession = Depends(get_db),
):
    payment = await payment_service.create_payment(db, data, current_user.company_id)
    return PaymentResponse.model_validate(payment)


@router.get("/{payment_id}", response_model=PaymentResponse)
async def get_payment(
    payment_id: UUID,
    current_user: User = Depends(_payment_access),
    db: AsyncSession = Depends(get_db),
):
    payment = await payment_service.get_payment(db, payment_id, current_user.company_id)
    return PaymentResponse.model_validate(payment)


@router.put("/{payment_id}", response_model=PaymentResponse)
async def update_payment(
    payment_id: UUID,
    data: PaymentUpdate,
    current_user: User = Depends(_payment_access),
    db: AsyncSession = Depends(get_db),
):
    payment = await payment_service.update_payment(
        db, payment_id, data, current_user.company_id
    )
    return PaymentResponse.model_validate(payment)


@router.get("/{payment_id}/receipt", response_model=PaymentReceiptResponse)
async def get_receipt(
    payment_id: UUID,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
):
    return await payment_service.get_payment_receipt(
        db, payment_id, current_user.company_id
    )
