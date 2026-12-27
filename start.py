#!/usr/bin/env python3
r"""
AETHER AI — Single-Command Installer & Launcher
Installs missing backend (Python) & frontend (Node.js) dependencies automatically,
starts FastAPI + Next.js, and opens http://127.0.0.1:3000 in Google Chrome.

Usage:
    python start.py          (Windows / macOS / Linux)
    .\start.bat              (Windows one-line command or double-click)
    ./start.sh               (macOS / Linux)
"""

from __future__ import annotations

import hashlib
import os
import platform
import shutil
import signal
import subprocess
import sys
import time
import urllib.request
import webbrowser
from pathlib import Path

ROOT = Path(__file__).resolve().parent
BACKEND = ROOT / "backend"
FRONTEND = ROOT / "frontend"
VENV_DIR = BACKEND / ".venv"
BACKEND_URL = "http://127.0.0.1:8000"
FRONTEND_URL = "http://127.0.0.1:3000"
IS_WIN = platform.system() == "Windows"


def file_hash(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()[:16] if path.exists() else ""


def banner(msg: str) -> None:
    print(f"\n[AETHER] {msg}", flush=True)


def check_tool(name: str, install_hint: str) -> str:
    found = shutil.which(name)
    if not found:
        print(f"\n[ERROR] '{name}' was not found on your PATH.")
        print(f"        {install_hint}")
        sys.exit(1)
    return found


def venv_python() -> Path:
    return VENV_DIR / ("Scripts/python.exe" if IS_WIN else "bin/python")


def ensure_env_file() -> None:
    env_file = ROOT / ".env"
    example = ROOT / ".env.example"
    if not env_file.exists() and example.exists():
        shutil.copyfile(example, env_file)
        banner("Created .env from .env.example")


def ensure_backend_deps() -> Path:
    req_file = BACKEND / "requirements.txt"
    stamp_file = VENV_DIR / ".req_hash"
    py = venv_python()

    if not py.exists():
        banner("Creating Python virtual environment (backend/.venv)...")
        subprocess.check_call([sys.executable, "-m", "venv", str(VENV_DIR)])

    expected = file_hash(req_file)
    current = stamp_file.read_text(encoding="utf-8").strip() if stamp_file.exists() else ""

    if expected != current:
        banner("Installing backend Python packages (first run or updated requirements)...")
        subprocess.check_call([str(py), "-m", "pip", "install", "--upgrade", "pip", "-q"])
        subprocess.check_call([str(py), "-m", "pip", "install", "-r", str(req_file)])
        stamp_file.write_text(expected, encoding="utf-8")
    else:
        banner("Backend Python packages already up to date.")
    return py


def ensure_frontend_deps() -> str:
    npm_cmd = check_tool("npm", "Please install Node.js LTS (https://nodejs.org) and re-run.")
    pkg_file = FRONTEND / "package.json"
    node_modules = FRONTEND / "node_modules"
    stamp_file = node_modules / ".pkg_hash"

    expected = file_hash(pkg_file)
    current = stamp_file.read_text(encoding="utf-8").strip() if stamp_file.exists() else ""

    if not node_modules.exists() or expected != current:
        banner("Installing frontend npm packages (first run or updated package.json)...")
        subprocess.check_call([npm_cmd, "install", "--legacy-peer-deps", "--no-audit", "--no-fund"], cwd=str(FRONTEND), shell=IS_WIN)
        node_modules.mkdir(parents=True, exist_ok=True)
        stamp_file.write_text(expected, encoding="utf-8")
    else:
        banner("Frontend npm packages already up to date.")
    return npm_cmd


def wait_for_url(url: str, timeout: int = 90) -> bool:
    deadline = time.time() + timeout
    while time.time() < deadline:
        try:
            with urllib.request.urlopen(url, timeout=2) as resp:
                if resp.status < 500:
                    return True
        except Exception:
            time.sleep(0.8)
    return False


def open_in_chrome(url: str) -> None:
    candidates: list[str] = []
    if IS_WIN:
        candidates = [
            os.path.expandvars(r"%ProgramFiles%\Google\Chrome\Application\chrome.exe"),
            os.path.expandvars(r"%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe"),
            os.path.expandvars(r"%LocalAppData%\Google\Chrome\Application\chrome.exe"),
        ]
    elif platform.system() == "Darwin":
        candidates = ["/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"]
    else:
        for cmd in ("google-chrome", "chromium", "chromium-browser"):
            found = shutil.which(cmd)
            if found:
                candidates.append(found)

    for exe in candidates:
        if exe and Path(exe).exists():
            try:
                subprocess.Popen([exe, url], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
                banner(f"Opened {url} in Google Chrome.")
                return
            except Exception:
                pass

    banner(f"Chrome executable not found — opening {url} in default browser.")
    webbrowser.open(url)


def terminate_proc(proc: subprocess.Popen | None) -> None:
    if proc is None or proc.poll() is not None:
        return
    try:
        if IS_WIN:
            subprocess.call(
                ["taskkill", "/F", "/T", "/PID", str(proc.pid)],
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
            )
        else:
            os.killpg(os.getpgid(proc.pid), signal.SIGTERM)
    except Exception:
        try:
            proc.terminate()
        except Exception:
            pass


def main() -> None:
    print("============================================================")
    print("  AETHER AI — Learn Anything. Master Everything. Forget Nothing.")
    print("============================================================")

    check_tool("node", "Please install Node.js LTS (https://nodejs.org) and re-run.")
    ensure_env_file()
    py = ensure_backend_deps()
    npm_cmd = ensure_frontend_deps()

    popen_kwargs = {"creationflags": subprocess.CREATE_NEW_PROCESS_GROUP} if IS_WIN else {"start_new_session": True}

    backend_proc: subprocess.Popen | None = None
    frontend_proc: subprocess.Popen | None = None

    try:
        banner("Starting FastAPI backend on http://127.0.0.1:8000 ...")
        backend_proc = subprocess.Popen(
            [str(py), "-m", "uvicorn", "app.main:app", "--host", "127.0.0.1", "--port", "8000"],
            cwd=str(BACKEND),
            **popen_kwargs,
        )
        if not wait_for_url(f"{BACKEND_URL}/api/v1/health", timeout=45):
            print("[ERROR] Backend failed to start within 45s. Check logs above.")
            sys.exit(1)

        banner("Starting Next.js frontend on http://127.0.0.1:3000 ...")
        env = os.environ.copy()
        env.setdefault("NEXT_PUBLIC_API_URL", f"{BACKEND_URL}/api/v1")
        frontend_proc = subprocess.Popen(
            [npm_cmd, "run", "dev"],
            cwd=str(FRONTEND),
            env=env,
            shell=IS_WIN,
            **popen_kwargs,
        )
        wait_for_url(FRONTEND_URL, timeout=90)

        open_in_chrome(FRONTEND_URL)
        print("\n------------------------------------------------------------")
        print(f"  Frontend : {FRONTEND_URL}")
        print(f"  API Docs : {BACKEND_URL}/docs")
        print("  Demo Student : student123@gmail.com /  Studdent123!")
        print("  Demo Teacher : teacher123@gmail.com /  Teacher123!")
        print("  Demo Admin   : admin123@gmail.com   /  Admin123!")
        print("  Press Ctrl+C to stop both servers.")
        print("------------------------------------------------------------\n", flush=True)

        while backend_proc.poll() is None and frontend_proc.poll() is None:
            time.sleep(1)

    except KeyboardInterrupt:
        banner("Shutting down AETHER AI...")
    finally:
        terminate_proc(frontend_proc)
        terminate_proc(backend_proc)
        banner("All services stopped.")


if __name__ == "__main__":
    main()
