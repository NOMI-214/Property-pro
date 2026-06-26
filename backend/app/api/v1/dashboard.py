from typing import List, Dict, Any
from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, extract, and_
from datetime import date, timedelta, datetime, timezone

from app.db.session import get_db
from app.api.deps import get_current_active_user
from app.models.user import User
from app.models.property import Property, PropertyStatus
from app.models.tenant import Tenant
from app.models.lease import Lease, LeaseStatus
from app.models.payment import Payment, PaymentStatus
from app.models.maintenance import MaintenanceRequest, MaintenanceStatus

router = APIRouter(prefix="/dashboard", tags=["Dashboard"])


@router.get("/stats")
async def get_stats(
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
) -> Dict[str, Any]:
    company_id = current_user.company_id

    # Total properties
    total_props = await db.execute(
        select(func.count(Property.id)).where(
            Property.company_id == company_id,
            Property.status != PropertyStatus.INACTIVE.value,
        )
    )
    total_properties = total_props.scalar_one()

    # Properties by status
    occupied_result = await db.execute(
        select(func.count(Property.id)).where(
            Property.company_id == company_id,
            Property.status == PropertyStatus.OCCUPIED.value,
        )
    )
    occupied_properties = occupied_result.scalar_one()

    vacant_result = await db.execute(
        select(func.count(Property.id)).where(
            Property.company_id == company_id,
            Property.status == PropertyStatus.AVAILABLE.value,
        )
    )
    vacant_properties = vacant_result.scalar_one()

    maintenance_props_result = await db.execute(
        select(func.count(Property.id)).where(
            Property.company_id == company_id,
            Property.status == PropertyStatus.MAINTENANCE.value,
        )
    )
    maintenance_properties = maintenance_props_result.scalar_one()

    # Total tenants
    total_tenants_result = await db.execute(
        select(func.count(Tenant.id)).where(Tenant.company_id == company_id)
    )
    total_tenants = total_tenants_result.scalar_one()

    # Active leases
    active_leases_result = await db.execute(
        select(func.count(Lease.id))
        .join(Property, Lease.property_id == Property.id)
        .where(
            Property.company_id == company_id,
            Lease.status == LeaseStatus.ACTIVE.value,
        )
    )
    active_leases = active_leases_result.scalar_one()

    # Monthly revenue (current month completed payments)
    today = date.today()
    monthly_revenue_result = await db.execute(
        select(func.coalesce(func.sum(Payment.amount), 0))
        .join(Lease, Payment.lease_id == Lease.id)
        .join(Property, Lease.property_id == Property.id)
        .where(
            Property.company_id == company_id,
            Payment.status == PaymentStatus.COMPLETED.value,
            extract("year", Payment.payment_date) == today.year,
            extract("month", Payment.payment_date) == today.month,
        )
    )
    monthly_revenue = float(monthly_revenue_result.scalar_one())

    # Pending maintenance
    pending_maintenance_result = await db.execute(
        select(func.count(MaintenanceRequest.id))
        .join(Property, MaintenanceRequest.property_id == Property.id)
        .where(
            Property.company_id == company_id,
            MaintenanceRequest.status.in_(
                [MaintenanceStatus.OPEN.value, MaintenanceStatus.ASSIGNED.value]
            ),
        )
    )
    pending_maintenance = pending_maintenance_result.scalar_one()

    # Leases expiring in next 30 days
    thirty_days_from_now = today + timedelta(days=30)
    expiring_leases_result = await db.execute(
        select(func.count(Lease.id))
        .join(Property, Lease.property_id == Property.id)
        .where(
            Property.company_id == company_id,
            Lease.status == LeaseStatus.ACTIVE.value,
            Lease.end_date <= thirty_days_from_now,
            Lease.end_date >= today,
        )
    )
    expiring_leases_count = expiring_leases_result.scalar_one()

    return {
        "total_properties": total_properties,
        "occupied_properties": occupied_properties,
        "vacant_properties": vacant_properties,
        "maintenance_properties": maintenance_properties,
        "total_tenants": total_tenants,
        "active_leases": active_leases,
        "monthly_revenue": monthly_revenue,
        "pending_maintenance": pending_maintenance,
        "expiring_leases_count": expiring_leases_count,
    }


