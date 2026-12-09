"""Check the catalogue and both feeds using the seeded demo PostgreSQL and real Redis."""
import asyncio
from hashlib import sha256
import os
from uuid import uuid4

import httpx
from sqlalchemy import delete, select

from core.config import settings
from core.current_user import get_sessions, session_key
from core.device_feed import FEED_COOKIE
from db.session import async_session_maker, engine
from main import app
from models import SmartDevice, User

CATALOGUE = "/api/smart_devices"
FEED = f"{CATALOGUE}/feed"


async def get(client, path, status=200, **params):
    response = await client.get(path, params=params)
    assert response.status_code == status, (response.url, response.status_code, response.text)
    return response


async def catalogue(client):
    unfiltered = (await get(client, CATALOGUE)).json()
    assert unfiltered["total"] > 100_000 and len(unfiltered["data"]) == 10
    pages = [(await get(client, CATALOGUE, mean_max=0.5, page=i, limit=20)).json() for i in (1, 2, 5, 6)]
    assert all(p["total"] == 100 and p["limit"] == 20 for p in pages)
    assert [len(p["data"]) for p in pages] == [20, 20, 20, 0]
    ids = [d["id"] for p in pages for d in p["data"]]
    assert sorted(set(ids)) == ids
    assert all(d["traffic_mean"] <= 0.5 for p in pages for d in p["data"])
    assert (await get(client, CATALOGUE, mean_max=0)).json() == {"page": 1, "limit": 10, "total": 0, "data": []}
    for params in ({"mean_max": -1}, {"mean_max": "nan"}, {"mean_max": "inf"}, {"page": 0},
                   {"page": 2.5}, {"limit": 0}, {"limit": 101}):
        assert not (await get(client, CATALOGUE, 404, **params)).content
    html = (await get(client, "/smart_devices/grid", mean_max=0.5, page=2, limit=20)).text
    assert html.count('class="card-link"') == 20
    assert "Страница 2 из 5" in html and "mean_max=0.5" in html
    schema = (await get(client, "/openapi.json")).json()
    assert set(schema["components"]["schemas"]["SmartDevicePage"]["properties"]) == {"total", "page", "limit", "data"}
    assert (await get(client, "/docs")).status_code == 200
    print("Catalogue: first, second, last, out of range, zero, invalid values, SSR, Swagger.")


async def read_batch(client, sessions, first, key):
    ordered = list(map(int, await sessions.lrange(key, 0, -1)))
    assert len(ordered) == len(set(ordered)) == 100
    assert first["position"] == 1 and first["id"] == ordered[0] and first["batch_size"] == 100
    assert (await get(client, FEED)).json() == first
    assert 0 < await sessions.ttl(key) <= settings.SESSION_TTL_SECONDS
    ssr = (await get(client, "/smart_devices/feed")).text
    assert "1 / 100" in ssr and first["batch_id"] in ssr

    async def advance(cursor):
        return (await get(client, FEED, id=cursor["id"], next="true", batch=cursor["batch_id"])).json()

    second, duplicate = await asyncio.gather(advance(first), advance(first))
    assert second == duplicate and second["id"] == ordered[1] and second["position"] == 2
    current = second
    for i in range(2, 100):
        current = await advance(current)
        assert current["id"] == ordered[i] and current["position"] == i + 1
        assert current["batch_id"] == first["batch_id"]
    after, retry = await asyncio.gather(advance(current), advance(current))
    assert after == retry and after["position"] == 1 and after["batch_number"] == first["batch_number"] + 1
    assert after["batch_id"] != first["batch_id"]
    new_ordered = list(map(int, await sessions.lrange(key, 0, -1)))
    assert len(new_ordered) == len(set(new_ordered)) == 100
    assert new_ordered[0] == after["id"] and set(new_ordered).isdisjoint(ordered)
    direct = (await get(client, FEED, id=ordered[0])).json()
    assert direct["id"] == ordered[0] and direct["position"] is None
    assert (await get(client, FEED)).json() == after
    return after, ordered


async def main():
    if not settings.DB_NAME.endswith(("_demo", "_test")):
        raise SystemExit("Use a dedicated seeded demonstration database.")
    sessions = get_sessions()
    redis_keys = []
    user_id = None
    credentials = {
        "username": f"indices_check_{uuid4().hex[:12]}",
        "password": uuid4().hex,
    }
    url = os.environ.get("INDICES_API_URL")
    transport = None if url else httpx.ASGITransport(app=app)
    try:
        async with httpx.AsyncClient(transport=transport, base_url=url or "http://test", timeout=20) as client:
            await catalogue(client)
            assert (await client.get("/api/users/me")).status_code == 401
            await get(client, FEED, 404, next="true")
            await get(client, FEED, 404, id=2_147_483_647)
            first_response = await get(client, FEED)
            assert "HttpOnly" in first_response.headers["set-cookie"]
            guest_key = "smart_devices:feed:guest:" + client.cookies[FEED_COOKIE]
            redis_keys.extend([guest_key, f"{guest_key}:state"])
            guest_cursor, _ = await read_batch(client, sessions, first_response.json(), guest_key)
            print("Guest: Redis order, 100 unique IDs, refresh, retry, batch rollover, direct card, SSR.")

            registered = await client.post("/api/users", json=credentials)
            assert registered.status_code == 201, registered.text
            user_id = registered.json()["id"]
            signed_in = await client.post("/api/users/login", json=credentials)
            assert signed_in.status_code == 200, signed_in.text
            token = client.cookies[settings.SESSION_COOKIE_NAME]
            user_key = "smart_devices:feed:user:" + sha256(token.encode()).hexdigest()
            redis_keys.extend([session_key(token), user_key, f"{user_key}:state"])
            assert (await get(client, "/api/users/me")).json()["id"] == user_id
            user_first = (await get(client, FEED)).json()
            assert user_first["batch_id"] != guest_cursor["batch_id"]
            await read_batch(client, sessions, user_first, user_key)
            assert (await client.post("/api/users/logout")).status_code == 200
            assert (await get(client, FEED)).json() == guest_cursor
            print("Signed in: separate Redis session and complete rollover; logout restores guest cursor.")
    finally:
        if redis_keys:
            await sessions.delete(*redis_keys)
        if user_id:
            async with async_session_maker.begin() as db:
                assert not await db.scalar(select(SmartDevice.id).where(SmartDevice.creator_id == user_id))
                await db.execute(delete(User).where(User.id == user_id))
        await sessions.aclose()
        await engine.dispose()


if __name__ == "__main__":
    asyncio.run(main())
