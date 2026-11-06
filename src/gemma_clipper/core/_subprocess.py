"""Shared async subprocess runner for ffmpeg/ffprobe commands."""

from __future__ import annotations

import asyncio
import logging

logger = logging.getLogger(__name__)

DEFAULT_TIMEOUT_SECONDS = 1800.0


async def run_cmd(*cmd: str, timeout: float = DEFAULT_TIMEOUT_SECONDS) -> tuple[bytes, bytes]:
    """Run a subprocess, return (stdout, stderr). Raises RuntimeError on failure or timeout."""
    proc = await asyncio.create_subprocess_exec(
        *cmd, stdout=asyncio.subprocess.PIPE, stderr=asyncio.subprocess.PIPE
    )
    try:
        stdout, stderr = await asyncio.wait_for(proc.communicate(), timeout=timeout)
    except asyncio.TimeoutError:
        proc.kill()
        await proc.wait()
        raise RuntimeError(f"{cmd[0]} timed out after {timeout:g}s") from None
    if proc.returncode != 0:
        raise RuntimeError(
            f"{cmd[0]} failed (exit {proc.returncode}): {stderr.decode(errors='replace')[:500]}"
        )
    return stdout, stderr
