#!/usr/bin/env node
/* 网站交互自动化测试（jsdom 渲染真实页面）
   运行：node scripts/test-ui.mjs
*/
import { JSDOM } from "jsdom";
import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const extract = (f, names) => {
  const src = fs.readFileSync(path.join(ROOT, "js", f), "utf8");
  const out = {};
  for (const n of names) {
    let m = src.match(new RegExp(`const ${n} = (\\{[\\s\\S]*?\\n\\});`));
    if (!m) m = src.match(new RegExp(`const ${n} = (\\[[\\s\\S]*?\\n\\]);`));
    if (!m) m = src.match(new RegExp(`const ${n} = (\\[[^\\n]*\\]);`));
    out[n] = m ? new Function(`return (${m[1]});`)() : undefined;
  }
  return out;
};
const DATA = extract("data.js", ["DATA"]).DATA;
const { QUOTE_LIB, EXAMPLE_LIB } = extract("libs.js", ["QUOTE_LIB", "EXAMPLE_LIB"]);
const { THEME_DICT } = extract("themes.js", ["THEME_DICT"]);
const results = [];
let fails = 0;

function check(name, ok, detail = "") {
  results.push({ name, ok, detail });
  if (!ok) fails++;
  console.log(`${ok ? "✅" : "❌"} ${name}${detail ? "  → " + detail : ""}`);
}

/* 内联 index.html 引用的全部 js/*.js，确保 jsdom 完整执行（与真实浏览器一致的加载顺序） */
let html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
const scriptFiles = [...html.matchAll(/<script src="js\/([^"]+)"><\/script>/g)].map((m) => m[1]);
for (const f of scriptFiles) {
  const src = fs.readFileSync(path.join(ROOT, "js", f), "utf8");
  html = html.replace(`<script src="js/${f}"></script>`, `<script>${src}<\/script>`);
}
const dom = new JSDOM(html, {
  runScripts: "dangerously",
  pretendToBeVisual: true,
  url: "file://" + path.join(ROOT, "index.html")
});
const { window } = dom;
const { document } = window;
await new Promise((r) => setTimeout(r, 300));
const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const fire = (el, type) => el.dispatchEvent(new window.Event(type, { bubbles: true }));

/* ---------- 数据加载 ---------- */
check("data.js 加载", DATA && DATA.days.length > 0,
  `共 ${DATA.days.length} 天 ${DATA.days.reduce((s, d) => s + d.items.length, 0)} 条`);
check("libs.js 加载", (QUOTE_LIB).length > 500 && (EXAMPLE_LIB).length > 900,
  `名言 ${QUOTE_LIB.length} 条 / 事例 ${EXAMPLE_LIB.length} 条`);

/* ---------- 初始渲染 ---------- */
const total = DATA.days.reduce((s, d) => s + d.items.length, 0);
check("初始渲染全部素材卡", $$("#cardList .card").length === total,
  `渲染 ${$$("#cardList .card").length}/${total}`);
check("日期页签", $$("#dayTabs .day-tab").length === DATA.days.length + 1,
  `${$$("#dayTabs .day-tab").length} 个页签（含“全部日期”）`);
check("高频主题统计渲染", $("#keywordCloud").children.length > 0,
  `${$("#keywordCloud").children.length} 个主题词`);
check("底部建议栏已删除", !document.body.textContent.includes("素材使用五步法"));
check("页面标注 半个月一更新", $(".hero-tip").textContent.includes("半个月一更新") && $("#libBtn").textContent.trim() === "名言库");

/* ---------- 搜索 ---------- */
const si = $("#searchInput");
si.value = "航天"; fire(si, "input");
const spaceCards = $$("#cardList .card");
check("搜索“航天”有结果", spaceCards.length > 0 && spaceCards.every((c) => c.textContent.includes("航天")),
  `${spaceCards.length} 张卡片全部含“航天”`);
si.value = "不存在的词xyzq123"; fire(si, "input");
check("搜索无结果提示", $$("#cardList .card").length === 0 && !$("#emptyTip").hidden);
si.value = ""; fire(si, "input");

/* ---------- 分类筛选 ---------- */
const techChip = $$("#catChips .chip").find((c) => c.dataset.cat === "科技");
fire(techChip, "click");
const techCards = $$("#cardList .card");
check("分类“科技”筛选", techCards.length > 0 && techCards.every((c) => c.querySelector(".cat").textContent === "科技"),
  `${techCards.length} 张均为科技`);
