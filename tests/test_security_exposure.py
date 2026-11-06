"""Regression tests for the network exposure of the API."""

from gemma_clipper.config import Settings


def test_default_bind_is_loopback():
    assert Settings().api_host == "127.0.0.1"


def test_cross_site_write_is_refused(client):
    r = client.post(
        "/api/videos/youtube",
        json={"url": "https://youtu.be/x"},
        headers={"Origin": "https://evil.example"},
    )
    assert r.status_code == 403


def test_local_ui_origin_not_refused_by_origin_check(client):
    r = client.delete("/api/videos/none", headers={"Origin": "http://127.0.0.1:5173"})
    assert r.status_code != 403
