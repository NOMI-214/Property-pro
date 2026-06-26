from uuid import UUID
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import get_db
from app.api.deps import get_current_active_user, get_company_admin
from app.models.user import User
from app.schemas.user import UserCreate, UserUpdate, UserResponse, UserListResponse
from app.services import user_service

router = APIRouter(prefix="/users", tags=["Users"])


@router.get("/", response_model=UserListResponse)
async def list_users(
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    current_user: User = Depends(get_company_admin),
    db: AsyncSession = Depends(get_db),
):
    return await user_service.get_users(db, current_user.company_id, skip, limit)


@router.post("/", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
async def create_user(
    data: UserCreate,
    current_user: User = Depends(get_company_admin),
    db: AsyncSession = Depends(get_db),
):
    user = await user_service.create_user(db, data, current_user.company_id)
    return UserResponse.model_validate(user)


@router.get("/{user_id}", response_model=UserResponse)
async def get_user(
    user_id: UUID,
    current_user: User = Depends(get_company_admin),
    db: AsyncSession = Depends(get_db),
):
    user = await user_service.get_user(db, user_id, current_user.company_id)
    return UserResponse.model_validate(user)


@router.put("/{user_id}", response_model=UserResponse)
async def update_user(
    user_id: UUID,
    data: UserUpdate,
    current_user: User = Depends(get_company_admin),
    db: AsyncSession = Depends(get_db),
):
    user = await user_service.update_user(db, user_id, data, current_user.company_id)
    return UserResponse.model_validate(user)


@router.delete("/{user_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_user(
    user_id: UUID,
    current_user: User = Depends(get_company_admin),
    db: AsyncSession = Depends(get_db),
):
    await user_service.delete_user(db, user_id, current_user.company_id)
