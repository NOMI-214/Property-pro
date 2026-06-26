from typing import Dict, Any, List, Optional
from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, extract, and_
from datetime import date, timedelta

from app.db.session import get_db
from app.api.deps import get_current_active_user
from app.models.user import User
from app.models.property import Property, PropertyStatus
from app.models.tenant import Tenant
from app.models.lease import Lease, LeaseStatus
from app.models.payment import Payment, PaymentStatus
from app.models.maintenance import MaintenanceRequest, MaintenanceStatus

router = APIRouter(prefix="/reports", tags=["Reports"])


@router.get("/revenue")
async def get_revenue_report(
    year: Optional[int] = Query(None),
    months: int = Query(12, ge=1, le=36),
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
) -> Dict[str, Any]:
    company_id = current_user.company_id
    today = date.today()

    if year:
        from_date = date(year, 1, 1)
        to_date = date(year, 12, 31)
    else:
        from_month = today.month - months
        from_year = today.year
        while from_month <= 0:
            from_month += 12
            from_year -= 1
        from_date = date(from_year, from_month, 1)
        to_date = today

    base_filter = and_(
        Property.company_id == company_id,
        Payment.status == PaymentStatus.COMPLETED.value,
        Payment.payment_date >= from_date,
        Payment.payment_date <= to_date,
    )

    total_result = await db.execute(
        select(
            func.coalesce(func.sum(Payment.amount), 0),
            func.count(Payment.id),
        )
        .join(Lease, Payment.lease_id == Lease.id)
        .join(Property, Lease.property_id == Property.id)
        .where(base_filter)
    )
    total_row = total_result.one()

    monthly_result = await db.execute(
        select(
            extract("year", Payment.payment_date).label("year"),
            extract("month", Payment.payment_date).label("month"),
            func.coalesce(func.sum(Payment.amount), 0).label("revenue"),
            func.count(Payment.id).label("payment_count"),
        )
        .join(Lease, Payment.lease_id == Lease.id)
        .join(Property, Lease.property_id == Property.id)
        .where(base_filter)
        .group_by("year", "month")
        .order_by("year", "month")
    )

    by_property_result = await db.execute(
        select(
            Property.id.label("property_id"),
            Property.title.label("property_title"),
            func.coalesce(func.sum(Payment.amount), 0).label("revenue"),
            func.count(Payment.id).label("payment_count"),
        )
        .join(Lease, Payment.lease_id == Lease.id)
        .join(Property, Lease.property_id == Property.id)
        .where(base_filter)
        .group_by(Property.id, Property.title)
        .order_by(func.sum(Payment.amount).desc())
    )

    by_method_result = await db.execute(
        select(
            Payment.payment_method.label("method"),
            func.coalesce(func.sum(Payment.amount), 0).label("amount"),
            func.count(Payment.id).label("count"),
        )
        .join(Lease, Payment.lease_id == Lease.id)
        .join(Property, Lease.property_id == Property.id)
        .where(base_filter)
        .group_by(Payment.payment_method)
        .order_by(func.sum(Payment.amount).desc())
    )

    return {
        "total_revenue": float(total_row[0]),
        "total_payments": int(total_row[1]),
        "from_date": from_date.isoformat(),
        "to_date": to_date.isoformat(),
        "monthly_breakdown": [
            {
                "year": int(r.year),
                "month": int(r.month),
                "revenue": float(r.revenue),
                "payment_count": int(r.payment_count),
            }
            for r in monthly_result.all()
        ],
        "by_property": [
            {
                "property_id": str(r.property_id),
                "property_title": r.property_title,
                "revenue": float(r.revenue),
                "payment_count": int(r.payment_count),
            }
            for r in by_property_result.all()
        ],
        "by_method": [
            {"method": r.method, "amount": float(r.amount), "count": int(r.count)}
            for r in by_method_result.all()
        ],
    }


@router.get("/payments")
async def get_payment_report(
    from_date: Optional[str] = Query(None),
    to_date: Optional[str] = Query(None),
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
) -> Dict[str, Any]:
    company_id = current_user.company_id
    today = date.today()

    fd = date.fromisoformat(from_date) if from_date else date(today.year, 1, 1)
    td = date.fromisoformat(to_date) if to_date else today

    base_filter = and_(
        Property.company_id == company_id,
        Payment.payment_date >= fd,
        Payment.payment_date <= td,
    )

    by_status_result = await db.execute(
        select(
            Payment.status,
            func.count(Payment.id).label("count"),
            func.coalesce(func.sum(Payment.amount), 0).label("amount"),
        )
        .join(Lease, Payment.lease_id == Lease.id)
        .join(Property, Lease.property_id == Property.id)
        .where(base_filter)
        .group_by(Payment.status)
    )

    by_method_result = await db.execute(
        select(
            Payment.payment_method,
            func.count(Payment.id).label("count"),
            func.coalesce(func.sum(Payment.amount), 0).label("amount"),
        )
        .join(Lease, Payment.lease_id == Lease.id)
        .join(Property, Lease.property_id == Property.id)
        .where(base_filter)
        .group_by(Payment.payment_method)
    )

    by_status = by_status_result.all()
    total_amount = sum(float(r.amount) for r in by_status)
    total_count = sum(int(r.count) for r in by_status)

    return {
        "total_payments": total_count,
        "total_amount": total_amount,
        "from_date": fd.isoformat(),
        "to_date": td.isoformat(),
        "by_status": [
            {"status": r.status, "count": int(r.count), "amount": float(r.amount)}
            for r in by_status
        ],
        "by_method": [
            {
                "method": r.payment_method,
                "count": int(r.count),
                "amount": float(r.amount),
            }
            for r in by_method_result.all()
        ],
    }


