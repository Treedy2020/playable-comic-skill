#!/usr/bin/env python3
"""Create, check and build a portable interactive comic. Python 3.10+."""
import argparse
import base64
import json
import math
import re
import shutil
import sys
from pathlib import Path

ASSETS = Path(__file__).resolve().parents[1] / "assets"
LANG = ("ja", "zh", "en")
LIMIT = 24 * 1024 * 1024
MEDIA = {".png": "image/png", ".webp": "image/webp", ".jpg": "image/jpeg",
         ".jpeg": "image/jpeg", ".wav": "audio/wav", ".mp3": "audio/mpeg"}


class Invalid(ValueError):
    pass


def need(ok, where, reason):
    if not ok:
        raise Invalid(f"{where} — {reason}")


def record(obj, where, required, optional=()):
    need(isinstance(obj, dict), where, "expected an object")
    missing = set(required) - obj.keys()
    extra = obj.keys() - set(required) - set(optional)
    need(not missing, where, f"missing {sorted(missing)}")
    need(not extra, where, f"unknown fields {sorted(extra)}")


def unique(items):
    out = {}
    for k, v in items:
        need(k not in out, k, "duplicate JSON key")
        out[k] = v
    return out


def read(path):
    need(not path.is_symlink() and path.is_file(), path.name, "expected a regular file")
    need(path.stat().st_size <= 1024 * 1024, path.name, "JSON exceeds 1 MiB")
    return json.loads(path.read_text(encoding="utf-8"), object_pairs_hook=unique)


def text(v, where, size=180):
    need(isinstance(v, str) and v.strip() and len(v) <= size
         and all(c.isprintable() or c == "\u3000" for c in v),
         where, f"expected a line of 1–{size} characters")


def translations(obj, where, size=80):
    record(obj, where, LANG)
    for code, line in obj.items():
        text(line, f"{where}.{code}", size)


def identifier(v, where):
    need(isinstance(v, str) and re.fullmatch(r"[a-z][a-z0-9_-]{0,39}", v), where, "invalid id")


def number(x, low, high, where, integer=False):
    ok = type(x) is int or (not integer and type(x) is float)
    need(ok and low <= x <= high, where, f"expected {low}…{high}")


def coords(seq, count, where):
    need(isinstance(seq, list) and len(seq) == count, where, f"expected {count} values")
    for x in seq:
        number(x, 0, 1, where)
    return seq


