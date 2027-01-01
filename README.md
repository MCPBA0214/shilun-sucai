# 时论 · 高中生议论文时事素材库

每月 1 日、16 日各更新一次（约半个月一次）的新闻时事网站，帮高中生积累议论文素材。每条素材包含：**关键词、时事概括、话题延伸（观点角度 / 可用论据 / 名言金句 / 思考题 / 适用话题）与原文链接**。另内置「名言库」：607 条名言金句 + 1093 条热点事例，可即时搜索、点击复制。

## 打开方式（二选一）

**方式 A：手机浏览器直接打开（离线可用，推荐）**
把 `index.html`、`css/`、`js/` 拷到手机（如 `/sdcard/Download/DSH-Go/时论素材库/`），用浏览器打开 `index.html`。

**方式 B：本地服务器访问**
```bash
npm run serve
# 手机浏览器访问 http://127.0.0.1:4173/
```

## 功能

- 🔍 关键词 / 事件全文搜索，按领域筛选（科技·社会·文化·教育·生态·经济·科学·国际）
- 🏷 **主题筛选**：素材按主题词表自动打标（科技自立 / 生态长跑 / 传统文化 / 诚信守诺 / 匠心精神 / 青年返乡 / 数字科技 / 开放共赢 / 法治公平 / 教育 / 体育精神 / 创新实干），点主题即可聚合查找
- 📅 按日期浏览往期素材，🔥 高频主题统计
- ⭐ 收藏素材（存本机），📋 一键复制“素材卡”，↗ 每条附原文链接
- 📚 名言事例库：输入“坚持/诚信/科技”等关键词即时检索并复制

## 更新频率

**① 定时子代理（已配置）**：每月 1 日、16 日 07:00 一个专用会话自动执行——同步 GitHub 素材仓库 → 选当天 4-6 条要闻 → 按格式编写素材 → 入库 → 自动打主题标签 → 同步手机副本。当天无可靠新闻则跳过，绝不编造。

**② GitHub 素材导入（手动/兜底）**：
```bash
npm run import-gh          # 同步 goodnews 仓库 + 名言事例库 + 自动主题打标
npm run tag-themes         # 给全部素材重算主题关键词（词表调整后自愈）
```

**③ RSS 采集（可选）**：
```bash
npm run update                                   # 仅骨架（自动打标）
DEEPSEEK_API_KEY=sk-xxx npm run update           # AI 补全关键词/概括/延伸
```

**④ 手动入库**：按模板写好 `day.json`，执行 `npm run add-day -- --file /path/to/day.json`。

## 素材格式模板（day.json）

```json
{
  "date": "2026-11-30",
  "title": "时事素材 · 11月30日",
  "items": [
    {
      "id": "20261130-01",
      "category": "科技",
      "title": "事件标题",
      "source": "央视新闻",
      "url": "https://原文链接",
      "keywords": ["关键词1", "关键词2", "关键词3"],
      "summary": "80-120字时事概括，含关键数据。",
      "extension": {
        "angles": ["观点角度一：……", "观点角度二：……"],
        "arguments": ["论“XX”：论据+事件，40字内。", "论“XX”：……"],
        "quotes": ["“名言。”——出处"],
        "questions": ["思考题……"],
        "essayTopics": ["适用作文话题1", "话题2"]
      }
    }
  ]
}
```

每期精选 4-6 条适合议论文的事件，宁缺毋滥。主题关键词无需手写，入库后 `tag-themes` 自动补。

## 数据来源（均附署名与链接）

- 手选精编：央视新闻、新华社等公开报道（站内注明媒体与原文链接）
- 开源库 [peace-lab-global/goodnews-database](https://github.com/peace-lab-global/goodnews-database)：每日好新闻，导入的每条注明该库与原文链接（该仓库暂无许可证文件，本站仅作署名引用，不改变、不商用）
- 开源库 [hjwzh/composition-assistant](https://github.com/hjwzh/composition-assistant)（MIT）：名言金句与热点事例 → `js/libs.js`

## 许可与署名

- 名言/事例库版权归 composition-assistant 作者（WZH），MIT 许可正文见 [licenses/COMPOSITION-ASSISTANT-MIT.txt](licenses/COMPOSITION-ASSISTANT-MIT.txt)，`scripts/data/import-gh.mjs` 每次运行会自动同步该文件。
- 站内每张素材卡均有「来源 + 查看原文 ↗」；页面底部与数据文件头部保留署名。

## 目录结构

```
shilun-sucai/
├── index.html            # 网站页面
├── css/style.css         # 样式
├── js/
│   ├── config.js         # 全局配置（领域分类）
│   ├── themes.js         # 主题词表（12 主题 + 触发词，自动打标共用）
│   ├── data.js           # ★ 素材数据（唯一数据源）
│   ├── libs.js           # 名言/事例库（import-gh 生成）
│   ├── core.js           # 状态/收藏/复制/筛选
│   ├── views.js          # 新闻视图渲染（含主题筛选）
│   ├── libview.js        # 名言事例库视图
│   └── main.js           # 入口与事件绑定
├── scripts/
│   ├── data/             # 数据管线：import-gh / tag-themes / add-day / update / lib
│   └── dev/              # 开发工具：serve（本地服务器）/ test-ui（交互测试）
├── docs/ARCHITECTURE.md  # 架构与文件功能说明
└── licenses/             # 第三方许可（composition-assistant MIT）
```

完整架构与文件对应功能见 [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)。
