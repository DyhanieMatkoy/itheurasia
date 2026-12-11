import json
import os
from pathlib import Path
import sys
import tempfile

settings = json.load(sys.stdin)
allowed = {"SMTP_USER", "SMTP_PASS", "SMTP_TO", "SMTP_HOST", "SMTP_PORT"}
if not settings.get("SMTP_PASS") or set(settings) - allowed:
    raise SystemExit("Invalid SMTP settings")
if any(not isinstance(value, str) or any(c in value for c in ("\r", "\n", "\0")) for value in settings.values()):
    raise SystemExit("Invalid SMTP value")

path = Path.home() / "itheurasia-site" / ".env.pilot"
old = path.read_text().splitlines()
lines = [line for line in old if line.split("=", 1)[0] not in settings]
if "SMTP_TO" in settings:
    previous = next((line for line in old if line.startswith("SMTP_TO=")), None)
    if previous and previous != f"SMTP_TO={settings['SMTP_TO']}":
        lines.append(f"# Previous recipient: {previous}")
    elif previous is None and not any(line.startswith("# Previous recipient:") for line in lines):
        lines.append("# Previous recipient: SMTP_TO was unset")
lines.extend(f"{key}={value}" for key, value in settings.items())
with tempfile.NamedTemporaryFile(mode="w", dir=path.parent, delete=False) as out:
    out.write("\n".join(lines) + "\n")
    out.flush()
    os.fsync(out.fileno())
    temporary = Path(out.name)
try:
    temporary.replace(path)
finally:
    if temporary.exists():
        temporary.unlink()
print("Production SMTP settings saved in existing environment file")
