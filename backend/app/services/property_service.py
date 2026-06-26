import uuid
import os
import aiofiles
from typing import Optional
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from sqlalchemy.orm import selectinload
from fastapi import HTTPException, status, UploadFile

from app.models.property import Property, PropertyImage, PropertyStatus
from app.schemas.property import (
    PropertyCreate,
    PropertyUpdate,
    PropertyResponse,
    PropertyListResponse,
)
from app.core.config import settings


def _property_query():
    return select(Property).options(selectinload(Property.images))


async def get_properties(
    db: AsyncSession,
    company_id: uuid.UUID,
    skip: int = 0,
    limit: int = 20,
    status_filter: Optional[str] = None,
    city: Optional[str] = None,
    property_type: Optional[str] = None,
) -> PropertyListResponse:
    base = _property_query().where(Property.company_id == company_id)

    if status_filter:
        base = base.where(Property.status == status_filter)
    if city:
        base = base.where(Property.city.ilike(f"%{city}%"))
    if property_type:
        base = base.where(Property.property_type == property_type)

    count_result = await db.execute(select(func.count()).select_from(base.subquery()))
    total = count_result.scalar_one()

    result = await db.execute(
        base.offset(skip).limit(limit).order_by(Property.created_at.desc())
    )
    properties = result.scalars().all()

    return PropertyListResponse(
        items=[PropertyResponse.model_validate(p) for p in properties],
        total=total,
        skip=skip,
        limit=limit,
    )


async def get_property(
    db: AsyncSession, property_id: uuid.UUID, company_id: uuid.UUID
) -> Property:
    result = await db.execute(
        _property_query().where(
            Property.id == property_id,
            Property.company_id == company_id,
        )
    )
    prop = result.scalar_one_or_none()
    if not prop:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Property not found")
    return prop


async def create_property(
    db: AsyncSession, data: PropertyCreate, company_id: uuid.UUID
) -> Property:
    prop = Property(
        id=uuid.uuid4(),
        company_id=company_id,
        title=data.title,
        description=data.description,
        address=data.address,
        city=data.city,
        country=data.country,
        property_type=data.property_type.value,
        bedrooms=data.bedrooms,
        bathrooms=data.bathrooms,
        area_sqft=data.area_sqft,
        rent_amount=data.rent_amount,
        status=PropertyStatus.AVAILABLE.value,
    )
    db.add(prop)
    await db.commit()

    # Re-fetch with selectinload so relationships are properly loaded
    result = await db.execute(_property_query().where(Property.id == prop.id))
    return result.scalar_one()


async def update_property(
    db: AsyncSession,
    property_id: uuid.UUID,
    data: PropertyUpdate,
    company_id: uuid.UUID,
) -> Property:
    prop = await get_property(db, property_id, company_id)
    update_data = data.model_dump(exclude_unset=True)

    for key, value in update_data.items():
        if hasattr(value, "value"):
            value = value.value
        setattr(prop, key, value)

    await db.commit()

    result = await db.execute(_property_query().where(Property.id == property_id))
    return result.scalar_one()


async def delete_property(
    db: AsyncSession, property_id: uuid.UUID, company_id: uuid.UUID
) -> bool:
    prop = await get_property(db, property_id, company_id)
    prop.status = PropertyStatus.INACTIVE.value
    await db.commit()
    return True


async def upload_property_image(
    db: AsyncSession,
    property_id: uuid.UUID,
    company_id: uuid.UUID,
    file: UploadFile,
    is_primary: bool = False,
) -> PropertyImage:
    await get_property(db, property_id, company_id)

    allowed_types = {"image/jpeg", "image/png", "image/webp", "image/gif"}
    if file.content_type not in allowed_types:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid file type. Only JPEG, PNG, WebP, and GIF are allowed.",
        )

    contents = await file.read()
    if len(contents) > settings.MAX_FILE_SIZE:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"File too large. Maximum size is {settings.MAX_FILE_SIZE // 1024 // 1024}MB",
        )

    ext = file.filename.rsplit(".", 1)[-1] if "." in file.filename else "jpg"
    filename = f"{uuid.uuid4()}.{ext}"
    upload_path = os.path.join(settings.UPLOAD_DIR, "properties", filename)
    os.makedirs(os.path.dirname(upload_path), exist_ok=True)

    async with aiofiles.open(upload_path, "wb") as f:
        await f.write(contents)

    if is_primary:
        existing = await db.execute(
            select(PropertyImage).where(PropertyImage.property_id == property_id)
        )
        for img in existing.scalars().all():
            img.is_primary = False

    image = PropertyImage(
        id=uuid.uuid4(),
        property_id=property_id,
        file_path=f"/uploads/properties/{filename}",
        is_primary=is_primary,
    )
    db.add(image)
    await db.commit()
    await db.refresh(image)
    return image


async def delete_property_image(
    db: AsyncSession,
    property_id: uuid.UUID,
    image_id: uuid.UUID,
    company_id: uuid.UUID,
) -> bool:
    await get_property(db, property_id, company_id)

    result = await db.execute(
        select(PropertyImage).where(
            PropertyImage.id == image_id,
            PropertyImage.property_id == property_id,
        )
    )
    image = result.scalar_one_or_none()
    if not image:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Image not found")

    file_path = image.file_path.lstrip("/")
    if os.path.exists(file_path):
        os.remove(file_path)

    await db.delete(image)
    await db.commit()
    return True
