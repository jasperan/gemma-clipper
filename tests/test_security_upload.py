"""Regression tests: ingest honours max_upload_size_mb."""

from gemma_clipper.config import settings


def test_oversized_upload_rejected_and_removed(client, monkeypatch):
    monkeypatch.setattr(settings, "max_upload_size_mb", 1)
    r = client.post("/api/videos/upload", files={"file": ("a.bin", b"x" * (3 * 1024 * 1024))})
    assert r.status_code == 413
    assert list(settings.upload_dir.iterdir()) == []
    assert client.get("/api/videos").json() == []


def test_upload_within_limit_accepted(client, monkeypatch):
    monkeypatch.setattr(settings, "max_upload_size_mb", 1)
    r = client.post("/api/videos/upload", files={"file": ("a.bin", b"x" * 1024)})
    assert r.status_code == 201
