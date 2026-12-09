"""Load repeatable PostgreSQL data for the indices assignment."""
import argparse
import asyncio

from sqlalchemy import text

from core.config import ROOT, settings
from core.storage import get_storage
from db.session import engine

DEMO_OWNER = "__indices_demo__"

INSERT_DEVICES = text("""
    INSERT INTO smart_devices (
        title, type_label, model, description, status,
        traffic_mean, traffic_variance, created_at, formed_at, creator_id
    )
    SELECT
        kind || ' SMART ' || n, upper(kind), 'ST-' || n,
        'Тестовая карточка умного устройства для сравнения сетевого трафика.',
        'published',
        CASE WHEN n % 997 = 0 THEN 0.25 + (n % 25) / 100.0
             ELSE 0.75 + ((n * 73::bigint) % 3426) / 100.0 END,
        ((n * 13::bigint) % 500) / 100.0,
        CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, :creator_id
    FROM generate_series(1, :quantity) AS n
    CROSS JOIN LATERAL (
        SELECT (ARRAY['IP-камера', 'Робот-пылесос', 'Умная колонка',
                      'Видеодомофон', 'Датчик движения', 'Умная лампа'])[1 + n % 6] AS kind
    ) AS device_type
""")

ATTACH_MEDIA = text("""
    UPDATE smart_devices
    SET image_key = COALESCE(NULLIF(image_key, ''), :image_key),
        video_key = COALESCE(NULLIF(video_key, ''), :video_key)
    WHERE creator_id = :owner AND status = 'published'
      AND (NULLIF(image_key, '') IS NULL OR NULLIF(video_key, '') IS NULL)
""")


def upload_demo_media():
    storage = get_storage()
    bucket = settings.MINIO_BUCKET
    if not storage.client.bucket_exists(bucket):
        storage.ensure_public_bucket()
    image_key = "indices-demo/default.jpg"
    video_key = "indices-demo/default.mp4"
    storage.client.fput_object(bucket, image_key, str(ROOT / "static/img/default.jpg"), content_type="image/jpeg")
    storage.client.fput_object(bucket, video_key, str(ROOT / "static/video/default.mp4"), content_type="video/mp4")
    return image_key, video_key


def verify_demo_database(name):
    if name != settings.DB_NAME or not name.endswith(("_demo", "_test")):
        raise SystemExit("Specify the active DB_NAME explicitly. It must end with _demo or _test.")


async def run(quantity, with_media=False):
    try:
        async with engine.begin() as conn:
            # Serialize repeated seed commands in this database.
            await conn.execute(text("SELECT pg_advisory_xact_lock(25352001)"))
            await conn.execute(text("""
                INSERT INTO users (username, created_at)
                VALUES (:username, CURRENT_TIMESTAMP) ON CONFLICT (username) DO NOTHING
            """), {"username": DEMO_OWNER})
            owner = await conn.scalar(text("SELECT id FROM users WHERE username = :username"),
                                      {"username": DEMO_OWNER})
            count = await conn.scalar(text("SELECT count(*) FROM smart_devices WHERE creator_id = :owner"),
                                      {"owner": owner})
            if count == 0:
                await conn.execute(INSERT_DEVICES, {"creator_id": owner, "quantity": quantity})
                print(f"Added {quantity} demo cards.")
            elif count == quantity:
                print(f"Seed already contains {count} cards.")
            else:
                raise SystemExit(f"Demo owner already has {count} rows. Use the original count or another demo database.")
            if with_media:
                image_key, video_key = await asyncio.to_thread(upload_demo_media)
                result = await conn.execute(ATTACH_MEDIA, {
                    "owner": owner, "image_key": image_key, "video_key": video_key,
                })
                print(f"Attached MinIO media keys to {result.rowcount} demo cards.")
            await conn.execute(text("ANALYZE smart_devices"))
            totals = (await conn.execute(text("""
                SELECT count(*) AS total, count(*) FILTER (WHERE status = 'published') AS published
                FROM smart_devices
            """))).one()
            print(f"{settings.DB_NAME}: total={totals.total}, published={totals.published}")
    finally:
        await engine.dispose()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--database", required=True)
    parser.add_argument("--count", type=int, default=100_001)
    parser.add_argument("--with-media", action="store_true", help="Upload shared demo media to MinIO and fill missing keys.")
    args = parser.parse_args()
    verify_demo_database(args.database)
    if not 100_000 < args.count <= 1_000_000:
        parser.error("--count must be 100001..1000000")
    asyncio.run(run(args.count, args.with_media))
