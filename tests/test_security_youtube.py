"""Regression tests: the YouTube import must not fetch arbitrary URLs."""

import pytest

from gemma_clipper.core.youtube import download_video, require_youtube_url


@pytest.mark.parametrize(
    "url",
    [
        "http://127.0.0.1:8000/v1/models",
        "http://169.254.169.254/latest/meta-data/",
        "file:///etc/passwd",
        "https://youtube.com.evil.example/watch?v=x",
        "https://evil.example/?u=youtube.com",
    ],
)
def test_non_youtube_urls_rejected_by_api(client, url):
    assert client.post("/api/videos/youtube", json={"url": url}).status_code == 400
    assert client.get("/api/videos").json() == []


def test_youtube_url_accepted_by_api(client):
    r = client.post("/api/videos/youtube", json={"url": "https://www.youtube.com/watch?v=abc"})
    assert r.status_code == 201


async def test_download_video_refuses_non_youtube(tmp_path):
    with pytest.raises(ValueError):
        await download_video("http://127.0.0.1:1/x", tmp_path)


def test_require_youtube_url_accepts_short_links():
    assert require_youtube_url("https://youtu.be/abc") == "https://youtu.be/abc"
