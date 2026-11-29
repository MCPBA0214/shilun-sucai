#!/usr/bin/env node
/* 从 GitHub 开源项目导入素材：
   1. peace-lab-global/goodnews-database —— 每日好新闻（Markdown，含日期/来源/标签/概括/原文链接）
      → 转成素材卡合并进 js/data.js（每条注明开源来源与原文链接）
   2. hjwzh/composition-assistant（MIT）—— 名言库 quotes.json + 热点事例 examples.json
      → 生成 js/libs.js（window.QUOTE_LIB / window.EXAMPLE_LIB），供网站「名言事例库」搜索
   用法：node scripts/import-gh.mjs [goodnews最近N条]
   仓库缓存于 .cache/gh-src/，之后每次运行自动 git pull 增量更新。
*/
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { readData, writeData, mergeItems, loadThemeDict, tagItem } from "./lib.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const CACHE = path.join(ROOT, ".cache", "gh-src");
const N = Number(process.argv[2] || 15);

const REPOS = [
  ["goodnews-database", "https://github.com/peace-lab-global/goodnews-database.git"],
  ["composition-assistant", "https://github.com/hjwzh/composition-assistant.git"]
];

const FOLDER_CAT = { "科技": "科技", "医疗": "社会", "教育": "教育", "环境": "生态", "民生": "社会", "国家": "社会", "国际": "国际", "探索": "科学", "文化": "文化", "体育": "社会" };

function syncRepos() {
  fs.mkdirSync(CACHE, { recursive: true });
  for (const [name, url] of REPOS) {
    const dir = path.join(CACHE, name);
    try {
      if (fs.existsSync(path.join(dir, ".git"))) {
        execFileSync("git", ["-C", dir, "pull", "--ff-only", "--depth", "1"], { stdio: "pipe" });
      } else {
        execFileSync("git", ["clone", "--depth", "1", url, dir], { stdio: "pipe" });
      }
      console.log(`  ✓ ${name} 已就绪`);
    } catch (e) {
      console.warn(`  ⚠ ${name} 更新失败（使用本地缓存）：${String(e.stderr || e).slice(0, 80)}`);
    }
  }
}

function mdText(s) {
  return (s || "").replace(/!\[[^\]]*\]\([^)]*\)/g, "").replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/[#>*`\-]/g, "").replace(/\s+/g, " ").trim();
}
function cut(s, n) {
  s = mdText(s);
  return s.length > n ? s.slice(0, n) + "…" : s;
}