@router.get("/occupancy")
async def get_occupancy_report(
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
) -> Dict[str, Any]:
    company_id = current_user.company_id

    properties_result = await db.execute(
        select(
            Property.id,
            Property.title,
            Property.address,
            Property.city,
            Property.status,
            Property.rent_amount,
            Property.property_type,
            Tenant.name.label("tenant_name"),
            Lease.end_date,
        )
        .outerjoin(
            Lease,
            and_(
                Lease.property_id == Property.id,
                Lease.status == LeaseStatus.ACTIVE.value,
            ),
        )
        .outerjoin(Tenant, Lease.tenant_id == Tenant.id)
        .where(
            Property.company_id == company_id,
            Property.status != PropertyStatus.INACTIVE.value,
        )
        .order_by(Property.title)
    )

    props = properties_result.all()
    total = len(props)
    occupied = sum(1 for p in props if p.status == PropertyStatus.OCCUPIED.value)
    vacant = sum(1 for p in props if p.status == PropertyStatus.AVAILABLE.value)
    maintenance_count = sum(
        1 for p in props if p.status == PropertyStatus.MAINTENANCE.value
    )

    return {
        "total_properties": total,
        "occupied": occupied,
        "vacant": vacant,
        "maintenance": maintenance_count,
        "occupancy_rate": round((occupied / total * 100) if total > 0 else 0, 2),
        "by_property": [
            {
                "property_id": str(p.id),
                "title": p.title,
                "address": p.address,
                "city": p.city,
                "status": p.status,
                "property_type": p.property_type,
                "rent_amount": float(p.rent_amount),
                "tenant_name": p.tenant_name,
                "lease_end_date": p.end_date.isoformat() if p.end_date else None,
            }
            for p in props
        ],
    }


@router.get("/maintenance")
async def get_maintenance_report(
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
) -> Dict[str, Any]:
    company_id = current_user.company_id

    by_status_result = await db.execute(
        select(
            MaintenanceRequest.status,
            func.count(MaintenanceRequest.id).label("count"),
        )
        .join(Property, MaintenanceRequest.property_id == Property.id)
        .where(Property.company_id == company_id)
        .group_by(MaintenanceRequest.status)
    )

    by_priority_result = await db.execute(
        select(
            MaintenanceRequest.priority,
            func.count(MaintenanceRequest.id).label("count"),
        )
        .join(Property, MaintenanceRequest.property_id == Property.id)
        .where(Property.company_id == company_id)
        .group_by(MaintenanceRequest.priority)
    )

    avg_result = await db.execute(
        select(
            func.avg(
                func.extract(
                    "epoch",
                    MaintenanceRequest.resolved_at - MaintenanceRequest.created_at,
                )
                / 86400
            ).label("avg_days")
        )
        .join(Property, MaintenanceRequest.property_id == Property.id)
        .where(
            Property.company_id == company_id,
            MaintenanceRequest.status == MaintenanceStatus.COMPLETED.value,
            MaintenanceRequest.resolved_at.is_not(None),
        )
    )
    avg_days = avg_result.scalar_one()

    by_property_result = await db.execute(
        select(
            Property.id.label("property_id"),
            Property.title.label("property_title"),
            func.count(MaintenanceRequest.id).label("count"),
        )
        .join(Property, MaintenanceRequest.property_id == Property.id)
        .where(Property.company_id == company_id)
        .group_by(Property.id, Property.title)
        .order_by(func.count(MaintenanceRequest.id).desc())
        .limit(10)
    )

    by_status = {r.status: int(r.count) for r in by_status_result.all()}
    total = sum(by_status.values())

    return {
        "total": total,
        "open": by_status.get("open", 0),
        "assigned": by_status.get("assigned", 0),
        "in_progress": by_status.get("in_progress", 0),
        "completed": by_status.get("completed", 0),
        "cancelled": by_status.get("cancelled", 0),
        "avg_resolution_days": round(float(avg_days), 1) if avg_days else None,
        "by_priority": [
            {"priority": r.priority, "count": int(r.count)}
            for r in by_priority_result.all()
        ],
        "by_property": [
            {
                "property_id": str(r.property_id),
                "property_title": r.property_title,
                "count": int(r.count),
            }
            for r in by_property_result.all()
        ],
    }


@router.get("/lease-expiry")
async def get_lease_expiry_report(
    days: int = Query(90, ge=1, le=365),
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
) -> Dict[str, Any]:
    company_id = current_user.company_id
    today = date.today()
    until_date = today + timedelta(days=days)

    result = await db.execute(
        select(
            Lease.id,
            Lease.end_date,
            Lease.monthly_rent,
            Lease.status,
            Property.title.label("property_title"),
            Property.address,
            Tenant.name.label("tenant_name"),
            Tenant.email,
        )
        .join(Property, Lease.property_id == Property.id)
        .join(Tenant, Lease.tenant_id == Tenant.id)
        .where(
            Property.company_id == company_id,
            Lease.status == LeaseStatus.ACTIVE.value,
            Lease.end_date >= today,
            Lease.end_date <= until_date,
        )
        .order_by(Lease.end_date)
    )

    rows = result.all()

    return {
        "total": len(rows),
        "days": days,
        "items": [
            {
                "lease_id": str(r.id),
                "property_title": r.property_title,
                "address": r.address,
                "tenant_name": r.tenant_name,
                "tenant_email": r.email,
                "end_date": r.end_date.isoformat(),
                "days_remaining": (r.end_date - today).days,
                "monthly_rent": float(r.monthly_rent),
                "status": r.status,
            }
            for r in rows
        ],
    }
