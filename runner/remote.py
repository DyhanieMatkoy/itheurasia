import argparse
import io
import json
from pathlib import Path
import sys
import tarfile
import uuid
import paramiko

ROOT = Path(__file__).resolve().parents[1]
CONFIG = Path(r"F:\dev26\generals\filthraid\Tools\deploy.local.json")
HOST = "192.168.0.39"
USER = "kassir"


def run(client, command):
    _, stdout, stderr = client.exec_command(command, timeout=600)
    output = stdout.read().decode("utf-8", errors="replace")
    errors = stderr.read().decode("utf-8", errors="replace")
    code = stdout.channel.recv_exit_status()
    if output:
        print(output, end="")
    if errors:
        print(errors, end="", file=sys.stderr)
    if code:
        raise RuntimeError(f"Remote command failed: {code}")


def deploy_dashboard(client):
    source = ROOT / "src/architecture-dashboard"
    token = uuid.uuid4().hex
    archive = io.BytesIO()
    with tarfile.open(fileobj=archive, mode="w:gz") as tar:
        for name in ("Dockerfile", "index.html", "models.json"):
            tar.add(source / name, arcname=name)
    remote = f"/tmp/itheurasia-architecture-{token}.tar.gz"
    sftp = client.open_sftp()
    try:
        with sftp.open(remote, "wb") as target:
            target.write(archive.getvalue())
    finally:
        sftp.close()
    script = f"""
set -eu
archive='{remote}'
directory=$(mktemp -d)
trap 'rm -rf "$directory"; rm -f "$archive"' EXIT
tar -xzf "$archive" -C "$directory"
docker build -t itheurasia-architecture:{token} "$directory"
old=""
if docker inspect itheurasia-architecture >/dev/null 2>&1; then
  old=itheurasia-architecture-previous-{token}
  docker rename itheurasia-architecture "$old"
  docker stop "$old" >/dev/null
fi
if ! docker run -d --name itheurasia-architecture --restart unless-stopped -p 3480:3480 itheurasia-architecture:{token} >/dev/null; then
  if [ -n "$old" ]; then docker rename "$old" itheurasia-architecture; docker start itheurasia-architecture >/dev/null; fi
  exit 1
fi
if ! docker exec itheurasia-architecture python -c "import urllib.request; urllib.request.urlopen('http://127.0.0.1:3480/models.json',timeout=5)"; then
  docker rm -f itheurasia-architecture >/dev/null
  if [ -n "$old" ]; then docker rename "$old" itheurasia-architecture; docker start itheurasia-architecture >/dev/null; fi
  exit 1
fi
echo 'Architecture dashboard: http://192.168.0.39:3480/'
"""
    run(client, "bash -s <<'RUNNER_SCRIPT'\n" + script + "\nRUNNER_SCRIPT")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("action", choices=("status", "deploy-dashboard"))
    args = parser.parse_args()
    settings = json.loads(CONFIG.read_text(encoding="utf-8"))
    if settings.get("ssh_user") != USER:
        raise RuntimeError("SSH user differs from configured account")
    client = paramiko.SSHClient()
    client.load_system_host_keys()
    client.set_missing_host_key_policy(paramiko.RejectPolicy())
    try:
        client.connect(HOST, username=USER, password=settings["ssh_password"], allow_agent=False, look_for_keys=False, timeout=10)
        if args.action == "status":
            run(client, "docker ps -a --format '{{.Names}}\t{{.Status}}\t{{.Ports}}'")
        else:
            deploy_dashboard(client)
    finally:
        client.close()


if __name__ == "__main__":
    try:
        main()
    except Exception as error:
        print(f"Ошибка: {error}", file=sys.stderr)
        sys.exit(1)
