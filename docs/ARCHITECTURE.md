# 架构说明：文件对应功能

## 运行形态

纯静态站点：手机浏览器直接打开 `index.html` 即可用（**不使用 ES 模块**，保证 `file://` 离线可用）。前端通过全局命名空间 `Shilun*` 分层协作，脚本按顺序加载（顺序即依赖关系）。

## 前端（js/）

| 文件 | 功能 | 依赖 |
|---|---|---|
| `config.js` | 全局配置：领域分类 CATS、收藏存储键 | 无 |
| `themes.js` | **主题词表**：12 个主题标签（科技自立/生态长跑/传统文化/诚信守诺/匠心精神/青年返乡/数字科技/开放共赢/法治公平/教育/体育精神/创新实干）+ 各自的触发词；前端渲染主题筛选行，Node 打标脚本共用 | 无 |
| `data.js` | **素材数据（唯一数据源）**：日期 → 素材列表，每条含关键词/时事概括/话题延伸/来源链接；由数据管线脚本生成/合并 | 无 |
| `libs.js` | 名言金句库（607 条）+ 热点事例库（1093 条），`import-gh.mjs` 生成，来源 composition-assistant（MIT） | 无 |
| `core.js` | 核心模块（`ShilunCore`）：全局状态、收藏持久化、复制到剪贴板、素材卡文本生成、多条件筛选（搜索/分类/主题/日期/收藏） | config |
| `views.js` | 新闻视图渲染（`ShilunViews`）：统计条、分类筛选、**主题筛选**、日期页签、高频主题云、素材卡列表 | core, themes |
| `libview.js` | 名言事例库视图（`ShilunLibView`）：关键词搜索、随机展示、点击复制 | core |
| `main.js` | 入口：装配数据（DATA/QUOTE_LIB/EXAMPLE_LIB）、绑定全局事件、新闻↔名言库视图切换 | 以上全部 |

## 数据管线（scripts/data/）

| 文件 | 功能 | 触发时机 |
|---|---|---|
| `lib.mjs` | 共享工具：读写 data.js、按天/按条合并、**加载主题词表与自动打标** | 被其他脚本 import |
| `import-gh.mjs` | GitHub 开源素材导入：同步 goodnews-database（新闻）+ composition-assistant（名言/事例）→ 生成 libs.js 并入库，**自动打主题标签**、随附 MIT 许可 | 更新时第 1 步 / `npm run import-gh` |
| `tag-themes.mjs` | 给 data.js 全部素材**重算主题关键词**（幂等，词表调整后可自愈） | 入库后 / `npm run tag-themes` |
| `add-day.mjs` | 把一天素材（day.json）合并进 data.js | 手动 / 更新时第 4 步 |
| `update.mjs` | RSS 采集 + 可选 DeepSeek AI 润色（兜底路径） | `npm run update` |

## 开发工具（scripts/dev/）

| 文件 | 功能 |
|---|---|
| `serve.mjs` | 本地静态服务器（默认 4173 端口） |
| `test-ui.mjs` | jsdom 交互回归测试（24 项：渲染/搜索/筛选/主题/收藏/复制/名言库） |

## 数据流

```
GitHub 仓库(.cache/gh-src/) ──import-gh.mjs──┐
手动 day.json ──────────────add-day.mjs──────┼──► js/data.js ──► 浏览器渲染
RSS ────────────────────────update.mjs───────┤        ▲
                                              │        │ tag-themes.mjs（自动主题打标）
js/themes.js（主题词表）─────────────────────┘        │
composition-assistant ──────import-gh.mjs──► js/libs.js ─► 名言库视图
```

## 关键约定

- `js/data.js`、`js/libs.js`、`js/themes.js` 均带 `module.exports` 兼容行，浏览器与 Node 共用。
- 素材关键词 = 人工关键词 + 自动主题标签（主题标签永远追加在末尾，重算时先剥离旧标签）。
- 定时子代理每月 1 日、16 日 07:00：同步仓库 → 选题写 day.json → add-day 入库 → tag-themes 打标 → 同步手机副本。
