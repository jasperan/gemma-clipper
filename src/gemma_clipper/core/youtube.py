"""yt-dlp integration for downloading and inspecting YouTube videos."""

from __future__ import annotations

import asyncio
import logging
from dataclasses import dataclass
from pathlib import Path
from urllib.parse import urlsplit

import yt_dlp

from gemma_clipper.config import settings

logger = logging.getLogger(__name__)

YOUTUBE_HOSTS = frozenset(
    {"youtube.com", "www.youtube.com", "m.youtube.com", "music.youtube.com", "youtu.be"}
)


def is_allowed_youtube_url(url: str) -> bool:
    """Return True only for http(s) URLs on known YouTube hosts.

    yt-dlp will fetch whatever URL it is handed, so callers that accept URLs from
    untrusted input must restrict them to YouTube hosts to avoid SSRF.
    """
    try:
        parts = urlsplit(url.strip())
    except ValueError:
        return False
    return (
        parts.scheme in ("http", "https")
        and (parts.hostname or "").lower() in YOUTUBE_HOSTS
    )


def require_youtube_url(url: str) -> str:
    """Return *url* if it is an http(s) YouTube URL, else raise ValueError."""
    stripped = url.strip()
    if not is_allowed_youtube_url(stripped):
        raise ValueError("Only YouTube URLs are accepted.")
    return stripped


@dataclass
class DownloadResult:
    """Result of a successful video download."""

    path: Path
    title: str
    duration: float
    description: str
    thumbnail_url: str | None


_cached_cookie_opts: dict | None = None


def _cookie_opts() -> dict:
    """Build cookie options if a cookies file or browser is available."""
    global _cached_cookie_opts
    if _cached_cookie_opts is not None:
        return _cached_cookie_opts

    cookie_file = Path("cookies.txt")
    if cookie_file.exists():
        _cached_cookie_opts = {"cookiefile": str(cookie_file)}
        return _cached_cookie_opts
    # Try common browser cookie sources (works on desktop, not headless servers)
    for browser in ("chrome", "firefox", "brave", "edge"):
        try:
            yt_dlp.cookies.extract_cookies_from_browser(browser)
            _cached_cookie_opts = {"cookiesfrombrowser": (browser,)}
            return _cached_cookie_opts
        except Exception:
            continue
    _cached_cookie_opts = {}
    return _cached_cookie_opts


def _extract_info(url: str, output_dir: Path, max_resolution: int) -> tuple[dict, str]:
    """Blocking yt-dlp work; always called through ``asyncio.to_thread``."""
    opts = {
        "format": f"bestvideo[height<={max_resolution}]+bestaudio/best[height<={max_resolution}]",
        "merge_output_format": "mp4",
        "outtmpl": str(output_dir / "%(title)s.%(ext)s"),
        "quiet": True,
        "no_warnings": True,
        "max_filesize": settings.max_upload_size_mb * 1024 * 1024,
        "allowed_extractors": ["youtube", "youtube:.*"],
        **_cookie_opts(),
    }
    with yt_dlp.YoutubeDL(opts) as ydl:
        info = ydl.extract_info(url, download=True)
        # yt-dlp's metadata is optional; fail clearly rather than annotating it away.
        if not isinstance(info, dict):
            raise RuntimeError(f"yt-dlp returned no metadata for {url}")
        return info, ydl.prepare_filename(info)


async def download_video(
    url: str,
    output_dir: Path,
    max_resolution: int = 1080,
) -> DownloadResult:
    """Download a video via yt-dlp and return the result."""
    url = require_youtube_url(url)
    output_dir.mkdir(parents=True, exist_ok=True)

    # yt-dlp is fully synchronous: fetching browser cookies and downloading a video
    # can take minutes. Run it in a worker thread so the API keeps answering
    # requests while the download is in flight.
    info, filename = await asyncio.to_thread(_extract_info, url, output_dir, max_resolution)

    # yt-dlp may change the extension after merge.
    downloaded = Path(filename).with_suffix(".mp4")
    if not downloaded.exists():
        downloaded = Path(filename)

    return DownloadResult(
        path=downloaded,
        title=info.get("title", ""),
        duration=float(info.get("duration", 0)),
        description=info.get("description", ""),
        thumbnail_url=info.get("thumbnail"),
    )
