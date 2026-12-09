"""Четыре страницы используют ту же логику чтения, что JSON API."""
from fastapi import APIRouter, Request, HTTPException
from fastapi.templating import Jinja2Templates
from core.config import ROOT
from core.current_user import Sessions, SessionToken
from api.smart_devices import (
    BatchId, DB, Current, FeedId, Limit, MeanMax, OptionalCurrent, Page, Storage,
    draft, read_catalogue, read_feed, set_feed_headers,
)

router = APIRouter(include_in_schema=False)
templates = Jinja2Templates(directory=ROOT / "templates")

@router.get("/smart_devices/grid")
async def grid_page(request: Request, db: DB, current: OptionalCurrent, storage: Storage,
                    mean_max: MeanMax = None, page: Page = 1, limit: Limit = 10):
    catalogue = await read_catalogue(db, current, mean_max, page, limit)
    return templates.TemplateResponse(request=request, name="smart_devices_grid.html", context={
        "cards": catalogue.data, "page": page, "limit": limit, "last_page": (catalogue.total + limit - 1) // limit,
        "mean_max": mean_max, "active": "grid", "media_url": storage.url}, headers={"Cache-Control": "no-store"})

@router.get("/smart_devices/feed")
async def feed_page(request: Request, db: DB, current: OptionalCurrent, storage: Storage,
                    sessions: Sessions, token: SessionToken, id: FeedId = None, next: bool = False, batch: BatchId = None):
    device, guest_token = await read_feed(request, db, current, sessions, token, id, next, batch)
    response = templates.TemplateResponse(request=request, name="smart_devices_feed.html", context={
        "device": device, "active": "feed", "media_url": storage.url})
    set_feed_headers(response, guest_token)
    return response

@router.get("/smart_devices/add")
async def add_page(request: Request, db: DB, current: Current, storage: Storage):
    try:
        device = await draft(db, current, storage)
    except HTTPException as exc:
        if exc.status_code != 404:
            raise
        device = None
    return templates.TemplateResponse(request=request, name="smart_devices_add.html", context={
        "device": device, "active": "add", "media_url": storage.url})

@router.get("/register")
async def register_page(request: Request):
    return templates.TemplateResponse(request=request, name="users_register.html", context={"active": "register"})
