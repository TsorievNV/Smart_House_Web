"""The session keeps ordered IDs in Redis. PostgreSQL owns card visibility."""
from dataclasses import dataclass
from hashlib import sha256
import re
import secrets

from redis.exceptions import RedisError, WatchError
from sqlalchemy import func, select

from core.config import settings
from core.current_user import session_key
from models import SmartDevice

FEED_COOKIE = "smart_traffic_feed"
BATCH_SIZE = 100


@dataclass(frozen=True)
class FeedEntry:
    device_id: int
    batch_id: str
    batch_number: int
    position: int
    batch_size: int


async def feed_session(sessions, auth_token, user_id, guest_token):
    if user_id is not None and (key := session_key(auth_token)):
        identifier = sha256(auth_token.encode()).hexdigest()
        ttl = max(1, await sessions.ttl(key))
        return f"smart_devices:feed:user:{identifier}", ttl, None
    if not guest_token or not re.fullmatch(r"[A-Za-z0-9_-]{43}", guest_token):
        guest_token = secrets.token_urlsafe(32)
    return f"smart_devices:feed:guest:{guest_token}", settings.SESSION_TTL_SECONDS, guest_token


async def sample_ids(db, preceding):
    query = select(SmartDevice.id).where(SmartDevice.status == "published")
    fresh = list(await db.scalars(
        query.where(SmartDevice.id.not_in(preceding)).order_by(func.random()).limit(BATCH_SIZE)
    ))
    if preceding and len(fresh) < BATCH_SIZE:
        # Small catalogues reuse the preceding batch only as far as necessary.
        fresh.extend(await db.scalars(query.where(SmartDevice.id.in_(preceding))
                                      .order_by(func.random()).limit(BATCH_SIZE - len(fresh))))
        secrets.SystemRandom().shuffle(fresh)
    return fresh


async def first_visible(db, ordered, start):
    if start >= len(ordered):
        return None
    query = select(SmartDevice.id).where(SmartDevice.status == "published")
    if await db.scalar(query.where(SmartDevice.id == ordered[start])):
        return start
    remaining = set(await db.scalars(query.where(SmartDevice.id.in_(ordered[start + 1:]))))
    return next((i for i in range(start + 1, len(ordered)) if ordered[i] in remaining), None)


async def current_feed_entry(db, sessions, key, ttl, *, after_id=None, batch_id=None):
    """Advance only from the current cursor, so retries cannot skip positions."""
    state_key = f"{key}:state"
    for _ in range(12):
        try:
            async with sessions.pipeline() as pipe:
                await pipe.watch(key, state_key)
                ordered = [int(value) for value in await pipe.lrange(key, 0, -1)]
                saved = await pipe.hgetall(state_key)
                token = saved.get("batch_id")
                number = int(saved.get("batch_number", 0))
                position = int(saved.get("position", 0))
                if not token or not 0 <= position < len(ordered):
                    ordered, token, number, position = [], None, 0, 0

                advance = (ordered and after_id == ordered[position]
                           and (batch_id is None or batch_id == token))
                position = await first_visible(db, ordered, position + int(bool(advance))) if ordered else None
                refill = position is None
                if refill:
                    ordered = await sample_ids(db, ordered)
                    token = secrets.token_hex(16)
                    number += 1
                    position = 0

                pipe.multi()
                if refill:
                    pipe.delete(key, state_key)
                    if ordered:
                        pipe.rpush(key, *ordered)
                if ordered:
                    pipe.hset(state_key, mapping={
                        "batch_id": token, "batch_number": number, "position": position,
                    })
                    pipe.expire(key, ttl)
                    pipe.expire(state_key, ttl)
                await pipe.execute()
                if not ordered:
                    return None
                return FeedEntry(ordered[position], token, number, position + 1, len(ordered))
        except WatchError:
            continue
    raise RedisError("The feed cursor changed too many times")
