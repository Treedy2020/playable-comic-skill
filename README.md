# Playable Comic · 可玩的漫画

[English](README.en.md) · [下载 ZIP](https://github.com/Treedy2020/playable-comic-skill/archive/refs/heads/main.zip) · [安装 Skill](#装成-skill)

**把一格漫画里的决定，交到读者手上。** 翻过几页，球从画面深处飞来。你把手移到落点，接住，再传给空位队友。球穿网后，镜头回到下一格。

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/cover.jpg">
  <img src="docs/walkthrough.webp" width="720" alt="《最后六秒》实玩预览。接球后传给 12 号，最后一投反超比分。">
</picture>

这个 Agent Skill 整理了一款篮球互动漫画从分镜、素材到录屏的做法。案例把最后一分钟编排成 **28 个跨页、9 次操作、8 分个人得分**。示例《最后六秒》采用虚构队伍。全程可用本地工具，不依赖原项目、漫画原卷或音频包。

[制作复盘](skills/playable-comic/references/case-study.md) · [素材清单](skills/playable-comic/references/materials.md) · [镜头和操作](skills/playable-comic/references/direction.md) · [字幕和录屏](skills/playable-comic/references/recording.md) · [Skill 入口](skills/playable-comic/SKILL.md)

## 先跑一个回合

**想直接试玩**，下载 ZIP，解压后用浏览器打开根目录的 [demo.html](demo.html)。不需要安装依赖或启动服务器。右上角切换中文、日文、英文，设置里能单独指定纸面文字与底字幕。默认日文。鼠标或触屏均可玩，键盘用方向键移动、空格按住和松开。

**想换成自己的故事**，在仓库根目录运行以下命令。需要 Python 3.10 或更新版本。

```sh
python3 skills/playable-comic/scripts/comic.py new six-seconds
python3 skills/playable-comic/scripts/comic.py check six-seconds --public
python3 skills/playable-comic/scripts/comic.py plan six-seconds
python3 skills/playable-comic/scripts/comic.py build six-seconds -o my-game.html
```

|比赛钟|画面里的决定|玩家动作|成功后比分|
|---|---|---|---|
|0:06.0|2 号将球送向 6 号|移动至呼吸圈，按住迎球|62–63|
|0:03.8|6 号看见弱侧的 12 号|对准队友，蓄力到绿区后松开|62–63|
|0:01.2|12 号获得投篮空间|瞄准篮圈，掌握出手时机|64–63|

![瞄准 12 号队友，指针进入绿区后松开传球](docs/pass.jpg)

打开生成的 `story.json` 改剧情，按 `production.csv` 备料，按 `materials.json` 登记素材。见 [分镜字段与计时](skills/playable-comic/references/format.md)。检查器能发现传错人、重复操作 ID、画框越界、操作窗口不可达和误用本地素材等问题。

## 装成 Skill

将整个 [skills/playable-comic](skills/playable-comic) 目录复制到支持 `SKILL.md` 的智能体技能目录。以 Codex 为例，在本地终端运行以下命令。已有仓库时从仓库根目录执行第三行开始的命令。已有同名技能时先核对版本。

```sh
git clone --depth 1 https://github.com/Treedy2020/playable-comic-skill.git
cd playable-comic-skill
dest="${CODEX_HOME:-$HOME/.codex}/skills"
mkdir -p "$dest"
test ! -e "$dest/playable-comic" && cp -R skills/playable-comic "$dest/"
```

新会话里可以直接说

> 用 $playable-comic 把这段战报做成能翻页的漫画。给出素材缺口和逐镜表，先做接球、传球、中投三个可玩的镜头。日文页、英文底字幕。观战不计分，错过可以重试。

## 开发与发布

- 用 `python3 -m unittest discover -s tests -v` 运行检查器测试。
- 装有 Node.js、Playwright 和 Chromium 时，用 `node tests/browser.cjs` 跑键鼠与触屏模拟测试，再用 `node tests/realtime.cjs` 按浏览器真实时钟通关。测试从封面进入，实际按下与松开，检查传错人、超时、重试和观战结算。
- 浏览器样例是轻量二维原型。制作复盘另讲完整章节所用的三维球场、角色贴图、飞身救球和多轨配音。改动模板后，在新文件上执行 build、检查试玩结果，再更新根目录的 demo.html。
- [制作表 CSV](skills/playable-comic/assets/starter/production.csv) 可以直接交给画师、剪辑和音频伙伴。授权记录与私有原件请留在自己的项目里。
- [MIT](LICENSE) 适用于这里的原创工具、示例与文档。自行导入的漫画、角色、录音和音乐按各自授权处理。

## English

Playable Comic is a reusable agent skill for turning a storyboard into an interactive sports comic. It covers right-bound reading, camera handoffs, catch and release timing, score integrity, Japanese lettering with independent English captions, asset preparation and verified 60 fps capture. The three-play example uses fictional teams. Copy `skills/playable-comic` into your agent’s skills directory and invoke `$playable-comic`. The Python tools run offline with the standard library.
