import uuid
from datetime import date
from typing import Optional
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, extract
from fastapi import HTTPException, status

from app.models.payment import Payment, PaymentStatus
from app.models.lease import Lease
from app.models.property import Property
from app.schemas.payment import (
    PaymentCreate,
    PaymentUpdate,
    PaymentResponse,
    PaymentListResponse,
    PaymentReceiptResponse,
)


async def _generate_receipt_number(db: AsyncSession) -> str:
    year = date.today().year
    result = await db.execute(
        select(func.count(Payment.id)).where(
            extract("year", Payment.created_at) == year
        )
    )
    count = result.scalar_one() + 1
    return f"RCP-{year}-{count:05d}"


async def get_payments(
    db: AsyncSession,
    company_id: uuid.UUID,
    skip: int = 0,
    limit: int = 20,
    lease_id: Optional[uuid.UUID] = None,
    payment_status: Optional[str] = None,
    from_date: Optional[date] = None,
    to_date: Optional[date] = None,
) -> PaymentListResponse:
    query = (
        select(Payment)
        .join(Lease, Payment.lease_id == Lease.id)
        .join(Property, Lease.property_id == Property.id)
        .where(Property.company_id == company_id)
    )

    if lease_id:
        query = query.where(Payment.lease_id == lease_id)
    if payment_status:
        query = query.where(Payment.status == payment_status)
    if from_date:
        query = query.where(Payment.payment_date >= from_date)
    if to_date:
        query = query.where(Payment.payment_date <= to_date)

    count_query = select(func.count()).select_from(query.subquery())
    total_result = await db.execute(count_query)
    total = total_result.scalar_one()

    result = await db.execute(
        query.offset(skip).limit(limit).order_by(Payment.created_at.desc())
    )
    payments = result.scalars().all()

    return PaymentListResponse(
        items=[PaymentResponse.model_validate(p) for p in payments],
        total=total,
        skip=skip,
        limit=limit,
    )


async def get_payment(
    db: AsyncSession, payment_id: uuid.UUID, company_id: uuid.UUID
) -> Payment:
    result = await db.execute(
        select(Payment)
        .join(Lease, Payment.lease_id == Lease.id)
        .join(Property, Lease.property_id == Property.id)
        .where(Payment.id == payment_id, Property.company_id == company_id)
    )
    payment = result.scalar_one_or_none()
    if not payment:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Payment not found"
        )
    return payment


async def create_payment(
    db: AsyncSession, data: PaymentCreate, company_id: uuid.UUID
) -> Payment:
    # Validate lease belongs to company
    lease_result = await db.execute(
        select(Lease)
        .join(Property, Lease.property_id == Property.id)
        .where(Lease.id == data.lease_id, Property.company_id == company_id)
    )
    if not lease_result.scalar_one_or_none():
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Lease not found"
        )

    receipt_number = await _generate_receipt_number(db)

    payment = Payment(
        id=uuid.uuid4(),
        lease_id=data.lease_id,
        amount=data.amount,
        payment_method=data.payment_method.value,
        status=data.status.value,
        payment_date=data.payment_date,
        notes=data.notes,
        receipt_number=receipt_number,
    )
    db.add(payment)
    await db.commit()
    await db.refresh(payment)
    return payment


async def update_payment(
    db: AsyncSession,
    payment_id: uuid.UUID,
    data: PaymentUpdate,
    company_id: uuid.UUID,
) -> Payment:
    payment = await get_payment(db, payment_id, company_id)
    update_data = data.model_dump(exclude_unset=True)

    for key, value in update_data.items():
        if hasattr(value, "value"):
            value = value.value
        setattr(payment, key, value)

    await db.commit()
    await db.refresh(payment)
    return payment


async def get_payment_receipt(
    db: AsyncSession, payment_id: uuid.UUID, company_id: uuid.UUID
) -> PaymentReceiptResponse:
    payment = await get_payment(db, payment_id, company_id)

    if not payment.receipt_number:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Receipt not available for this payment",
        )

    return PaymentReceiptResponse(
        receipt_number=payment.receipt_number,
        payment_id=payment.id,
        lease_id=payment.lease_id,
        amount=payment.amount,
        payment_method=payment.payment_method,
        status=payment.status,
        payment_date=payment.payment_date,
        created_at=payment.created_at,
    )
