from app.db.base_class import Base  # noqa: F401

# Import all models so Alembic can detect them during autogenerate
from app.models.company import Company  # noqa: F401
from app.models.user import User  # noqa: F401
from app.models.property import Property, PropertyImage  # noqa: F401
from app.models.tenant import Tenant  # noqa: F401
from app.models.lease import Lease  # noqa: F401
from app.models.payment import Payment  # noqa: F401
from app.models.maintenance import MaintenanceRequest  # noqa: F401
from app.models.notification import Notification  # noqa: F401
