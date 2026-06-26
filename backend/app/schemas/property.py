from pydantic import BaseModel
from typing import Optional, List
from uuid import UUID
from datetime import datetime
from app.models.property import PropertyType, PropertyStatus


class PropertyImageResponse(BaseModel):
    id: UUID
    property_id: UUID
    file_path: str
    is_primary: bool
    created_at: datetime

    model_config = {"from_attributes": True}


class PropertyBase(BaseModel):
    title: str
    description: Optional[str] = None
    address: str
    city: str
    country: str
    property_type: PropertyType
    bedrooms: Optional[int] = None
    bathrooms: Optional[int] = None
    area_sqft: Optional[float] = None
    rent_amount: float


class PropertyCreate(PropertyBase):
    pass


class PropertyUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    address: Optional[str] = None
    city: Optional[str] = None
    country: Optional[str] = None
    property_type: Optional[PropertyType] = None
    bedrooms: Optional[int] = None
    bathrooms: Optional[int] = None
    area_sqft: Optional[float] = None
    rent_amount: Optional[float] = None
    status: Optional[PropertyStatus] = None


class PropertyResponse(BaseModel):
    id: UUID
    company_id: UUID
    title: str
    description: Optional[str] = None
    address: str
    city: str
    country: str
    property_type: PropertyType
    bedrooms: Optional[int] = None
    bathrooms: Optional[int] = None
    area_sqft: Optional[float] = None
    rent_amount: float
    status: PropertyStatus
    images: List[PropertyImageResponse] = []
    created_at: datetime
    updated_at: Optional[datetime] = None

    model_config = {"from_attributes": True}


class PropertyListResponse(BaseModel):
    items: list[PropertyResponse]
    total: int
    skip: int
    limit: int