def story_check(s):
    record(s, "story", ("version", "title", "teams", "score", "players", "language", "beats"))
    number(s["version"], 1, 1, "version", True)
    translations(s["title"], "title", 30)
    for key in ("teams", "score"):
        need(isinstance(s[key], list) and len(s[key]) == 2, key, "expected home and away")
    for team in s["teams"]:
        text(team, "teams", 10)
    need(s["teams"][0] != s["teams"][1], "teams", "duplicate team")
    for score in s["score"]:
        number(score, 0, 999, "score", True)
    record(s["language"], "language", ("ui", "page", "subtitles"))
    need(all(v in LANG for v in s["language"].values()), "language", "choose ja, zh or en")
    players = s["players"]
    need(isinstance(players, dict) and players, "players", "list the roster")
    for n, name in players.items():
        need(re.fullmatch(r"0|[1-9][0-9]?", n), n, "expected jersey number 0–99")
        translations(name, f"#{n}", 18)
    beats = s["beats"]
    need(isinstance(beats, list) and 1 <= len(beats) <= 100, "beats", "expected 1–100 plays")
    seen, previous, time = set(), None, math.inf
    required = ("id", "kind", "actor", "clock", "page", "panel", "line", "target", "radius", "windowMs")
    special = {"catch": ("from", "arrivalMs"), "pass": ("to", "chargeMs", "green"),
               "shoot": ("points", "chargeMs", "green")}
    for i, b in enumerate(beats):
        at = f"beats[{i}]"
        need(isinstance(b, dict) and b.get("kind") in tuple(special), at, "use catch, pass or shoot")
        kind = b["kind"]
        record(b, at, required + special[kind], ("art", "voice", "effect", "awayPoints", "restart"))
        identifier(b["id"], at)
        at += " " + b["id"]
        need(b["id"] not in seen, at, "duplicate play id")
        seen.add(b["id"])
        for field in ("actor", "from", "to"):
            if field in b:
                v = b[field]
                need(type(v) is int and str(v) in players, at, f"unknown {field} #{v}")
        actor = b["actor"]
        need(actor not in (b.get("to"), b.get("from")), at, "self pass")
        number(b.get("awayPoints", 0), 0, 3, at + ".awayPoints", True)
        need(type(b.get("restart", False)) is bool, at, "restart must be boolean")
        if previous:
            need(type(b["page"]) is int and b["page"] >= previous["page"], at, "page order")
            if previous["kind"] == "pass":
                need(not b.get("restart") and actor == previous["to"], at,
                     f"pass must reach #{previous['to']}")
                if kind == "catch":
                    need(b["from"] == previous["actor"], at, "wrong passer")
            elif not b.get("restart"):
                need(previous["kind"] == "catch" and actor == previous["actor"] and kind != "catch",
                     at, "possession changed without restart")
            need(not b.get("awayPoints") or b.get("restart"), at, "opponent score requires restart")
        previous = b
        m = re.fullmatch(r"(\d{1,2}):([0-5]\d)(?:\.(\d))?", str(b["clock"]))
        need(m, at, "use M:SS or M:SS.d")
        next_time = 600 * int(m[1]) + 10 * int(m[2]) + int(m[3] or 0)
        need(next_time <= time, at, "game clock moved backwards")
        time = next_time
        number(b["page"], 1, 9999, at + ".page", True)
        x, y, w, h = coords(b["panel"], 4, at + ".panel")
        need(w > 0 and h > 0 and x + w <= 1.000001 and y + h <= 1.000001, at, "panel outside spread")
        translations(b["line"], at + ".line")
        tx, ty = coords(b["target"], 2, at + ".target")
        r = b["radius"]
        number(r, .035, .16, at + ".radius")
        need(r <= tx <= 1 - r and .07 + r <= ty <= .90 - r, at, "target clipped by HUD")
        limit = b["windowMs"]
        number(limit, 1300, 30000, at + ".windowMs", True)
        if kind == "catch":
            number(b["arrivalMs"], 700, limit - 150, at + ".arrivalMs", True)
        else:
            if kind == "shoot":
                number(b["points"], 1, 3, at + ".points", True)
            charge = b["chargeMs"]
            number(charge, 500, limit - 300, at + ".chargeMs", True)
            lo, hi = coords(b["green"], 2, at + ".green")
            need(lo * charge >= 175 and (hi - lo) * charge >= 95, at, "unreachable green window")
        for cue in ("art", "voice", "effect"):
            if cue in b:
                identifier(b[cue], at + "." + cue)


def signature(data, mime):
    return {
        "image/png": data.startswith(b"\x89PNG\r\n\x1a\n"),
        "image/jpeg": data.startswith(b"\xff\xd8\xff"),
        "image/webp": data.startswith(b"RIFF") and data[8:12] == b"WEBP",
        "audio/wav": data.startswith(b"RIFF") and data[8:12] == b"WAVE",
        "audio/mpeg": data.startswith(b"ID3") or data[:2] in (b"\xff\xfb", b"\xff\xf3", b"\xff\xf2")
    }[mime]


