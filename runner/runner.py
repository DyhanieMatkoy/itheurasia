"""ITHEurasia runner, adapted from CTM Runner."""
from __future__ import annotations

import argparse
import os
import queue
import subprocess
import sys
import threading
import tkinter as tk
from pathlib import Path
from tkinter import ttk
from urllib.request import urlopen
import webbrowser

from docker_tab import DockerTab

ROOT = Path(__file__).resolve().parents[1]
NODE = ROOT / "src/local-runtime/node_modules/node/bin/node.exe"
HOST = "kassir@192.168.0.39"
PYTHON = Path(os.environ.get("ITHEURASIA_PYTHON", sys.executable))
PROJECT = ROOT / "src/itheurasia-demo"
DATABASE = ROOT / "src/data/itheurasia-demo.sqlite"
POWERSHELL = "powershell.exe"

COMMANDS = {
    "Каталог проектов": ([POWERSHELL, "-NoProfile", "-ExecutionPolicy", "Bypass", "-File", str(ROOT / "src/project-catalog/start-local.ps1"), "-Python", str(PYTHON)], ROOT, "http://127.0.0.1:3430/health"),
    "Каталог подрядов": ([POWERSHELL, "-NoProfile", "-ExecutionPolicy", "Bypass", "-File", str(ROOT / "src/work-catalog/start-local.ps1"), "-Python", str(PYTHON)], ROOT, "http://127.0.0.1:3420/health"),
    "Next.js": ([str(NODE), str(PROJECT / "node_modules/next/dist/bin/next"), "dev", "-H", "127.0.0.1", "-p", "3411"], PROJECT, "http://127.0.0.1:3411/itheurasia-demo/login"),
    "Карта архитектуры": ([str(PYTHON), "-m", "http.server", "3480", "--bind", "127.0.0.1", "--directory", str(ROOT / "src/architecture-dashboard")], ROOT, "http://127.0.0.1:3480/"),
}


def environment():
    env = os.environ.copy()
    env["ITHEURASIA_SERVER_DEMO"] = "1"
    env.setdefault("ITHEURASIA_DEMO_DB_PATH", str(DATABASE))
    env["ITHEURASIA_PYTHON"] = str(PYTHON)
    env["PYTHONUNBUFFERED"] = "1"
    env["PYTHONIOENCODING"] = "utf-8"
    env["PATH"] = os.pathsep.join([str(NODE.parent), str(PYTHON.parent), env.get("PATH", "")])
    env["PYTHONPATH"] = os.pathsep.join(filter(None, [str(ROOT / "runner/.deps"), env.get("PYTHONPATH", "")]))
    return env


