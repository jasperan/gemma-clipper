"""Regression tests: scene analysis honours max_chunks and chunk_duration_seconds."""

from gemma_clipper.ai import analyzer
from gemma_clipper.config import settings


class _CountingClient:
    def __init__(self):
        self.calls = 0

    async def analyze_video_chunk(self, video_bytes, prompt):
        self.calls += 1
        return '{"description": "x", "interest_score": 0.5}'


async def test_analysis_is_capped(tmp_path, monkeypatch):
    segments = []

    async def fake_extract(video, start, end, out):
        segments.append((start, end))
        out.write_bytes(b"v")

    monkeypatch.setattr(analyzer, "extract_segment", fake_extract)
    monkeypatch.setattr(settings, "max_chunks", 4)
    monkeypatch.setattr(settings, "chunk_duration_seconds", 30)
    scenes = [{"id": str(i), "start_time": i * 1000.0, "end_time": i * 1000.0 + 900.0} for i in range(50)]

    client = _CountingClient()
    result = await analyzer.analyze_video(client, tmp_path / "v.mp4", scenes, total_duration=50000.0)

    assert len(result.chunks) == 4
    assert client.calls == 8
    assert all(end - start <= 30 for start, end in segments)
    assert result.chunks[0].end_time == 900.0
