"""Check the numbers in js/content/metrics.js against each other and against the repository."""
import json
import re
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
JS = (ROOT / "visualization/js/content/metrics.js").read_text(encoding="utf-8")
README = (ROOT / "README.md").read_text(encoding="utf-8")
NB = json.loads((ROOT / "notebooks/taxi_pipeline.ipynb").read_text(encoding="utf-8"))
OUT = "\n".join("".join(o.get("text", [])) + "".join(o.get("data", {}).get("text/plain", []))
                for c in NB["cells"] for o in c.get("outputs", []))

checks = []
def check(name, ok):
    checks.append(ok)
    print("PASS" if ok else "FAIL", name)

def num(key):
    return float(re.search(rf"\b{key}:\s*([\d.]+)", JS).group(1))

raw, silver, quar, outside, gold = (num(k) for k in ("raw", "silver", "quarantined", "outsideWindow", "goldTrips"))
check("raw - quarantined = silver", raw - quar == silver)
check("silver - outside window = gold", silver - outside == gold)

hourly = [int(v) for v in re.search(r"hourly: \[([\d,]+)\]", JS).group(1).split(",")]
check("24 hourly rows summing to gold trips", len(hourly) == 24 and sum(hourly) == gold)
check("peak hour is 18 with 267,949", hourly.index(max(hourly)) == 18 and max(hourly) == 267949)
found = {int(h): int(t) for h, t in re.findall(r"^\|(\d{1,2})\s+\|(\d+)\s+\|$", OUT, re.M)}
check("hourly values match notebook output", all(found.get(h) == v for h, v in enumerate(hourly)))
check("average amount per trip", round(num("totalRevenue") / gold, 2) == num("avgAmountPerTrip"))

days = re.findall(r"\[(\d+),(\d+),([\d.]+)\]", JS.split("dailyCaptured")[1].split("topZones")[0])
for day, trips, revenue in days:
    if int(day) == 16:
        check("16 January matches README", "138,708" in README and "3,595,649.52" in README
              and (trips, revenue) == ("138708", "3595649.52"))
        continue
    row = re.search(rf"\|2025-01-{int(day):02d}\s*\|{trips}\s*\|[^\n]*\|([\d.]+)\s*\|", OUT)
    check(f"{day} January matches notebook", bool(row) and abs(float(row.group(1)) - float(revenue)) < 0.006)

zones = re.findall(r'zone: "([^"]+)", borough: "(\w+)", trips: (\d+), revenue: ([\d.]+)', JS)
check("ten zones listed", len(zones) == 10)
for zone, borough, trips, revenue in zones:
    row = re.search(rf"\|{borough}\s*\|{re.escape(zone)}\s*\|{trips}\s*\|([\d.E]+)\s*\|", OUT)
    check(f"{zone} matches notebook", bool(row) and abs(float(row.group(1)) - float(revenue)) < 0.006)

for text in ("3,475,226", "3,475,102", "144,118", "90,893", "3,475,080", "89,001,305.87", "267,949", "25.61"):
    check(f"{text} in README", text in README)

site = "".join(p.read_text(encoding="utf-8") for p in (ROOT / "visualization").rglob("*")
               if p.suffix in {".html", ".js", ".css", ".md"})
check("no keys or bucket name in the site", not re.search(r"AKIA[0-9A-Z]{16}|s3a://nyc-taxi|651616156058", site))

ignored = subprocess.run(["git", "ls-files", "--others", "--ignored", "--exclude-standard", "visualization"],
                         cwd=ROOT, capture_output=True, text=True).stdout.split()
ignored = [f for f in ignored if "__pycache__" not in f]
check(f"no site file is git-ignored {ignored}", not ignored)

print(f"\n{sum(checks)}/{len(checks)} checks passed")
raise SystemExit(0 if all(checks) else 1)