class RunnerApp:
    def __init__(self):
        self.root = tk.Tk()
        self.root.title("ITHEurasia Runner")
        self.root.geometry("1020x720")
        self.processes = {}
        self.events = queue.Queue()
        self.states = {}
        tabs = ttk.Notebook(self.root)
        tabs.pack(fill="both", expand=True)
        frame = ttk.Frame(tabs, padding=12)
        tabs.add(frame, text="Сервисы и публикация")
        docker = DockerTab(tabs, HOST)
        tabs.add(docker, text="Контейнеры · abis")
        tabs.bind("<<NotebookTabChanged>>", lambda _: docker.load() if tabs.select() == str(docker) else None)
        ttk.Label(frame, text="Локальные сервисы", font=("Segoe UI", 13, "bold")).pack(anchor="w")
        for name, (_, _, url) in COMMANDS.items():
            row = ttk.Frame(frame)
            row.pack(fill="x", pady=4)
            ttk.Label(row, text=name, width=23).pack(side="left")
            state = ttk.Label(row, text="Остановлен", width=18)
            state.pack(side="left")
            self.states[name] = state
            ttk.Button(row, text="Запустить", command=lambda name=name: self.start_service(name)).pack(side="left", padx=2)
            ttk.Button(row, text="Остановить", command=lambda name=name: self.stop_service(name)).pack(side="left", padx=2)
            ttk.Button(row, text="Открыть", command=lambda url=url: webbrowser.open(url)).pack(side="left", padx=2)
            ttk.Button(row, text="Проверить", command=lambda name=name, url=url: self.check(name, url)).pack(side="left", padx=2)
        ttk.Separator(frame).pack(fill="x", pady=12)
        ttk.Label(frame, text=f"Сборка и тестовый сервер {HOST}", font=("Segoe UI", 13, "bold")).pack(anchor="w")
        actions = ttk.Frame(frame)
        actions.pack(fill="x", pady=8)
        for label, args in [
            ("Сборка и проверки", ["build", "demo"]),
            ("План публикации", ["deploy", "demo", "--host", HOST, "--dry-run"]),
            ("Опубликовать приложение", ["deploy", "demo", "--host", HOST]),
        ]:
            ttk.Button(actions, text=label, command=lambda args=args: self.job("Сборка", [str(NODE), str(ROOT / "src/tui-cmd/main.mjs"), *args], ROOT)).pack(side="left", padx=2)
        remote = ttk.Frame(frame)
        remote.pack(fill="x")
        ttk.Button(remote, text="Статус контейнеров", command=lambda: tabs.select(docker)).pack(side="left", padx=2)
        ttk.Button(remote, text="Опубликовать карту архитектуры", command=lambda: self.remote("deploy-dashboard")).pack(side="left", padx=2)
        ttk.Button(remote, text="Открыть карту сервера", command=lambda: webbrowser.open("http://192.168.0.39:3480/")).pack(side="left", padx=2)
        ttk.Button(remote, text="Открыть ITHEurasia", command=lambda: webbrowser.open("https://abitek.su:18443/itheurasia")).pack(side="left", padx=2)
        ttk.Label(frame, text="Журнал").pack(anchor="w", pady=(12, 3))
        self.log = tk.Text(frame, wrap="word", height=18)
        self.log.pack(fill="both", expand=True)
        self.root.after(150, self.drain)
        self.root.protocol("WM_DELETE_WINDOW", self.close)

    def launch(self, name, args, cwd, tracked):
        if tracked and name in self.processes and self.processes[name].poll() is None:
            self.events.put((name, "Уже запущен"))
            return
        try:
            process = subprocess.Popen(
                list(map(str, args)), cwd=cwd, env=environment(),
                stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
                creationflags=subprocess.CREATE_NO_WINDOW if os.name == "nt" else 0,
            )
        except OSError as error:
            self.events.put((name, str(error)))
            return
        if tracked:
            self.processes[name] = process
            self.events.put((name, f"Запущен, PID {process.pid}"))
        def read_output():
            for line in iter(process.stdout.readline, b""):
                self.events.put((name, line.decode("utf-8", errors="replace").rstrip()))
            code = process.wait()
            self.events.put((name, f"Завершён, код {code}"))
            if tracked:
                self.events.put(("state", (name, process)))
        threading.Thread(target=read_output, daemon=True).start()

    def start_service(self, name):
        args, cwd, _ = COMMANDS[name]
        self.launch(name, args, cwd, True)
        if name in self.processes and self.processes[name].poll() is None:
            self.states[name].config(text="Запущен процесс")

    def stop_service(self, name):
        process = self.processes.get(name)
        if not process or process.poll() is not None:
            return
        if os.name == "nt":
            subprocess.run(["taskkill", "/PID", str(process.pid), "/T", "/F"], capture_output=True, creationflags=subprocess.CREATE_NO_WINDOW)
        else:
            process.terminate()

    def job(self, name, args, cwd):
        self.launch(name, args, cwd, False)

    def remote(self, action):
        self.job("Тестовый сервер", [str(PYTHON), str(ROOT / "runner/remote.py"), action], ROOT)

    def check(self, name, url):
        def probe():
            try:
                with urlopen(url, timeout=3) as response:
                    self.events.put((name, f"HTTP {response.status}: {url}"))
            except Exception as error:
                self.events.put((name, f"Недоступен: {error}"))
        threading.Thread(target=probe, daemon=True).start()

    def drain(self):
        while not self.events.empty():
            name, message = self.events.get()
            if name == "state":
                service, process = message
                if self.processes.get(service) is process:
                    self.states[service].config(text="Остановлен")
                continue
            self.log.insert("end", f"[{name}] {message}\n")
            self.log.see("end")
        self.root.after(150, self.drain)

    def close(self):
        for name in list(self.processes):
            self.stop_service(name)
        self.root.destroy()

    def run(self):
        self.root.mainloop()


def main():
    parser = argparse.ArgumentParser(description="Управление локальными сервисами и тестовым сервером ITHEurasia")
    parser.add_argument("--check-config", action="store_true", help="проверить пути и показать команды")
    args = parser.parse_args()
    if args.check_config:
        for name, (command, cwd, url) in COMMANDS.items():
            print(f"{name}: cwd={cwd}, url={url}, command={subprocess.list2cmdline(list(map(str, command)))}")
        print(f"Тестовый сервер: {HOST}")
        missing = [str(path) for path in (NODE, PROJECT / "node_modules/next/dist/bin/next") if not path.exists()]
        if missing:
            print("Отсутствуют: " + ", ".join(missing), file=sys.stderr)
            return 1
        return 0
    RunnerApp().run()
    return 0


if __name__ == "__main__":
    sys.exit(main())