@router.get("/revenue-trend")
async def get_revenue_trend(
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
) -> List[Dict[str, Any]]:
    company_id = current_user.company_id
    today = date.today()

    result = await db.execute(
        select(
            extract("year", Payment.payment_date).label("year"),
            extract("month", Payment.payment_date).label("month"),
            func.coalesce(func.sum(Payment.amount), 0).label("revenue"),
        )
        .join(Lease, Payment.lease_id == Lease.id)
        .join(Property, Lease.property_id == Property.id)
        .where(
            Property.company_id == company_id,
            Payment.status == PaymentStatus.COMPLETED.value,
            Payment.payment_date
            >= date(today.year - 1, today.month, 1)
            if today.month > 1
            else date(today.year - 1, 1, 1),
        )
        .group_by("year", "month")
        .order_by("year", "month")
    )

    rows = result.all()
    return [
        {
            "year": int(row.year),
            "month": int(row.month),
            "revenue": float(row.revenue),
        }
        for row in rows
    ]


@router.get("/occupancy-rate")
async def get_occupancy_rate(
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
) -> List[Dict[str, Any]]:
    company_id = current_user.company_id
    today = date.today()
    results = []

    for i in range(11, -1, -1):
        # Calculate month offset
        month_offset = today.month - i
        year = today.year
        while month_offset <= 0:
            month_offset += 12
            year -= 1

        # Count active leases in that month
        active_result = await db.execute(
            select(func.count(Lease.id))
            .join(Property, Lease.property_id == Property.id)
            .where(
                Property.company_id == company_id,
                Lease.status.in_(
                    [LeaseStatus.ACTIVE.value, LeaseStatus.EXPIRED.value, LeaseStatus.TERMINATED.value]
                ),
                extract("year", Lease.start_date) <= year,
                extract("month", Lease.start_date) <= month_offset,
            )
        )
        active_count = active_result.scalar_one()

        total_result = await db.execute(
            select(func.count(Property.id)).where(
                Property.company_id == company_id,
                Property.status != PropertyStatus.INACTIVE.value,
            )
        )
        total_count = total_result.scalar_one()

        rate = (active_count / total_count * 100) if total_count > 0 else 0

        results.append(
            {
                "year": year,
                "month": month_offset,
                "occupied": active_count,
                "total": total_count,
                "occupancy_rate": round(min(rate, 100), 2),
            }
        )

    return results


@router.get("/recent-activity")
async def get_recent_activity(
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
) -> Dict[str, Any]:
    company_id = current_user.company_id

    # Last 10 payments
    payments_result = await db.execute(
        select(Payment)
        .join(Lease, Payment.lease_id == Lease.id)
        .join(Property, Lease.property_id == Property.id)
        .where(Property.company_id == company_id)
        .order_by(Payment.created_at.desc())
        .limit(10)
    )
    payments = payments_result.scalars().all()

    # Last 10 maintenance updates
    maintenance_result = await db.execute(
        select(MaintenanceRequest)
        .join(Property, MaintenanceRequest.property_id == Property.id)
        .where(Property.company_id == company_id)
        .order_by(MaintenanceRequest.updated_at.desc().nullsfirst(), MaintenanceRequest.created_at.desc())
        .limit(10)
    )
    maintenance = maintenance_result.scalars().all()

    return {
        "recent_payments": [
            {
                "id": str(p.id),
                "lease_id": str(p.lease_id),
                "amount": p.amount,
                "status": p.status,
                "payment_date": p.payment_date.isoformat(),
                "receipt_number": p.receipt_number,
                "created_at": p.created_at.isoformat(),
            }
            for p in payments
        ],
        "recent_maintenance": [
            {
                "id": str(m.id),
                "property_id": str(m.property_id),
                "title": m.title,
                "priority": m.priority,
                "status": m.status,
                "created_at": m.created_at.isoformat(),
                "updated_at": m.updated_at.isoformat() if m.updated_at else None,
            }
            for m in maintenance
        ],
    }
