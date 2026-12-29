import io
import json
from pathlib import Path
import re
import subprocess
import sys
import tempfile
import unittest
import wave

ROOT = Path(__file__).resolve().parents[1]
SKILL = ROOT / "skills" / "playable-comic"
sys.path.insert(0, str(SKILL / "scripts"))
import comic


class Project(unittest.TestCase):
    def setUp(self):
        scratch = tempfile.TemporaryDirectory()
        self.addCleanup(scratch.cleanup)
        self.folder = Path(scratch.name) / "test"
        self.run_cli("new")
        self.story, _ = comic.load(self.folder)
        self.beats = self.story["beats"]

    def run_cli(self, cmd, *extra, success=True):
        p = subprocess.run([sys.executable, comic.__file__, cmd, self.folder, *extra],
                           capture_output=True, text=True)
        self.assertEqual(p.returncode == 0, success, p.stderr)
        self.assertNotIn("Traceback", p.stderr)
        return p.stdout if success else p.stderr

    def write(self, story, materials=None):
        (self.folder / "story.json").write_text(json.dumps(story))
        if materials is not None:
            (self.folder / "materials.json").write_text(json.dumps(materials))

    def audio(self):
        buf = io.BytesIO()
        with wave.open(buf, "wb") as out:
            out.setparams((1, 2, 8000, 0, "NONE", "NONE"))
            out.writeframes(bytes(3200))
        (self.folder / "media" / "test.wav").write_bytes(buf.getvalue())
        self.beats[0]["voice"] = "cue"
        return {"cue": dict(file="media/test.wav", credit="Studio", source="private-note-123",
                            ms=200, license="Self", scope="local")}

    def test_starter(self):
        self.assertIn("3 plays", self.run_cli("check", "--public"))
        lines = self.run_cli("plan").splitlines()
        self.assertEqual(len(lines), 4)
        self.assertIn("#6 → #12", lines[2])
        self.assertIn("64–63", lines[3])

    def test_no_overwrite(self):
        self.run_cli("new", success=False)
        self.assertEqual(comic.load(self.folder)[0], self.story)

    def test_caption_language_and_score(self):
        self.story["language"]["subtitles"] = "en"
        self.beats += [dict(self.beats[-1], id="extra", points=1, awayPoints=2, restart=True)]
        self.write(self.story)
        self.assertIn("65–65\tJust enough.", self.run_cli("plan"))

    def test_receiver_and_passer(self):
        self.beats[2]["actor"] = 2
        with self.assertRaisesRegex(comic.Invalid, "must reach"):
            comic.story_check(self.story)
        self.beats[2] = dict(self.beats[0], actor=12, id="next", page=8, clock="0:02.2")
        with self.assertRaisesRegex(comic.Invalid, "wrong passer"):
            comic.story_check(self.story)

    def test_invalid_play(self):
        for i, field, value in ((0, "from", 6), (0, "arrivalMs", 3500),
                                (1, "panel", [.6, .2, .5, .3]), (1, "id", "outlet"),
                                (1, "clock", "0:07"), (1, "to", 89), (1, "target", [0, .4]),
                                (2, "points", True), (2, "green", [.9, .91]),
                                (2, "green", [.004, .22]), (2, "radius", float("nan")),
                                (2, "windowMs", 1500), (2, "awayPoints", 2)):
            with self.subTest(field=field), self.assertRaises(comic.Invalid):
                copy = json.loads(json.dumps(self.story))
                copy["beats"][i][field] = value
                comic.story_check(copy)

    def test_duplicate_key(self):
        (self.folder / "story.json").write_text('{"a":1,"a":2}')
        self.assertIn("duplicate JSON key", self.run_cli("check", success=False))

    def test_asset_scope(self):
        assets = self.audio()
        self.write(self.story, assets)
        self.run_cli("check")
        self.assertIn("private material", self.run_cli("check", "--public", success=False))
        assets["cue"]["scope"] = "publish"
        self.write(self.story, assets)
        _, selected = comic.load(self.folder, public=True)
        self.assertTrue(selected["cue"]["src"].startswith("data:audio/wav;base64,"))
        self.assertNotIn("private-note-123", str(selected))

    def test_escaping_project(self):
        a = self.audio()
        m = self.folder / "media"
        (m / "link.wav").symlink_to(m / "test.wav")
        for bad in ("media/link.wav", "media/../story.json", "/tmp/test.wav", "media/missing.wav"):
            with self.subTest(path=bad):
                a["cue"]["file"] = bad
                self.write(self.story, a)
                self.run_cli("check", success=False)

    def test_bad_media(self):
        a = self.audio()
        self.write(self.story, a)
        (self.folder / "media" / "test.wav").write_bytes(b"not audio")
        self.assertIn("header", self.run_cli("check", success=False))

    def test_unreferenced_assets_are_excluded(self):
        a = self.audio()
        del self.beats[0]["voice"]
        self.write(self.story, a)
        self.assertEqual(comic.load(self.folder, public=True)[1], {})

    def test_build_is_reproducible(self):
        target = self.folder / "game.html"
        self.run_cli("build", "-o", str(target))
        self.assertEqual(target.read_text(encoding="utf-8"), comic.render(self.folder))
        self.assertNotIn("/*DATA*/", target.read_text(encoding="utf-8"))
        self.run_cli("build", "-o", str(target), success=False)

    def test_no_local_material_in_build(self):
        a = self.audio()
        self.write(self.story, a)
        target = self.folder / "denied.html"
        self.run_cli("build", "-o", str(target), success=False)
        self.assertFalse(target.exists())
        a["cue"]["scope"] = "publish"
        self.write(self.story, a)
        html = comic.render(self.folder)
        self.assertNotIn("private-note-123", html)
        self.assertNotIn("media/test.wav", html)
        self.assertIn("data:audio/wav;base64,", html)

    def test_untrusted_text_stays_in_json(self):
        phrase = "</script><script>window.test=1</script>"
        self.beats[0]["line"]["en"] = phrase
        self.write(self.story)
        html = comic.render(self.folder)
        self.assertNotIn(phrase, html)
        payload = html.split('type="application/json">', 1)[1].split("</script>", 1)[0]
        self.assertEqual(json.loads(payload)["story"]["beats"][0]["line"]["en"], phrase)

    def test_committed_example(self):
        self.assertEqual((ROOT / "demo.html").read_text(encoding="utf-8"),
                         comic.render(SKILL / "assets" / "starter"))

    def test_doc_links(self):
        for page in [ROOT / "README.md", *SKILL.rglob("*.md")]:
            for link in re.findall(r"\[[^]]+\]\(([^)]+)\)", page.read_text(encoding="utf-8")):
                if not link.startswith(("https://", "#")):
                    self.assertTrue((page.parent / link.split("#")[0]).exists(), link)


if __name__ == "__main__":
    unittest.main()
