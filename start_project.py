import os
import signal
import subprocess
import sys
import time
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parent
FRONTEND_DIR = PROJECT_ROOT / 'frontend'
BACKEND_PORT = 8000
FRONTEND_PORT = 5173
BACKEND_URL = 'http://127.0.0.1:8000'
FRONTEND_URL = 'http://localhost:5173'


def is_windows() -> bool:
    return os.name == 'nt'


def find_processes_on_port(port: int):
    if not is_windows():
        return []

    try:
        result = subprocess.run(
            ['netstat', '-ano', '-p', 'tcp'],
            capture_output=True,
            text=True,
            check=False,
        )
        if result.returncode != 0:
            return []

        matches = []
        for line in result.stdout.splitlines():
            if ':' not in line:
                continue
            if f':{port}' not in line:
                continue
            parts = line.strip().split()
            if len(parts) >= 5:
                pid = parts[-1]
                if pid.isdigit():
                    matches.append(int(pid))
        return sorted(set(matches))
    except Exception:
        return []


def stop_processes_on_port(port: int):
    pids = find_processes_on_port(port)
    for pid in pids:
        try:
            os.kill(pid, signal.SIGTERM)
        except Exception:
            pass
        time.sleep(0.5)


def wait_for_http(url: str, timeout: float = 60.0):
    deadline = time.time() + timeout
    last_error = None

    while time.time() < deadline:
        try:
            import urllib.request

            with urllib.request.urlopen(url, timeout=2) as response:
                if response.status < 500:
                    return True
        except Exception as exc:
            last_error = exc
        time.sleep(1)

    if last_error:
        raise RuntimeError(f'Timeout waiting for {url}: {last_error}')
    raise RuntimeError(f'Timeout waiting for {url}')


def open_browser(url: str):
    try:
        if is_windows():
            os.startfile(url)
        else:
            subprocess.Popen(['xdg-open', url], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    except Exception as exc:
        print(f'Warning: could not open browser automatically: {exc}')


def run_in_new_powershell(command: str, cwd: str):
    if is_windows():
        subprocess.Popen(
            [
                'powershell',
                '-NoExit',
                '-ExecutionPolicy',
                'Bypass',
                '-Command',
                f'Set-Location -LiteralPath "{cwd}"; {command}',
            ],
            creationflags=subprocess.CREATE_NEW_CONSOLE,
            cwd=cwd,
            shell=True,
        )
    else:
        subprocess.Popen(
            ['bash', '-lc', f'cd "{cwd}" && {command}'],
            start_new_session=True,
        )


def print_banner():
    print('Starting DigitalTwin project...')
    print('Backend running at:')
    print(BACKEND_URL)
    print('')
    print('Frontend running at:')
    print(FRONTEND_URL)
    print('')


def main():
    print_banner()

    stop_processes_on_port(BACKEND_PORT)
    stop_processes_on_port(FRONTEND_PORT)

    backend_cmd = r'"' + str(PROJECT_ROOT / '.venv312' / 'Scripts' / 'python.exe') + r'" -m uvicorn backend.app:app --reload'
    frontend_cmd = 'npm run dev'

    run_in_new_powershell(backend_cmd, str(PROJECT_ROOT))
    run_in_new_powershell(frontend_cmd, str(FRONTEND_DIR))

    try:
        wait_for_http(BACKEND_URL)
        wait_for_http(FRONTEND_URL)
    except Exception as exc:
        print(f'Error while starting services: {exc}')
        raise

    print('')
    print('Backend running at:')
    print(BACKEND_URL)
    print('')
    print('Frontend running at:')
    print(FRONTEND_URL)
    print('')
    print('Opening browser...')
    open_browser(FRONTEND_URL)

    try:
        while True:
            time.sleep(1)
    except KeyboardInterrupt:
        print('\nShutting down project launcher...')
        sys.exit(0)


if __name__ == '__main__':
    main()
