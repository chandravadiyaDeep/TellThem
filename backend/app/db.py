import asyncpg
from .config import Settings


async def open_pool(settings: Settings):
    # Use the Supabase Session Pooler URL with TLS for the long-running API process.
    return await asyncpg.create_pool(
        dsn=settings.database_url,
        min_size=1,
        max_size=10,
        command_timeout=15,
        server_settings={"search_path": "private,public"},
    )


async def close_pool(pool) -> None:
    if pool is not None:
        await pool.close()
