#!/usr/bin/env node
/* 把一天素材合并进 js/data.js。
   用法：node scripts/add-day.mjs --file /path/to/day.json
   day.json 示例见 README.md「素材格式」一节。 */
import fs from "node:fs";
import { readData, writeData, mergeDay } from "./lib.mjs";

const argFile = process.argv.indexOf("--file");
if (argFile < 0) {
  console.error("用法：node scripts/add-day.mjs --file /path/to/day.json");
  process.exit(1);
}
const file = process.argv[argFile + 1];
if (!file || !fs.existsSync(file)) {
  console.error("文件不存在：" + file);
  process.exit(1);
}

try {
  const day = JSON.parse(fs.readFileSync(file, "utf8"));
  const data = readData();
  mergeDay(data, day);
  writeData(data);
  console.log(`✅ 已合并 ${day.date}（${day.items.length} 条），当前共 ${data.days.length} 天、${data.days.reduce((s, d) => s + d.items.length, 0)} 条素材。`);
} catch (e) {
  console.error("❌ 合并失败：" + e.message);
  process.exit(1);
}
