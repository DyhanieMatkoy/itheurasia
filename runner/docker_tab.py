"""Docker controls for abis. Only full IDs from docker inspect are actionable."""
from datetime import datetime
import os
from pathlib import Path
import queue
import re
import subprocess
import threading
import tkinter as tk
from tkinter import messagebox, ttk

POLICIES = {
    "no": "Выключен",
    "unless-stopped": "До ручной остановки",
    "always": "Всегда",
    "on-failure": "При ошибке",
}
STATES = {"running": "Работает", "exited": "Остановлен", "created": "Создан",
          "paused": "На паузе", "restarting": "Перезапуск", "dead": "Сбой"}
LIST = """ids=$(docker ps -aq) || exit 1
if [ -n "$ids" ]; then
docker inspect --type container --format '{{.Id}}|{{.Name}}|{{.State.Status}}|{{.HostConfig.RestartPolicy.Name}}|{{.HostConfig.RestartPolicy.MaximumRetryCount}}|{{.Config.Image}}' $ids
fi"""


def command(action, cid, policy=""):
    if not re.fullmatch("[a-f0-9]{64}", cid):
        raise ValueError("Некорректный ID контейнера")
    if action in ("start", "stop"):
        return f"docker {action} {cid}"
    if action == "update" and policy in POLICIES:
        return f"docker update --restart={policy} {cid}"
    raise ValueError("Неизвестная операция")


def ssh(host, script):
    key = Path.home() / ".ssh" / "abis_deploy"
    args = ["ssh", "-T", "-oBatchMode=yes", "-oStrictHostKeyChecking=yes", "-oConnectTimeout=6"]
    if key.is_file():
        args.extend(["-i", str(key)])
    result = subprocess.run([*args, host, script], capture_output=True, timeout=50,
                            encoding="utf-8", errors="replace",
                            creationflags=subprocess.CREATE_NO_WINDOW if os.name == "nt" else 0)
    if result.returncode:
        raise RuntimeError(result.stderr.strip() or f"SSH завершился с кодом {result.returncode}")
    return result.stdout


def inventory(host):
    rows = {}
    for line in ssh(host, LIST).splitlines():
        cid, name, state, policy, retries, image = line.split("|", 5)
        policy = policy or "no"
        if policy == "on-failure" and retries != "0":
            policy += ":" + retries
        rows[cid] = (name.lstrip("/"), state, policy, image)
    return rows



