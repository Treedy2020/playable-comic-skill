# 可执行的分镜表

示例 [story.json](../assets/starter/story.json) 是一个原创回合。主队 62–63 落后，2 号给 6 号，6 号送给 12 号，12 号命中两分。保留这条能从头跑到尾的链条，逐格替换。

## 字段与单位

|字段|填写方式|
|---|---|
|`version`、`title`、`teams`、`score`|版本 1。标题含 ja、zh、en。球队和比分均按主队、客队排列|
|`players`|球衣号映射到三语姓名。JSON 键用字符串，动作中使用整数|
|`language`|界面 ui、页内字 page、底字幕 subtitles 可独立为 ja、zh 或 en。日文原页配英文底字幕填下方示例|
|`beats`|按发生顺序排列。每项有唯一 id 和 kind。page 可重复但不能倒退。clock 是比赛钟，格式为 M:SS.d 或 M:SS|
|`panel`|整幅展开图上的左、上、宽、高，左上为原点，各值在 0 与 1 之间，矩形不能超界|
|`line`|含三种语言的同一句话。页面已经有字时保留图片原字，另用译文作字幕|
|`target`、`radius`|游玩画布中心点的 x、y 比例和按画布高度计算的半径。避开上下提示区。与纸页矩形的坐标系不同|
|`windowMs`|玩家可操作的毫秒数，不含运镜、翻页和回放|
|`catch`|actor 接球，from 出球。arrivalMs 为接触时刻，动作截止前留至少 150 毫秒|
|`pass`|actor 出球，to 接应。下一次操作属于接应人。若下一镜是接球，from 也必须匹配|
|`shoot`|actor 投篮，points 为 1、2 或 3。只有成功的投篮计入个人得分|
|`chargeMs`、`green`|传球和投篮共用。从零到满的毫秒数与有效区间比例。第一次绿区起点至少 175 毫秒，宽度至少 95 毫秒|
|`restart`、`awayPoints`|上次投篮后开启新球权时显式设 restart 为 true。可在新球权开始前记录一次对方进球。重试不重复累加|

```json
{"ui": "en", "page": "ja", "subtitles": "en"}
```

`plan` 的输出是制表符分隔的镜头单。传投行标明从按下起算的第一段有效松手时间，接球行标明从操作开始起算的来球时刻。它可以直接重定向到 TSV 文件供校对。

## 替换素材

把有权使用的文件放进项目的 `media/`。在 [materials.json](../assets/starter/materials.json) 中以 ID 登记。每个动作可以添加 `"art": "page02"` 指向一张完整跨页，`"voice": "call02"` 指向一句音频，`"effect"` 指向成功反馈。未登记素材时先使用程序图形、屏幕文字和合成短音效。示例中的文件名只演示格式。

```json
{
  "page02": {
    "file": "media/opening.webp", "scope": "local",
    "credit": "Studio A", "license": "Internal proof", "source": "art log 02"
  },
  "call02": {
    "file": "media/opening.wav", "scope": "local", "ms": 1320,
    "credit": "Cast A", "license": "Internal proof", "source": "session 03"
  }
}
```

图片接受 PNG、JPEG、WebP，声音接受 WAV、MP3。音频使用独立声段，voice 另填实际毫秒数。原型引用的素材合计上限为 24 MiB。长章节建议在现有引擎按场景流式加载。

`check --public` 只允许引用标为 `publish` 的素材。它检查分镜、路径、扩展名与文件头，无法核实许可真实性、内容或解码质量。查清范围后逐项授权，未授权的内容保持 `local`，从公开故事中移除引用。未引用文件也不应随整个目录上传。

## 生成和改造离线样例

```sh
python3 scripts/comic.py build /tmp/my-comic -o /tmp/first-play.html
```

用浏览器打开生成的 HTML，无须本地服务器。开局自动阅读，接球时在圈内按住。传球与投篮时瞄准，按住蓄力，指针进入绿色区域后松开。键盘可用方向键移动标记、空格操作、Esc 暂停。手动翻阅时左方向键前进、右方向键后退。语言按钮改界面和底字幕，设置里能单独切换纸面与字幕语言。

打包器使用 [player](../assets/player) 下的 HTML、CSS、绘图和控制代码。需要改输入时改 `player.js`，改构图时改 `art.js`。每次构建输出到新文件。生成器只嵌入已引用的媒体和其署名、许可、时长，不嵌入文件路径或来源笔记。即便如此也要审核故事文字、署名和媒体自身的元数据。

这个轻量示例采用二维画布和参数化球路，每个操作对应一幅跨页。为多镜头正式项目扩展时，可将只读格与操作分开存储，用动作 ID 把两张表连接。参考制作复盘实现完整的三维机位、角色姿态和多轨混音。
