#!/usr/bin/env node
/* 给 js/data.js 里所有素材自动添加主题关键词（按 js/themes.js 词表匹配，去重幂等）
   用法：node scripts/data/tag-themes.mjs */
import { readData, writeData, loadThemeDict, tagItem } from "./lib.mjs";

const dict = loadThemeDict();
if (!dict.length) { console.error("❌ 主题词表为空（js/themes.js）。"); process.exit(1); }

const data = readData();
const stat = {};
let total = 0;
for (const day of data.days) {
  for (const it of day.items) {
    const added = tagItem(it, dict);
    total += added;
    if (added > 0) (it.keywords || []).slice(-added).forEach((t) => { stat[t] = (stat[t] || 0) + 1; });
  }
}
writeData(data);
console.log(`✅ 自动打标完成：新增主题关键词 ${total} 个`);
console.log(Object.entries(stat).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k}×${v}`).join("  "));
