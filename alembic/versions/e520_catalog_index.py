"""Index the published catalogue filter."""
from alembic import op

revision = "e520_catalog_index"
down_revision = "d421_media_keys"
branch_labels = None
depends_on = None


def upgrade():
    op.create_index("idx_smart_devices_status_traffic_mean", "smart_devices", ["status", "traffic_mean"])


def downgrade():
    op.drop_index("idx_smart_devices_status_traffic_mean", table_name="smart_devices")
