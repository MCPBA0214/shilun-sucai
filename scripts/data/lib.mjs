/* 共享工具：读写 js/data.js（供 add-day.mjs / update.mjs 使用） */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
export const DATA_PATH = path.join(ROOT, "js", "data.js");

/** 加载主题词表（js/themes.js，浏览器与 Node 共用） */
export function loadThemeDict() {
  try {
    const src = fs.readFileSync(path.join(ROOT, "js", "themes.js"), "utf8");
    const m = src.match(/const THEME_DICT = (\[[\s\S]*?\n\]);/);
    return m ? new Function(`return (${m[1]});`)() : [];
  } catch { return []; }
}

/** 按触发词匹配主题标签 */
export function matchThemes(text, dict) {
  const t = (text || "").toLowerCase();
  return (dict || []).filter((d) => (d.triggers || []).some((tr) => t.includes(tr.toLowerCase()))).map((d) => d.tag);
}

/** 给条目重算主题标签：先移除旧主题标签，再按词表重新匹配追加（幂等，词表调整后可自愈） */
export function tagItem(item, dict) {
  const tags = new Set((dict || []).map((d) => d.tag));
  const base = (item.keywords || []).filter((k) => !tags.has(k));
  const text = `${item.title || ""} ${item.summary || ""} ${base.join(" ")}`;
  const themes = matchThemes(text, dict);
  const added = themes.filter((t) => !base.includes(t));
  item.keywords = [...base, ...added];
  return added.length;
}

export function readData() {
  const src = fs.readFileSync(DATA_PATH, "utf8");
  const m = src.match(/const DATA = (\{[\s\S]*?\n\});\s*\nif \(typeof module/);
  if (!m) throw new Error("无法从 js/data.js 解析 DATA 对象");
  // data.js 是 JS 对象字面量（键可无引号），用求值方式解析；文件为本项目自产，无注入风险
  try {
    return new Function(`return (${m[1]});`)();
  } catch (e) {
    throw new Error("解析 DATA 失败：" + e.message);
  }
}

export function writeData(data) {
  const body = JSON.stringify(data, null, 2)
    .replace(/^\{/, "const DATA = {")
    .replace(/\}$/, "};")
    .split("\n").join("\n");
  const wrapper =
`/* ============================================================
   时论 · 高中生议论文时事素材库 —— 数据文件
   - 此文件由 scripts/update.mjs 自动生成/合并，也可手动编辑。
   - 每条素材：关键词 keywords、时事概括 summary、话题延伸 extension。
   ============================================================ */
${body}
if (typeof module !== "undefined" && module.exports) module.exports = DATA;
`;
  fs.writeFileSync(DATA_PATH, wrapper, "utf8");
}

/** 按条合并素材（不覆盖已有条目）：按 item.date 归入对应日期，无则新建；日期倒序，最多 maxDays 天 */
export function mergeItems(data, items, maxDays = 30) {
  const days = data.days || [];
  for (const item of items) {
    if (!item.date || !item.id || !item.title) throw new Error("素材缺少 date/id/title：" + (item.title || "?"));
    let day = days.find((d) => d.date === item.date);
    if (!day) {
      day = {
        date: item.date,
        weekday: ["周日", "周一", "周二", "周三", "周四", "周五", "周六"][new Date(item.date + "T12:00:00").getDay()],
        title: item.dayTitle || `开源素材精选 · ${item.date.slice(5).replace("-", "月")}日`,
        items: []
      };
      days.push(day);
    }
    const i = day.items.findIndex((x) => x.id === item.id);
    if (i >= 0) day.items[i] = item; else day.items.push(item); // 同 id 覆盖，保证重复导入可刷新内容
  }
  days.sort((a, b) => (a.date < b.date ? 1 : -1));
  data.days = days.slice(0, maxDays);
  data.meta = data.meta || {};
  data.meta.updated = data.days[0].date;
  return data;
}

/** 合并一天数据：date 已存在则替换，否则插入最前；按日期倒序，最多保留 maxDays 天 */
export function mergeDay(data, day, maxDays = 30) {
  if (!day || !day.date || !Array.isArray(day.items) || day.items.length === 0) {
    throw new Error("day 数据不合法：需要 date 与非空 items 数组");
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day.date)) throw new Error("date 格式应为 YYYY-MM-DD");
  for (const it of day.items) {
    for (const k of ["id", "title", "summary", "category"]) {
      if (!it[k]) throw new Error(`条目缺少字段 ${k}：${it.title || it.id || "?"}`);
    }
    if (!Array.isArray(it.keywords)) it.keywords = [];
    if (!it.extension) it.extension = {};
  }
  day.weekday = day.weekday || ["周日", "周一", "周二", "周三", "周四", "周五", "周六"][new Date(day.date + "T12:00:00").getDay()];
  const days = data.days || [];
  const idx = days.findIndex((d) => d.date === day.date);
  if (idx >= 0) days[idx] = day; else days.unshift(day);
  days.sort((a, b) => (a.date < b.date ? 1 : -1));
  data.days = days.slice(0, maxDays);
  data.meta = data.meta || {};
  data.meta.updated = data.days[0].date;
  return data;
}
