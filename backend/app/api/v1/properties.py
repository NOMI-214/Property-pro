from uuid import UUID
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, status, Query, UploadFile, File, Form
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import get_db
from app.api.deps import get_current_active_user, get_property_manager
from app.models.user import User
from app.models.property import PropertyType, PropertyStatus
from app.schemas.property import (
    PropertyCreate,
    PropertyUpdate,
    PropertyResponse,
    PropertyListResponse,
    PropertyImageResponse,
)
from app.services import property_service

router = APIRouter(prefix="/properties", tags=["Properties"])


@router.get("/", response_model=PropertyListResponse)
async def list_properties(
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    status: Optional[PropertyStatus] = Query(None),
    city: Optional[str] = Query(None),
    property_type: Optional[PropertyType] = Query(None),
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
):
    return await property_service.get_properties(
        db,
        current_user.company_id,
        skip,
        limit,
        status.value if status else None,
        city,
        property_type.value if property_type else None,
    )


@router.post("/", response_model=PropertyResponse, status_code=status.HTTP_201_CREATED)
async def create_property(
    data: PropertyCreate,
    current_user: User = Depends(get_property_manager),
    db: AsyncSession = Depends(get_db),
):
    prop = await property_service.create_property(db, data, current_user.company_id)
    return PropertyResponse.model_validate(prop)


@router.get("/{property_id}", response_model=PropertyResponse)
async def get_property(
    property_id: UUID,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
):
    prop = await property_service.get_property(db, property_id, current_user.company_id)
    return PropertyResponse.model_validate(prop)


@router.put("/{property_id}", response_model=PropertyResponse)
async def update_property(
    property_id: UUID,
    data: PropertyUpdate,
    current_user: User = Depends(get_property_manager),
    db: AsyncSession = Depends(get_db),
):
    prop = await property_service.update_property(
        db, property_id, data, current_user.company_id
    )
    return PropertyResponse.model_validate(prop)


@router.delete("/{property_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_property(
    property_id: UUID,
    current_user: User = Depends(get_property_manager),
    db: AsyncSession = Depends(get_db),
):
    await property_service.delete_property(db, property_id, current_user.company_id)


@router.post(
    "/{property_id}/images",
    response_model=PropertyImageResponse,
    status_code=status.HTTP_201_CREATED,
)
async def upload_image(
    property_id: UUID,
    file: UploadFile = File(...),
    is_primary: bool = Form(False),
    current_user: User = Depends(get_property_manager),
    db: AsyncSession = Depends(get_db),
):
    image = await property_service.upload_property_image(
        db, property_id, current_user.company_id, file, is_primary
    )
    return PropertyImageResponse.model_validate(image)


@router.delete(
    "/{property_id}/images/{image_id}", status_code=status.HTTP_204_NO_CONTENT
)
async def delete_image(
    property_id: UUID,
    image_id: UUID,
    current_user: User = Depends(get_property_manager),
    db: AsyncSession = Depends(get_db),
):
    await property_service.delete_property_image(
        db, property_id, image_id, current_user.company_id
    )
