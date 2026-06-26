from pydantic import BaseModel, model_validator
from typing import Optional, List
from uuid import UUID
from datetime import datetime, date
from app.models.lease import LeaseStatus
from app.schemas.tenant import TenantResponse
from app.schemas.property import PropertyResponse


class LeaseBase(BaseModel):
    property_id: UUID
    tenant_id: UUID
    start_date: date
    end_date: date
    monthly_rent: float
    security_deposit: float
    notes: Optional[str] = None

    @model_validator(mode="after")
    def validate_dates(self) -> "LeaseBase":
        if self.end_date <= self.start_date:
            raise ValueError("end_date must be after start_date")
        return self


class LeaseCreate(LeaseBase):
    pass


class LeaseUpdate(BaseModel):
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    monthly_rent: Optional[float] = None
    security_deposit: Optional[float] = None
    status: Optional[LeaseStatus] = None
    notes: Optional[str] = None


class LeaseRenewRequest(BaseModel):
    new_end_date: date
    monthly_rent: Optional[float] = None


class LeaseTerminateRequest(BaseModel):
    reason: Optional[str] = None


class LeaseResponse(BaseModel):
    id: UUID
    property_id: UUID
    tenant_id: UUID
    start_date: date
    end_date: date
    monthly_rent: float
    security_deposit: float
    status: LeaseStatus
    notes: Optional[str] = None
    created_at: datetime
    updated_at: Optional[datetime] = None

    model_config = {"from_attributes": True}


class LeaseDetailResponse(LeaseResponse):
    property: Optional[PropertyResponse] = None
    tenant: Optional[TenantResponse] = None


class LeaseListResponse(BaseModel):
    items: list[LeaseDetailResponse]
    total: int
    skip: int
    limit: int
