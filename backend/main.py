import os
from dotenv import load_dotenv

load_dotenv()

from aiohttp import web
from aiohttp_asgi import ASGIResource
from sockjs import add_endpoint

from backend.api import app as fastapi_app
from backend.db import init_db
from backend.sockjs_server import stomp_handler

DEFAULT_HOST = '0.0.0.0'
DEFAULT_PORT = int(os.getenv('PORT', '8080'))


async def on_startup(app: web.Application) -> None:
    await init_db()


def create_app() -> web.Application:
    app = web.Application()
    app.on_startup.append(on_startup)
    add_endpoint(app, stomp_handler, prefix='/ws', cookie_needed=False)
    asgi_resource = ASGIResource(fastapi_app, root_path='/')
    asgi_resource.lifespan_mount(app)
    app.router.register_resource(asgi_resource)
    return app


if __name__ == '__main__':
    web.run_app(create_app(), host=DEFAULT_HOST, port=DEFAULT_PORT)