check("筛选条显示分类", $("#filterBar").textContent.includes("科技") && $("#filterBar").textContent.includes(`共 ${techCards.length} 条`));
fire($("#filterBar [data-clear='cat']"), "click");
check("点×清除分类", $$("#cardList .card").length === total);
fire($$("#catChips .chip").find((c) => c.dataset.cat === "全部"), "click");

/* ---------- 主题筛选（自动打标） ---------- */
check("主题筛选行渲染", $$("#themeChips .chip").length === THEME_DICT.length,
  `${$$("#themeChips .chip").length}/${THEME_DICT.length} 个主题`);
const eduTheme = $$("#themeChips .chip").find((c) => c.dataset.theme === "教育");
fire(eduTheme, "click");
const themeCards = $$("#cardList .card");
check("主题“教育”筛选", themeCards.length > 0 && themeCards.every((c) => c.textContent.includes("教育")),
  `${themeCards.length} 张卡片关键词均含“教育”`);
fire($$("#themeChips .chip").find((c) => c.dataset.theme === "教育"), "click"); // 取消筛选

/* ---------- 日期页签 ---------- */
const day = DATA.days[0];
const dayTab = $$("#dayTabs .day-tab").find((t) => t.dataset.day === day.date);
fire(dayTab, "click");
check("日期页签筛选", $$("#cardList .card").length === day.items.length,
  `${day.date} 渲染 ${$$("#cardList .card").length}/${day.items.length}`);
fire($$("#dayTabs .day-tab")[0], "click"); // 回到全部

/* ---------- 高频主题点击 → 联动搜索 ---------- */
const kw = $("#keywordCloud .kw");
fire(kw, "click");
check("点主题词联动搜索", si.value.length > 0 && $$("#cardList .card").length > 0,
  `搜索框 = “${si.value}”，结果 ${$$("#cardList .card").length} 张`);
si.value = ""; fire(si, "input");

/* ---------- 收藏（就地更新，不重绘列表） ---------- */
const firstCard = $("#cardList .card");
fire(firstCard.querySelector("[data-act='fav']"), "click");
check("收藏第一条（就地更新）", $("#favCount").textContent === "1" &&
  $("#cardList .card [data-act='fav']").textContent.includes("已收藏") &&
  $("#cardList .card") === firstCard &&
  $("#toast").textContent.includes("已收藏"));
fire($("#favBtn"), "click");
check("收藏视图", $$("#cardList .card").length === 1 && $("#favBtn").classList.contains("on"));
fire($("#favBtn"), "click"); // 退出收藏视图
check("退出收藏视图", !$("#favBtn").classList.contains("on") && $$("#cardList .card").length === total);

/* ---------- 复制素材卡 ---------- */
const copyBtn = $("#cardList .card").querySelector("[data-act='copy']");
fire(copyBtn, "click");
check("复制素材卡弹提示", $("#toast").textContent.includes("已复制"));

/* ---------- 原文链接 ---------- */
const firstLink = $("#cardList .card a.btn[target='_blank']");
check("素材卡带原文链接", Boolean(firstLink) && firstLink.href.startsWith("http"),
  firstLink && firstLink.href.slice(0, 50));

/* ---------- 名言事例库 ---------- */
fire($("#libBtn"), "click");
check("进入名言库视图", !$("#libView").hidden && $("#newsView").hidden && $("#libBtn").classList.contains("on"));
check("名言库计数", $("#libCount").textContent === String(QUOTE_LIB.length + EXAMPLE_LIB.length));
fire($("#shuffleBtn"), "click");
check("换一批按钮", !$("#shuffleBtn").hidden && $$("#quoteList .lib-row").length > 0 && $("#toast").textContent.includes("已换一批"));
const li = $("#libInput");
li.value = "坚持"; fire(li, "input");
const qRows = $$("#quoteList .lib-row").length, eRows = $$("#exampleList .lib-row").length;
check("搜索“坚持”名言", qRows > 0, `${qRows} 条名言`);
check("搜索“坚持”事例", eRows > 0, `${eRows} 条事例`);
const row = $("#quoteList .lib-row");
if (row) {
  fire(row, "click");
  check("点名言即复制", $("#toast").textContent.includes("已复制"));
} else {
  check("点名言即复制", false, "名言列表为空");
}
fire($("#libBtn"), "click");
check("退出名言库视图", !$("#newsView").hidden && $("#libView").hidden);

/* ---------- 汇总 ---------- */
console.log(`\n===== 结果：${results.length - fails}/${results.length} 通过 =====`);
process.exit(fails ? 1 : 0);