def media_check(folder, story, assets, public):
    need(isinstance(assets, dict), "materials", "expected an object keyed by asset id")
    for key, a in assets.items():
        identifier(key, "materials")
        record(a, key, ("file", "scope", "credit", "license", "source"), ("ms",))
        for k in ("file", "license", "credit", "source"):
            text(a[k], key + "." + k, 300)
        need(a["scope"] in ("local", "publish"), key, "use local or publish")
    selected, size = {}, 0
    for b in story["beats"]:
        for cue in ("art", "voice", "effect"):
            if cue not in b:
                continue
            key = b[cue]
            need(key in assets, b["id"], "missing material " + key)
            a = assets[key]
            need(not public or a["scope"] == "publish", key, "private material in public build")
            rel = Path(a["file"])
            need(rel.parts and rel.parts[0] == "media" and ".." not in rel.parts
                 and "\\" not in a["file"], key, "use a path under media/")
            p = folder
            for part in rel.parts:
                p /= part
                need(not p.is_symlink(), key, "symlinks are not allowed")
            need(p.is_file(), key, "missing media file")
            mime = MEDIA.get(p.suffix.lower(), "")
            need(mime.startswith("image/" if cue == "art" else "audio/"), key, "wrong media type")
            if cue == "voice":
                number(a.get("ms"), 100, 30000, key + ".ms", True)
            if key in selected:
                continue
            size += p.stat().st_size
            need(size <= LIMIT, key, "starter media exceed 24 MiB")
            data = p.read_bytes()
            need(signature(data, mime), key, "file header does not match extension")
            selected[key] = dict(credit=a["credit"], license=a["license"], ms=a.get("ms", 0),
                                 src=f"data:{mime};base64," + base64.b64encode(data).decode("ascii"))
    return selected


def load(folder, public=False):
    story = read(folder / "story.json")
    story_check(story)
    media = media_check(folder, story, read(folder / "materials.json"), public)
    return story, media


def plan(story):
    home, away = story["score"]
    yield "ID\tPAGE\tCLOCK\tPLAY\tCONTROL (ms)\tIF MADE\tCAPTION"
    for b in story["beats"]:
        role = f"#{b['actor']}"
        if b["kind"] == "catch":
            move = f"#{b['from']} → {role}"
            gesture = f"hold by {b['arrivalMs']}"
        else:
            move = role + (" → #" + str(b["to"]) if b["kind"] == "pass" else " + " + str(b["points"]))
            gesture = "release " + "–".join(str(round(x * b["chargeMs"])) for x in b["green"])
        home += b.get("points", 0)
        away += b.get("awayPoints", 0)
        yield "\t".join([b["id"], str(b["page"]), b["clock"], move, gesture, f"{home}–{away}",
                         b["line"][story["language"]["subtitles"]]])


def render(project):
    """Embed only referenced, publishable media. Never put private file paths into the player."""
    story, media = load(project, public=True)
    data = json.dumps(dict(story=story, media=media), ensure_ascii=False, allow_nan=False,
                      separators=(",", ":"))
    data = data.replace("&", "\\u0026").replace("<", "\\u003c").replace(">", "\\u003e")
    root = ASSETS / "player"
    parts = {"STYLE": "style.css", "ART": "art.js", "PLAYER": "player.js"}
    html = (root / "index.html").read_text(encoding="utf-8")
    for token, file in parts.items():
        html = html.replace("/*" + token + "*/", (root / file).read_text(encoding="utf-8"))
    return html.replace("/*DATA*/", data)


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    subs = cli.add_subparsers(dest="cmd", required=True)
    for name in ("new", "check", "plan", "build"):
        sub = subs.add_parser(name)
        sub.add_argument("project", type=Path)
        if name == "check":
            sub.add_argument("--public", action="store_true")
        elif name == "build":
            sub.add_argument("-o", "--out", type=Path, required=True)
    args = cli.parse_args()
    if args.cmd == "new":
        shutil.copytree(ASSETS / "starter", args.project)
        (args.project / "media").mkdir()
        print(f"Created {args.project}")
        return
    if args.cmd == "build":
        need(args.out.suffix.lower() == ".html", "output", "use a new .html file")
        html = render(args.project)
        with args.out.open("x", encoding="utf-8", newline="\n") as out:
            out.write(html)
        print(f"Built {args.out}")
        return
    story, media = load(args.project, getattr(args, "public", False))
    if args.cmd == "plan":
        print("\n".join(plan(story)))
    else:
        print(f"OK  {len(story['beats'])} plays  {len(media)} referenced assets")


if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError, RecursionError) as error:
        sys.exit(f"Error — {error}")