/* ---------- goodnews-database → 素材卡 ---------- */
function importGoodnews() {
  const dir = path.join(CACHE, "goodnews-database");
  const files = [];
  for (const folder of Object.keys(FOLDER_CAT)) {
    const d = path.join(dir, folder);
    if (!fs.existsSync(d)) continue;
    for (const f of fs.readdirSync(d)) {
      if (f.endsWith(".md") && /^\d{4}-\d{2}-\d{2}-/.test(f)) files.push({ folder, file: f });
    }
  }
  files.sort((a, b) => (a.file < b.file ? 1 : -1));
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  const items = [];
  for (const { folder, file } of files) {
    const date = file.slice(0, 10);
    if (date > today) continue; // 过滤未来日期文件
    if (items.length >= N) break;
    const raw = fs.readFileSync(path.join(dir, folder, file), "utf8");
    const title = mdText((raw.match(/^#\s+(.+)$/m) || [])[1] || file);
    const tags = [...raw.matchAll(/#([\u4e00-\u9fa5A-Za-z0-9]+)/g)].map((m) => m[1])
      .filter((t) => t !== "tag" && t.length < 8);
    const link = raw.match(/\[([^\]]+)\]\((https?:\/\/[^)]+)\)/);
    const summary = cut(
      [raw.match(/## 一句话\n([\s\S]*?)(?=\n##|$)/), raw.match(/## 发生了什么\n([\s\S]*?)(?=\n##|$)/)]
        .map((m) => (m ? mdText(m[1]) : "")).filter(Boolean).join(" "), 170);
    const why = cut((raw.match(/## 为什么是好消息\n([\s\S]*?)(?=\n##|$)/) || [])[1], 90);
    const keywords = [...new Set([...(tags.slice(0, 3)), folder])];
    items.push({
      id: `gh-${date}-${file.slice(11).replace(/\.md$/, "").slice(0, 16)}`,
      date,
      category: FOLDER_CAT[folder] || "社会",
      title,
      source: "开源库 goodnews-database（每日好新闻）",
      url: link ? link[2] : "https://github.com/peace-lab-global/goodnews-database",
      keywords,
      summary,
      extension: {
        angles: why ? [`【原作者角度】${why}`] : [],
        arguments: [],
        quotes: [],
        questions: keywords.length ? [`围绕「${keywords[0]}」，观察你身边的现象，谈谈你的思考。`] : [],
        essayTopics: keywords.slice(0, 3)
      }
    });
  }
  console.log(`  ✓ goodnews 导入 ${items.length} 条`);
  return items;
}

/* ---------- composition-assistant → 名言/事例库文件 ---------- */
function loadJson(name) {
  const p = path.join(CACHE, "composition-assistant", "data", name);
  try { return JSON.parse(fs.readFileSync(p, "utf8")); } catch { return []; }
}

function buildLibsFile() {
  const lic = path.join(CACHE, "composition-assistant", "LICENSE");
  const licDir = path.join(ROOT, "licenses");
  fs.mkdirSync(licDir, { recursive: true });
  if (fs.existsSync(lic)) fs.copyFileSync(lic, path.join(licDir, "COMPOSITION-ASSISTANT-MIT.txt"));
  const quotes = loadJson("quotes.json").map((q) => ({
    c: q.content, s: q.source, k: (q.keywords || []).slice(0, 6)
  }));
  const examples = loadJson("examples.json").map((e) => ({
    c: e.content, s: e.source, k: (e.keywords || []).slice(0, 6)
  }));
  const uniq = (arr) => {
    const seen = new Set(); return arr.filter((x) => {
      const key = x.c.slice(0, 12);
      if (seen.has(key)) return false; seen.add(key); return true;
    });
  };
  const out = `/* ============================================================
   名言金句库 + 热点事例库
   数据来源：github.com/hjwzh/composition-assistant（MIT 许可）
   由 scripts/import-gh.mjs 生成，请勿手改本文件。
   ============================================================ */
const QUOTE_LIB = ${JSON.stringify(uniq(quotes))};
const EXAMPLE_LIB = ${JSON.stringify(uniq(examples))};
if (typeof module !== "undefined" && module.exports) { module.exports = { QUOTE_LIB, EXAMPLE_LIB }; }
`;
  fs.writeFileSync(path.join(ROOT, "js", "libs.js"), out, "utf8");
  console.log(`  ✓ 名言库 ${uniq(quotes).length} 条、事例库 ${uniq(examples).length} 条 → js/libs.js`);
}

/* ---------- 主流程 ---------- */
function main() {
  console.log("📥 同步 GitHub 素材仓库…");
  syncRepos();
  buildLibsFile();
  const items = importGoodnews();
  if (!items.length) { console.error("❌ 没有可导入的素材。"); process.exit(1); }
  // 自动主题打标（科技自立 / 生态长跑 / 传统文化 等，见 js/themes.js）
  const dict = loadThemeDict();
  let tagged = 0;
  for (const it of items) tagged += tagItem(it, dict);
  console.log(`  ✓ 自动主题打标 ${tagged} 个关键词`);
  const data = readData();
  mergeItems(data, items);
  writeData(data);
  console.log(`✅ 共导入 ${items.length} 条，当前 ${data.days.length} 天、${data.days.reduce((s, d) => s + d.items.length, 0)} 条素材。`);
}
main();
