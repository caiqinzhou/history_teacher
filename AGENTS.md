# 小课堂 — 给 AI 助手的项目说明

面向中小学生的互动学习网站。纯静态，无构建步骤，部署在 GitHub Pages。根目录 `index.html` 是选科目的首页，每个科目是一个独立的子目录：
- `history/`：时光漫游 · 历史课堂
- `daofa/`：道法小课堂 · 道德与法治七年级上册（统编版 2024）

各科目共用同一套设计规范，localStorage 的键名要各自加前缀，避免互相覆盖（历史用旧键，道法用 `df7a`）。
**改 UI 之前先读 [DESIGN.md](DESIGN.md)**，其中有手机 / iPad 交互规范和上线前自查清单。

## 历史（`history/`）
| 文件 | 作用 |
|---|---|
| `index.html` | 外壳：顶栏、导航、年份条 `#hud`、时代条 `#minimap`、详情抽屉 `#sheet`、故事模式 `#story` |
| `style.css` | 全部样式；颜色 token 在 `:root`；末尾是触屏和小屏规则 |
| `app.js` | 全部逻辑：hash 路由 `#/home` `#/timeline` `#/topics` `#/topic/<id>` `#/rulers[/w]` `#/wiki/<events\|people\|graph>` `#/quiz` |
| `data.js` | 全部内容（`window.DATA`，JSON 格式），可以直接手改 |
| `images/` | 配图：`<id>.jpg` 来自维基百科；`<id>-ai.jpg` 是 AI 插画，页面上会标注；`index.js` 是自动生成的清单 |
| `tools/fetch_images.py` | 按 `w` 字段从中文维基百科下载缺失的图，并重新生成 `images/index.js` |

### 数据模型（history/data.js）
- `events`：`id, y`（年份，公元前为负）`, a`（1 表示“约”）`, r`（`cn` 中国 / `w` 世界）`, c`（类别：政治 经济 文化 科技 军事 思想 社会）`, dy`（朝代）`, e`（emoji）`, t, d, q`（想一想）`, l`（以史为鉴）`, p`（人物 id 列表）`, rel`（相关事件 id 列表）`, w`（维基词条名）`, story`（详细经过，段落数组）`, fun`（“你知道吗”趣闻数组）
- `people`：`id, n, life, r, role, bio`（一句话简介）`, quote, w, story`（传记，段落数组）`, keys`（人生大事 `[["年份","事情"],…]`）`, fun`；统治者另有 `reign:[起,止], dyn, gong`（功）`, guo`（过）
- `topics`（闯关专题）、`themes`（以史为鉴锦囊）：`ev` 是事件 id 列表
- `dynasties`：`n, s, e, cap, f, up, down, c`

每个事件和人物都应有 `story`：事件写“背景 → 经过 → 影响”约三段；人物写成可读的小传（四五段，有场景和细节），配 4–8 条 `keys`、1–2 条 `fun`。

`id` 必须唯一，`p`、`rel`、`ev` 里引用的 id 必须存在。人物至少要被一个事件的 `p` 引用。

## 道德与法治（`daofa/`）
| 文件 | 作用 |
|---|---|
| `index.html` | 外壳：顶栏、底部导航（课本 / 找答案 / 开卷秘籍 / 练习 / 速查表） |
| `style.css` | 全部样式 |
| `app.js` | 全部逻辑：`#/home` `#/k/<课-框>[/<知识点序号>]` `#/search[/<词>]` `#/exam` `#/practice[/quiz\|judge\|cards\|case\|wrong[/<单元>]]` `#/sheet`；开卷秘籍的文字在 `EX` 数组里 |
| `data.js` | 全部内容（`window.DF`） |

### 数据模型（daofa/data.js）
- `units`：`n, t, e, c`（主色）`, bg`（背景色）`, ls`（`[[课号, 课题], …]`）
- `K`（每一框）：`id`（“课-框”，如 `6-2`）`, t, e, hook`（一句话大白话）`, story`（情境小故事，段落数组）`, pts`（知识点 `[类型 是/为/怎, 问题, [答案要点…], '关键词 空格分隔']`）`, memo`（口诀）`, traps`（易错辨析 `[说法, true/false, 解析]`）`, quiz`（`[题干, [选项…], 正确下标, 解析]`，组合题用 `\n` 分行写 ①②③④）`, life`（联系生活）
- `cases`：每课一道材料分析题 `l`（课号）`, m`（材料）`, q`（设问）`, a`（得分点数组）`, tip`（答题思路）

内容要求：知识点尽量贴近课本原话（开卷考要“抄准教材话”）；故事用小林、阿哲、王老师等固定角色，真实人物事迹要核实；每框 3 条易错辨析、2 道小测。

## 约定
- 只用原生 HTML、CSS、JS，不引入框架和构建工具。唯一的外部依赖是 CDN 上的 d3（只有关系图谱用到）。
- 交互统一用事件委托和 `data-*` 属性：`data-id`（打开详情）、`data-set="a.b=v"`（改状态并重新渲染）、`data-act`（调用 `ACT` 里的动作）。
- 学习进度存在 `localStorage`，读写都包在 try/catch 里，没有存储时网站也要能正常使用。
- 内容事实要准确；有争议的写法用“约”“据记载”“传说”。新增插画放 `images/<id>-ai.jpg`，然后运行 `python3 history/tools/fetch_images.py`。

## 本地运行与验证
```bash
python3 -m http.server 8765
```
打开 http://localhost:8765 （选科目页），按 DESIGN.md 第 7 节在手机、iPad、桌面三种尺寸下自查。浏览器可能缓存旧的 js/css，可以在控制台执行 `fetch('app.js',{cache:'reload'})` 后再刷新。
