from pydantic import BaseModel, EmailStr
from typing import Optional, List, TYPE_CHECKING
from uuid import UUID
from datetime import datetime


class TenantBase(BaseModel):
    name: str
    email: EmailStr
    phone: Optional[str] = None
    national_id: Optional[str] = None
    occupation: Optional[str] = None
    emergency_contact_name: Optional[str] = None
    emergency_contact_phone: Optional[str] = None


class TenantCreate(TenantBase):
    user_id: Optional[UUID] = None


class TenantUpdate(BaseModel):
    name: Optional[str] = None
    email: Optional[EmailStr] = None
    phone: Optional[str] = None
    national_id: Optional[str] = None
    occupation: Optional[str] = None
    emergency_contact_name: Optional[str] = None
    emergency_contact_phone: Optional[str] = None
    user_id: Optional[UUID] = None


class TenantResponse(BaseModel):
    id: UUID
    company_id: UUID
    user_id: Optional[UUID] = None
    name: str
    email: str
    phone: Optional[str] = None
    national_id: Optional[str] = None
    occupation: Optional[str] = None
    emergency_contact_name: Optional[str] = None
    emergency_contact_phone: Optional[str] = None
    created_at: datetime
    updated_at: Optional[datetime] = None

    model_config = {"from_attributes": True}


class TenantListResponse(BaseModel):
    items: list[TenantResponse]
    total: int
    skip: int
    limit: int
