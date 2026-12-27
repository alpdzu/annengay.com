"""Reads the public TF2 stats from Steam and writes tf2.json. No key needed.

Usage: python3 .github/tf2.py [previous.json]
"""
import json
import sys
import time
import urllib.request
import xml.etree.ElementTree as ET
from datetime import datetime, timezone

PROFILE = "https://steamcommunity.com/id/alpdzu/"


def read(url):
    for attempt in range(3):
        try:
            with urllib.request.urlopen(url, timeout=30) as answer:
                return ET.fromstring(answer.read())
        except Exception:
            if attempt == 2:
                raise
            time.sleep(10)


def number(text):
    return float(text.replace(",", ""))


stats = read(PROFILE + "stats/TF2/?xml=1")
classes = [
    {"name": c.findtext("className"), "hours": round(int(c.findtext("playtimeSeconds")) / 3600)}
    for c in stats.iter("classData")
]
achievements = stats.find("achievements")
if not classes or achievements is None:
    sys.exit("Steam sent no TF2 stats. Is the profile still public?")

# Steam only lists total hours for recently played games. When TF2 is not in
# that list the total has not changed either, so the last known one is kept.
total = None
for game in read(PROFILE + "?xml=1").iter("mostPlayedGame"):
    if (game.findtext("gameLink") or "").endswith("/app/440"):
        total = round(number(game.findtext("hoursOnRecord")))
if total is None and len(sys.argv) > 1:
    with open(sys.argv[1]) as file:
        total = json.load(file)["total"]

data = {
    "total": total,
    "recent": number(stats.findtext("stats/hoursPlayed") or "0"),
    "achievements": [sum(a.get("closed") == "1" for a in achievements), len(achievements)],
    "classes": sorted(classes, key=lambda c: -c["hours"]),
    "updated": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%MZ"),
}
with open("tf2.json", "w") as file:
    json.dump(data, file, indent=1)
    file.write("\n")
print(json.dumps(data))
