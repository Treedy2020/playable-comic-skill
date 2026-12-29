# Playable Comic

[中文](README.md) · [22-second preview](docs/walkthrough.webp) · [Download ZIP](https://github.com/Treedy2020/playable-comic-skill/archive/refs/heads/main.zip) · [Agent instructions](skills/playable-comic/SKILL.md)

A basketball arrives from the far side of a comic panel. Move to the catch point, hold until it reaches your hands, then send it to the open player. After the shot, the camera returns to the page.

![A pass to number 12 in the original Six Seconds example](docs/pass.jpg)

**Try it offline.** Extract the ZIP, open [demo.html](demo.html) in a browser and choose **EN**. The pages keep their Japanese lettering. Open Settings to set page text and subtitles separately. Use a mouse, touch, or the arrow keys and Space. Press Escape to pause. Reading and watching do not earn points.

## Install the skill

Copy the complete [skills/playable-comic](skills/playable-comic) directory into your agent’s skills directory. For Codex, run these commands in a terminal. Skip the first two lines if you already have the repository open. The last command skips an existing installation.

```sh
git clone --depth 1 https://github.com/Treedy2020/playable-comic-skill.git
cd playable-comic-skill
dest="${CODEX_HOME:-$HOME/.codex}/skills"
mkdir -p "$dest"
test ! -e "$dest/playable-comic" && cp -R skills/playable-comic "$dest/"
```

Start a new session and try this prompt.

> Use $playable-comic to turn this game recap into a readable comic. Identify missing assets, then build one playable catch, pass and jump shot. Keep Japanese lettering with English captions. Test a miss, a retry and a successful finish. Report what is safe to ship.

The in-depth production notes are in Chinese. You can request output in your own language.

## Make another play

Python 3.10+ and its standard library are enough.

```sh
python3 skills/playable-comic/scripts/comic.py new six-seconds
python3 skills/playable-comic/scripts/comic.py check six-seconds --public
python3 skills/playable-comic/scripts/comic.py plan six-seconds
python3 skills/playable-comic/scripts/comic.py build six-seconds -o my-game.html
```

Edit [story.json](skills/playable-comic/assets/starter/story.json) in your new project. A play has an ID, game clock, current actor, normalized spread rectangle, target and action window. Passes must reach the right player. A shot earns its value once, even after retries. For the sample, #2 passes to #6, #6 finds #12 and a two-point shot changes a 62–63 deficit into a 64–63 win.

The [production checklist](skills/playable-comic/assets/starter/production.csv) covers panels, poses, props, voices, effects and QA. The starter draws everything in a 2D canvas with synthesized effects. For your own media, put reviewed files under `media/` in the new project, register them in `materials.json`, and reference their IDs with `art`, `voice` or `effect`. The portable builder embeds only referenced entries marked `publish`. Keep other media private. Check rights and embedded metadata separately.

## How the full game worked

Our full chapter used 28 spreads, nine inputs and eight possible points. The camera matched each panel to a live court with an independent ball, floor contacts and wrist anchors. During the diving save, the body stopped on contact while the camera kept moving. The impact came after the pass. In the final recording, the game clock, the player's action budget and the capture clock ran independently.

- [Nine-play case study](skills/playable-comic/references/case-study.md)
- [Asset preparation](skills/playable-comic/references/materials.md)
- [Direction and input timing](skills/playable-comic/references/direction.md)
- [File format](skills/playable-comic/references/format.md)
- [Audio, subtitles and verified 60 fps capture](skills/playable-comic/references/recording.md)

## Verification

Run `python3 -m unittest discover -s tests -v` from the root. With Node.js, Playwright and Chromium installed, run `node tests/browser.cjs`. It drives the UI with a test clock and checks desktop controls, simulated touch, pause, retries, scoring and spectator mode. Run `node tests/realtime.cjs` to play with real mouse events on the browser clock.

[MIT](LICENSE) covers the original tools, docs and sample in this repository. Imported content retains its own terms.