class DockerTab(ttk.Frame):
    def __init__(self, parent, host):
        super().__init__(parent, padding=12)
        self.host = host
        self.results = queue.Queue()
        self.rows = {}
        self.busy = False
        header = ttk.Frame(self)
        header.pack(fill="x", pady=(0, 10))
        ttk.Label(header, text="Docker · abis", font=("Segoe UI", 14, "bold")).pack(side="left")
        self.count = ttk.Label(header)
        self.count.pack(side="left", padx=16)
        self.refresh = ttk.Button(header, text="Обновить", command=self.load)
        self.refresh.pack(side="right")
        self.query = tk.StringVar()
        ttk.Entry(header, textvariable=self.query, width=24).pack(side="right", padx=8)
        ttk.Label(header, text="Поиск").pack(side="right")
        self.query.trace_add("write", lambda *_: self.render())

        table = ttk.Frame(self)
        table.pack(fill="both", expand=True)
        self.tree = ttk.Treeview(table, columns=("name", "state", "policy", "image"),
                                 show="headings", selectmode="browse")
        for key, label, width in [("name", "Контейнер", 345), ("state", "Состояние", 120),
                                  ("policy", "Автозапуск", 170), ("image", "Образ", 245)]:
            self.tree.heading(key, text=label, anchor="w")
            self.tree.column(key, width=width, minwidth=width)
        y = ttk.Scrollbar(table, command=self.tree.yview)
        x = ttk.Scrollbar(table, orient="horizontal", command=self.tree.xview)
        self.tree.configure(yscrollcommand=y.set, xscrollcommand=x.set)
        table.columnconfigure(0, weight=1)
        table.rowconfigure(0, weight=1)
        self.tree.grid(row=0, column=0, sticky="nsew")
        y.grid(row=0, column=1, sticky="ns")
        x.grid(row=1, column=0, sticky="ew")
        self.tree.tag_configure("running", foreground="#116547")
        self.tree.tag_configure("exited", foreground="#687482")
        self.tree.bind("<<TreeviewSelect>>", self.select)
        bar = ttk.Frame(self)
        bar.pack(fill="x", pady=10)
        self.start = ttk.Button(bar, text="Запустить", command=lambda: self.act("start"))
        self.stop = ttk.Button(bar, text="Остановить", command=lambda: self.act("stop"))
        self.start.pack(side="left")
        self.stop.pack(side="left", padx=6)
        ttk.Label(bar, text="Автозапуск").pack(side="left", padx=(18, 6))
        self.policy = ttk.Combobox(bar, values=list(POLICIES.values()), width=23)
        self.policy.pack(side="left")
        self.policy.bind("<<ComboboxSelected>>", lambda _: self.controls())
        self.apply = ttk.Button(bar, text="Применить", command=lambda: self.act("update"))
        self.apply.pack(side="left", padx=6)
        self.info = ttk.Label(self, text="Выберите контейнер", wraplength=900)
        self.info.pack(anchor="w")
        self.after(120, self.poll)

    def selected(self):
        return next(iter(self.tree.selection()), "")

    def select(self, event=None):
        row = self.rows.get(self.selected())
        self.policy.set(POLICIES.get(row[2], row[2]) if row else "")
        self.controls()

    def controls(self):
        row = self.rows.get(self.selected())
        ready = bool(row) and not self.busy
        self.refresh.configure(state="disabled" if self.busy else "normal")
        self.policy.configure(state="readonly" if ready else "disabled")
        for button, enabled in [
            (self.start, ready and row[1] in ("created", "exited")),
            (self.stop, ready and row[1] in ("running", "restarting")),
            (self.apply, ready and self.policy.current() >= 0 and
             self.policy.get() != POLICIES.get(row[2], row[2])),
        ]:
            button.configure(state="normal" if enabled else "disabled")

    def render(self):
        previous = self.selected()
        self.tree.delete(*self.tree.get_children())
        term = self.query.get().strip().casefold()
        for cid, (name, state, policy, image) in sorted(self.rows.items(), key=lambda item: item[1][0]):
            if term in (name + " " + image).casefold():
                self.tree.insert("", "end", iid=cid, tags=(state,), values=(
                    name, STATES.get(state, state), POLICIES.get(policy, policy), image))
        if previous and self.tree.exists(previous):
            self.tree.selection_set(previous)
            self.tree.see(previous)
        running = sum(row[1] == "running" for row in self.rows.values())
        self.count.configure(text=f"Работают {running} из {len(self.rows)}")
        self.select()

    def act(self, action):
        cid = self.selected()
        if self.busy or cid not in self.rows:
            return
        name = self.rows[cid][0]
        policy = dict(zip(POLICIES.values(), POLICIES)).get(self.policy.get(), "")
        question = {"start": "Запустить", "stop": "Остановить",
                    "update": f"Задать автозапуск «{self.policy.get()}» для"}[action]
        if messagebox.askyesno("Docker · abis", f"{question} {name}?", parent=self, default="no"):
            self.load(command(action, cid, policy), name)

    def load(self, change=None, name=""):
        if self.busy:
            return
        self.busy = True
        self.controls()
        self.info.configure(text=f"Выполняется запрос к {self.host}…", foreground="#404850")

        def worker():
            done = ""
            try:
                if change:
                    ssh(self.host, change)
                    done = f"{name} · команда выполнена. "
                self.results.put((inventory(self.host), done + "Обновлено " + datetime.now().strftime("%H:%M:%S")))
            except Exception as exc:
                self.results.put((None, done + str(exc) + " Обновите список."))
        threading.Thread(target=worker, daemon=True).start()

    def poll(self):
        try:
            rows, message = self.results.get_nowait()
        except queue.Empty:
            pass
        else:
            self.busy = False
            self.rows = rows or {}
            self.render()
            self.info.configure(text=message, foreground="#a02a21" if rows is None else "#116547")
        self.after(120, self.poll)
