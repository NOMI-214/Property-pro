import uuid
from typing import Optional, List
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from fastapi import HTTPException, status

from app.models.user import User, UserRole
from app.schemas.user import UserCreate, UserUpdate, UserResponse, UserListResponse
from app.core.security import hash_password, verify_password


async def get_users(
    db: AsyncSession,
    company_id: uuid.UUID,
    skip: int = 0,
    limit: int = 20,
) -> UserListResponse:
    count_result = await db.execute(
        select(func.count(User.id)).where(User.company_id == company_id)
    )
    total = count_result.scalar_one()

    result = await db.execute(
        select(User)
        .where(User.company_id == company_id)
        .offset(skip)
        .limit(limit)
        .order_by(User.created_at.desc())
    )
    users = result.scalars().all()

    return UserListResponse(
        items=[UserResponse.model_validate(u) for u in users],
        total=total,
        skip=skip,
        limit=limit,
    )


async def get_user(
    db: AsyncSession, user_id: uuid.UUID, company_id: uuid.UUID
) -> User:
    result = await db.execute(
        select(User).where(User.id == user_id, User.company_id == company_id)
    )
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    return user


async def create_user(
    db: AsyncSession, data: UserCreate, company_id: uuid.UUID
) -> User:
    # Check email uniqueness
    result = await db.execute(select(User).where(User.email == data.email))
    if result.scalar_one_or_none():
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="User with this email already exists",
        )

    user = User(
        id=uuid.uuid4(),
        company_id=company_id,
        name=data.name,
        email=data.email,
        password_hash=hash_password(data.password),
        role=data.role.value,
        is_active=True,
        is_email_verified=True,
    )
    db.add(user)
    await db.commit()
    await db.refresh(user)
    return user


async def update_user(
    db: AsyncSession,
    user_id: uuid.UUID,
    data: UserUpdate,
    company_id: uuid.UUID,
) -> User:
    user = await get_user(db, user_id, company_id)

    update_data = data.model_dump(exclude_unset=True)

    if "email" in update_data and update_data["email"] != user.email:
        result = await db.execute(
            select(User).where(User.email == update_data["email"])
        )
        if result.scalar_one_or_none():
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Email already in use",
            )

    if "role" in update_data:
        update_data["role"] = update_data["role"].value if hasattr(update_data["role"], "value") else update_data["role"]

    for key, value in update_data.items():
        setattr(user, key, value)

    await db.commit()
    await db.refresh(user)
    return user


async def delete_user(
    db: AsyncSession, user_id: uuid.UUID, company_id: uuid.UUID
) -> bool:
    user = await get_user(db, user_id, company_id)
    user.is_active = False
    await db.commit()
    return True


async def update_own_profile(
    db: AsyncSession,
    user: User,
    data: UserUpdate,
) -> User:
    update_data = data.model_dump(exclude_unset=True)
    # Don't allow role change through profile update
    update_data.pop("role", None)
    update_data.pop("is_active", None)

    if "email" in update_data and update_data["email"] != user.email:
        result = await db.execute(
            select(User).where(User.email == update_data["email"])
        )
        if result.scalar_one_or_none():
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Email already in use",
            )

    for key, value in update_data.items():
        setattr(user, key, value)

    await db.commit()
    await db.refresh(user)
    return user
