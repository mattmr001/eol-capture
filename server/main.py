# ABOUTME: FastAPI application entry point for the co-design capture server.
# ABOUTME: Serves the REST API and starts the background job worker on startup.

import asyncio
import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI

from database import get_db, init_db
from routes import router
from worker import run_worker

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(name)s %(levelname)s %(message)s")


@asynccontextmanager
async def lifespan(app: FastAPI):
    await init_db()
    worker_task = asyncio.create_task(run_worker())
    yield
    worker_task.cancel()


app = FastAPI(title="Co-Design Capture Server", lifespan=lifespan)
app.include_router(router)


@app.get("/health")
async def health():
    db = await get_db()
    journal_mode = await db.execute("PRAGMA journal_mode")
    row = await journal_mode.fetchone()
    return {"status": "ok", "journal_mode": row[0]}
