"""Shared fixtures: an API client backed by a throwaway data directory."""

import asyncio

import pytest
from fastapi.testclient import TestClient

from gemma_clipper.api.app import app
from gemma_clipper.config import settings
from gemma_clipper.db import init_db


@pytest.fixture
def client(tmp_path, monkeypatch):
    monkeypatch.setattr(settings, "upload_dir", tmp_path / "uploads")
    monkeypatch.setattr(settings, "output_dir", tmp_path / "output")
    monkeypatch.setattr(settings, "thumbnails_dir", tmp_path / "thumbnails")
    monkeypatch.setattr(settings, "db_path", tmp_path / "jobs.db")
    settings.ensure_dirs()
    asyncio.run(init_db())
    return TestClient(app)  # no lifespan: the background worker is not started
