"""Cross-file invariants between code, docker-compose.yml and the frontend config."""

import ast
import json
import re
import shlex
from pathlib import Path
from urllib.parse import urlsplit

import yaml

import gemma_clipper
from gemma_clipper.config import Settings

ROOT = Path(__file__).resolve().parents[1]
PACKAGE = Path(gemma_clipper.__file__).resolve().parent


def _services() -> dict:
    return yaml.safe_load((ROOT / "docker-compose.yml").read_text())["services"]


def _command_flags(command) -> dict[str, str]:
    args = shlex.split(command) if isinstance(command, str) else [str(a) for a in command]
    return {a: args[i + 1] for i, a in enumerate(args[:-1]) if a.startswith("--")}


def _environment(service: dict) -> dict[str, str]:
    env = service.get("environment", {})
    if isinstance(env, dict):
        return {k: str(v) for k, v in env.items()}
    return dict(item.split("=", 1) for item in env if "=" in item)


def _published_host_ports(service: dict) -> list[int]:
    ports = []
    for entry in service.get("ports", []):
        if isinstance(entry, dict):
            ports.append(int(entry["published"]))
        else:
            parts = str(entry).split("/")[0].rsplit(":", 2)  # [ip:]host:container
            if len(parts) >= 2:
                ports.append(int(parts[-2]))
    return ports


def test_vllm_serves_the_model_the_client_requests_with_a_video_budget():
    """The API requests settings.gemma_model with one video per prompt (GemmaClient).

    vLLM refuses a model name it does not serve, and refuses video prompts unless
    --limit-mm-per-prompt budgets them (the flag is mandatory for Gemma 4 multimodal).
    """
    services = _services()
    flags = _command_flags(services["vllm"]["command"])
    assert flags.get("--model") == Settings.model_fields["gemma_model"].default
    assert "--limit-mm-per-prompt" in flags, "vLLM must be started with --limit-mm-per-prompt"
    assert json.loads(flags["--limit-mm-per-prompt"])["video"] >= 1

    # The API container reaches that server through the compose network.
    url = urlsplit(_environment(services["api"])["GCLIPPER_VLLM_BASE_URL"])
    default_path = urlsplit(Settings.model_fields["vllm_base_url"].default).path
    assert (url.hostname, url.port, url.path) == (
        "vllm",
        int(flags.get("--port", 8000)),
        default_path,
    )


def test_only_gclipper_prefixed_variables_configure_the_app(monkeypatch):
    default = Settings.model_fields["max_chunks"].default
    monkeypatch.delenv("GCLIPPER_MAX_CHUNKS", raising=False)
    monkeypatch.setenv("MAX_CHUNKS", str(default + 5))
    assert Settings().max_chunks == default
    monkeypatch.setenv("GCLIPPER_MAX_CHUNKS", str(default + 1))
    assert Settings().max_chunks == default + 1


def test_only_the_config_module_reads_the_environment():
    """Every tunable goes through Settings, so GCLIPPER_* is the whole configuration surface."""
    readers = {"environ", "getenv", "getenvb"}
    offenders = []
    for path in sorted(PACKAGE.rglob("*.py")):
        if path == PACKAGE / "config.py":
            continue
        for node in ast.walk(ast.parse(path.read_text())):
            from_os = isinstance(node, ast.ImportFrom) and node.module == "os"
            if (isinstance(node, ast.Attribute) and node.attr in readers) or (
                from_os and any(alias.name in readers for alias in node.names)
            ):
                offenders.append(f"{path.relative_to(PACKAGE)}:{node.lineno}")
    assert not offenders, f"read the environment outside config.py: {offenders}"


def test_compose_persists_the_storage_dirs_the_app_writes():
    """Storage paths default to CWD-relative dirs; the container runs in /app."""
    assert re.search(r"^WORKDIR\s+/app\s*$", (ROOT / "Dockerfile").read_text(), re.M)
    mounts = set()
    for volume in _services()["api"]["volumes"]:
        if isinstance(volume, dict):
            mounts.add((volume["source"], volume["target"]))
        else:
            source, target = str(volume).split(":")[:2]
            mounts.add((source, target))
    for field in ("upload_dir", "output_dir", "thumbnails_dir"):
        default = Settings.model_fields[field].default
        assert not default.is_absolute(), f"{field} must stay relative to the working directory"
        assert (f"./{default}", f"/app/{default}") in mounts, f"{field} is not mounted"


def test_cors_origins_cover_the_ui_entry_points():
    """The browser UI (Vite dev server, compose frontend) calls the API cross-origin."""
    vite = (ROOT / "frontend" / "vite.config.ts").read_text()
    dev_server = re.search(r"server\s*:\s*\{.*?\bport\s*:\s*(\d+)", vite, re.S)
    assert dev_server, "frontend/vite.config.ts no longer sets server.port"
    ports = {int(dev_server.group(1)), *_published_host_ports(_services()["frontend"])}
    origins = set(Settings.model_fields["cors_origins"].default)
    assert {f"http://localhost:{port}" for port in ports} <= origins
