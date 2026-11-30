# 设计规范（DESIGN.md）

面向中小学生的学习网站（历史 `history/`、道德与法治 `daofa/` 共用这份规范）。主力设备是**手机和 iPad**，其次是电脑和教室投影。任何 UI 改动前先读这份文档，改完按文末清单自查。

## 1. 设计原则

1. **一屏一件事**：首屏就能看到内容，不要被筛选器、说明文字占满。次要控件折叠进「🎛️ 筛选」面板（`<details class="filters">`），折叠时在摘要里显示当前选择。
2. **只纵向滚动**：页面和组件都**不使用横向滚动条**。列表用会换行的 chips（`flex-wrap`）或自适应网格（`repeat(auto-fill,minmax(…))`）。时间类内容一律做成**纵向时间轴**（参考：朝代长河 `.dline`、时间轴 `.tl`）。
   - 理由：横向滚动在触屏上难发现、易与翻页手势冲突；NN/g 的研究显示用户很少横向滚动。
   - 唯一例外：全屏「故事模式」用左右滑动翻页，并配有明确的「上一个 / 下一个」按钮。
3. **任何元素不能遮挡文字**：角标、徽章、浮层只能叠在图片上，不能压住标题或正文。徽章放在 `.pic` 容器内部（例：`.card .emo` 在图片左下角）。固定浮层（`#hud` 年份条、`#minimap` 时代条、底部导航）要给内容留出空间（`.tl` 右侧留白、`body` 底部留白、`tl-head` 顶部留白）。
4. **每个操作都有反馈**：点击要有按压效果（`:active` 缩放），切换要有过渡，答对要有彩纸庆祝、答错要有轻微抖动。状态变化（已读 ✓、等级提升）要看得见。
5. **讲故事，不堆资料**：每个事件都包含「是什么 → 🤔 想一想 → 💡 以史为鉴 → 🔗 前因后果 → 🌏 同一时期」。评价人物用「👍 功 / 👎 过」两面看。

## 2. 设备与断点

| 名称 | 宽度 | 布局要点 |
|---|---|---|
| 手机 | < 640px | 底部悬浮导航（拇指区）；网格两列；搜索建议改为全宽固定浮层；筛选默认折叠 |
| 平板（iPad 竖屏 / 横屏） | 640–999px | 仍用底部导航；时间轴卡片为横向图文；详情为居中弹窗（≥760px） |
| 电脑 / 投影 | ≥ 1000px | 导航进入顶栏；筛选默认展开；时代条显示文字标签 |

- 视口 meta 已含 `viewport-fit=cover`，底部导航和故事模式使用 `env(safe-area-inset-bottom)` 适配刘海屏和 Home 条。
- 用 `@media (hover:none)` 去掉触屏上会“粘住”的悬停位移，改用 `:active` 按压反馈；用 `@media (pointer:coarse)` 放大触控目标。

## 3. 触控与交互

- **触控目标 ≥ 44×44px**（Apple HIG 44pt；Material 48dp；WCAG 2.2 SC 2.5.8 最低 24px）。chips、分段按钮、图标按钮在 `pointer:coarse` 下最小高度 44px，相邻目标间距 ≥ 6px。
- **主要操作放在拇指能够到的地方**：导航在底部，详情页的「上一个 / 下一个」在底部。
- **手势一定要有按钮作为替代**：滑动翻页、拖动时代条、缩放图谱，都要另有可点击的方式完成同一件事。
- **详情用底部抽屉（bottom sheet）**：手机上从底部滑出，平板和电脑上是居中弹窗；点遮罩、✕ 或 Esc 关闭；支持左右滑动和方向键切换。
- **关系图谱**：触屏上 d3.zoom 会吞掉点击事件，所以点选在 drag 的 `end` 里判断（移动距离小即视为点击）；初始缩放不低于 0.6，保证节点能点到；节点加透明的大热区。
- 搜索：输入即出结果（含朝代），支持 ↑↓ 键和回车；手机上结果浮层全宽显示。

## 4. 视觉

- **道法**：主色绿 `#16a34a` + 蓝 `#2b7fd8`；四个单元各有主色（`units[].c`）；知识点类型色固定：是什么蓝、为什么橙、怎么做绿（`.t-is .t-why .t-how`）。
- **颜色 token**（`style.css :root`，历史）：`--cn` 中国红 `#e0393e`，`--w` 世界蓝 `#2b7fd8`，`--gold` 强调金，`--ok` 正确绿，`--bad` 错误红，`--purple` 人物紫。中国 / 世界的配色在所有页面保持一致。
- **类别色**（`CAT` in app.js）：政治、经济、文化、科技、军事、思想、社会各有一个颜色，用于 chips、卡片顶边和标签。
- **时代色**（`PER` in app.js）：每个时代有主色和背景色；滚动时间轴时 `body` 背景平滑过渡到当前时代色。
- **字体**：标题用 `ZCOOL KuaiLe`（Google Fonts，活泼），正文用系统中文字体；正文 ≥ 16px，详情正文 17px、行高 1.8。
- 卡片圆角 16–26px，统一使用 `--shadow` / `--shadow2` 两级阴影。

## 5. 动效

- 进入视口：`.reveal` 配合 IntersectionObserver 淡入上移（时间轴左右两侧从两边滑入）。
- 页面切换：`.enter`；抽屉：从底部滑上；故事图片：缓慢推近（Ken Burns）。
- 庆祝：`confetti()` 只用于答对、升级、通关这类时刻，不要滥用。
- 必须尊重 `prefers-reduced-motion`：样式表末尾统一关闭动画，`confetti()` 内部也做了判断。

## 6. 内容与语气

- 面向 8–15 岁：短句、口语化、具体的画面感；少用术语，必须用时加一句解释。
- 每个专题、锦囊都以问题收尾（🤔 联系生活），引导孩子联系自己的生活。
- 有争议的人物和事件给出两面；AI 生成的插画必须标注“AI 生成的示意插画，并非历史原貌”。

## 7. 上线前自查清单

在浏览器预览里依次切换 **375×812（手机）**、**768×1024（iPad）**、**桌面** 三种尺寸，逐页检查：

- [ ] 没有横向滚动条，也没有元素超出屏幕（可在控制台运行下面的脚本）
- [ ] 没有任何角标、浮层压住文字；固定元素没有挡住内容
- [ ] 所有可点元素在手机上 ≥ 44px，点击有反馈
- [ ] 首屏能看到真实内容，筛选默认折叠（手机）
- [ ] 控制台无报错；关系图谱在手机上能点中节点

```js
// 在控制台运行：列出超出屏幕的元素和横向滚动容器
// 注意：header 不能用 backdrop-filter / transform / filter，否则里面 position:fixed 的底部导航会被“关”在顶栏里
const W = document.documentElement.clientWidth;
[...document.querySelectorAll('#view *')].filter(e => { const b = e.getBoundingClientRect(); return b.width && (b.right > W + 1 || b.left < -1) && !e.closest('#graphBox, .reveal:not(.in)') });
[...document.querySelectorAll('*')].filter(e => e.scrollWidth > e.clientWidth + 2 && /auto|scroll/.test(getComputedStyle(e).overflowX));
```

参考：Apple Human Interface Guidelines（Layout、Touch targets）；Material Design 3（Touch targets、Bottom sheets、Navigation bar）；WCAG 2.2（SC 2.5.8 Target Size、2.3.3 Animation from Interactions）；Nielsen Norman Group 关于横向滚动和移动端筛选的研究；Steven Hoober 关于拇指操作区的研究。
