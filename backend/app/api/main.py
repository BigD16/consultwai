from fastapi import APIRouter

from app.api.routes import agenda, auth, consulting, items, login, portal, private, users, utils
from app.core.config import settings

api_router = APIRouter()
api_router.include_router(auth.router)
api_router.include_router(login.router)
api_router.include_router(users.router)
api_router.include_router(utils.router)
api_router.include_router(items.router)
api_router.include_router(consulting.router)
api_router.include_router(agenda.router)
api_router.include_router(portal.router)


if settings.ENVIRONMENT == "local":
    api_router.include_router(private.router)
