from pydantic import BaseModel
from typing import Optional
from uuid import UUID
from datetime import datetime, date
from app.models.payment import PaymentMethod, PaymentStatus


class PaymentBase(BaseModel):
    lease_id: UUID
    amount: float
    payment_method: PaymentMethod
    payment_date: date
    notes: Optional[str] = None


class PaymentCreate(PaymentBase):
    status: PaymentStatus = PaymentStatus.COMPLETED


class PaymentUpdate(BaseModel):
    amount: Optional[float] = None
    payment_method: Optional[PaymentMethod] = None
    status: Optional[PaymentStatus] = None
    payment_date: Optional[date] = None
    notes: Optional[str] = None


class PaymentResponse(BaseModel):
    id: UUID
    lease_id: UUID
    amount: float
    payment_method: PaymentMethod
    status: PaymentStatus
    payment_date: date
    notes: Optional[str] = None
    receipt_number: Optional[str] = None
    created_at: datetime

    model_config = {"from_attributes": True}


class PaymentReceiptResponse(BaseModel):
    receipt_number: str
    payment_id: UUID
    lease_id: UUID
    amount: float
    payment_method: PaymentMethod
    status: PaymentStatus
    payment_date: date
    created_at: datetime


class PaymentListResponse(BaseModel):
    items: list[PaymentResponse]
    total: int
    skip: int
    limit: int
