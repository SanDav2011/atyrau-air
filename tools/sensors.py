"""Қоғамдық PM2,5 датчиктері (AirGradient ашық API, CC BY-SA 4.0) → data/sensors.json.
Тек Қазақстан аумағы. Қазгидромет посттарының жинағышына (collect.py) қатысы жоқ."""
import json, pathlib, sys, urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
URL = "https://api.airgradient.com/public/api/v1/world/locations/measures/current"
OUT = ROOT / "data" / "sensors.json"


def inside(x, y, ring):
    res = False
    for (x1, y1), (x2, y2) in zip(ring, ring[1:] + ring[:1]):
        if (y1 > y) != (y2 > y) and x < (x2 - x1) * (y - y1) / (y2 - y1) + x1:
            res = not res
    return res


def in_kz(lat, lng, polys):
    return any(inside(lng, lat, p[0]) and not any(inside(lng, lat, h) for h in p[1:]) for p in polys)


def site(u):
    if not u:
        return ""
    u = u.strip()
    return u if u.startswith(("http://", "https://")) else "https://" + u if u.startswith("www.") else ""


def main():
    polys = json.loads((ROOT / "data" / "kz-regions.json").read_text(encoding="utf-8"))["outline"]["coordinates"]
    req = urllib.request.Request(URL, headers={"User-Agent": "kz-air-map"})
    with urllib.request.urlopen(req, timeout=90) as r:
        rows = json.load(r)
    out = []
    for s in rows:
        lat, lng, pm = s.get("latitude"), s.get("longitude"), s.get("pm02")
        if lat is None or lng is None or pm is None or s.get("offline") or not in_kz(lat, lng, polys):
            continue
        out.append({"id": s.get("locationId"), "name": s.get("publicLocationName") or "", "lat": round(lat, 5), "lng": round(lng, 5),
                    "pm25": round(pm, 1), "time": s.get("timestamp"), "by": s.get("publicContributorName") or "",
                    "url": site(s.get("publicPlaceUrl"))})
    if not out:  # бос жауап ескі файлды өшірмейді
        sys.exit("датчик табылмады")
    out.sort(key=lambda s: s["id"])
    OUT.write_text(json.dumps({"source": "Data provided by AirGradient", "source_url": "https://www.airgradient.com",
                               "license": "CC-BY-SA 4.0", "license_url": "https://creativecommons.org/licenses/by-sa/4.0/",
                               "sensors": out}, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(len(out), "датчик")


if __name__ == "__main__":
    main()
