from pydantic import BaseModel
from typing import Optional
from uuid import UUID
from datetime import datetime
from app.models.maintenance import MaintenancePriority, MaintenanceStatus


class MaintenanceBase(BaseModel):
    property_id: UUID
    tenant_id: Optional[UUID] = None
    title: str
    description: str
    priority: MaintenancePriority = MaintenancePriority.MEDIUM


class MaintenanceCreate(MaintenanceBase):
    pass


class MaintenanceUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    priority: Optional[MaintenancePriority] = None
    status: Optional[MaintenanceStatus] = None
    assigned_to: Optional[UUID] = None
    notes: Optional[str] = None


class MaintenanceAssignRequest(BaseModel):
    assigned_to: UUID
    notes: Optional[str] = None


class MaintenanceResponse(BaseModel):
    id: UUID
    property_id: UUID
    tenant_id: Optional[UUID] = None
    title: str
    description: str
    priority: MaintenancePriority
    status: MaintenanceStatus
    assigned_to: Optional[UUID] = None
    resolved_at: Optional[datetime] = None
    notes: Optional[str] = None
    created_at: datetime
    updated_at: Optional[datetime] = None

    model_config = {"from_attributes": True}


class MaintenanceListResponse(BaseModel):
    items: list[MaintenanceResponse]
    total: int
    skip: int
    limit: int
