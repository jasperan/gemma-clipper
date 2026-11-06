"""Regression tests: clip creation/export and subprocess runs are bounded."""

import asyncio

import pytest

from gemma_clipper.api.routes import clips as clips_routes
from gemma_clipper.core._subprocess import run_cmd
from gemma_clipper.db import get_db


def _make_job(duration: float | None = 60.0) -> str:
    async def _insert() -> None:
        db = await get_db()
        try:
            await db.execute(
                "INSERT INTO jobs (id, status, source_type, source_name, video_duration)"
                " VALUES ('j1', 'completed', 'upload', 'a.mp4', ?)",
                (duration,),
            )
            await db.commit()
        finally:
            await db.close()

    asyncio.run(_insert())
    return "j1"


@pytest.mark.parametrize("start,end", [(-1e9, 1e9), (-5, 10), (0, 1e9)])
def test_custom_clip_outside_source_rejected(client, start, end):
    job = _make_job()
    r = client.post(f"/api/clips/{job}/custom", params={"start_time": start, "end_time": end})
    assert r.status_code == 400


def test_custom_clip_in_range_accepted(client):
    job = _make_job()
    r = client.post(f"/api/clips/{job}/custom", params={"start_time": 1, "end_time": 5})
    assert r.status_code == 201


def test_custom_clip_count_capped(client, monkeypatch):
    monkeypatch.setattr(clips_routes, "MAX_CLIPS_PER_JOB", 3)
    job = _make_job()
    codes = [
        client.post(f"/api/clips/{job}/custom", params={"start_time": i, "end_time": i + 1}).status_code
        for i in range(5)
    ]
    assert codes == [201, 201, 201, 413, 413]


async def test_run_cmd_times_out():
    with pytest.raises(RuntimeError, match="timed out"):
        await run_cmd("sleep", "30", timeout=0.2)
