#!/usr/bin/env node
/* 每日更新：抓取中文新闻 RSS 生成当天骨架素材；
   配置 DEEPSEEK_API_KEY 后自动补全关键词/概括/话题延伸。
   用法：
     node scripts/update.mjs            # 仅 RSS 骨架
     DEEPSEEK_API_KEY=sk-xxx node scripts/update.mjs   # 全自动（AI 润色）
*/
import { readData, writeData, mergeDay, loadThemeDict, tagItem } from "./lib.mjs";

const FEEDS = [
  "https://www.people.com.cn/rss/politics.xml",
  "https://www.people.com.cn/rss/society.xml",
  "http://www.xinhuanet.com/politics/news_politics.xml",
  "https://www.chinanews.com.cn/rss/scroll-news.xml"
];

const CAT_RULES = [
  [/航天|火箭|卫星|芯片|AI|人工智能|科技|机器人|6G|飞机|无人机|网络|通信|算力/, "科技"],
  [/学校|教育|高考|考试|招生|教师|学生|课堂|青少年/, "教育"],
  [/生态|环境|气候|碳|能源|绿色|河湖|污染/, "生态"],
  [/文化|非遗|电影|文博|博物馆|文学|艺术|出版/, "文化"],
  [/美国|俄|乌|国际|外交|联合国|日本|欧洲|中东|会谈|会晤/, "国际"],
  [/经济|物流|消费|汽车|出口|进口|产业|企业|市场|债券/, "经济"],
  [/考古|化石|地质|研究|发现|科学|实验/, "科学"]
];

const EXCLUDE = [/广告|习近平|李克强|国务院|中央政治局|全国人大|政协|宣讲|全会精神|从严治党/];

function clean(s) {
  return (s || "")
    .replace(/<!\[CDATA\[|\]\]>/g, "")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;|&amp;|&quot;|&#\d+;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

async function fetchFeed(url, timeout = 15000) {
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), timeout);
    const res = await fetch(url, { signal: ctrl.signal, headers: { "User-Agent": "Mozilla/5.0 (Shilun-Updater)" } });
    clearTimeout(t);
    if (!res.ok) throw new Error("HTTP " + res.status);
    const xml = await res.text();
    const items = [];
    for (const m of xml.matchAll(/<item>([\s\S]*?)<\/item>/g)) {
      const block = m[1];
      const get = (tag) => clean((block.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`)) || [])[1]);
      const title = get("title");
      const link = get("link");
      if (title && link) items.push({ title, link, desc: get("description") });
    }
    return items;
  } catch (e) {
    console.warn(`  ⚠ 抓取失败 ${url}: ${e.message}`);
    return [];
  }
}

function guessCat(title) {
  for (const [re, cat] of CAT_RULES) if (re.test(title)) return cat;
  return "社会";
}

function todayStr() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

async function enrichWithAI(items) {
  const key = process.env.DEEPSEEK_API_KEY;
  if (!key) return null;
  const prompt = `你是高中议论文写作素材编辑。请为以下新闻条目各生成结构化素材，直接输出 JSON 数组（不要其他文字）：
每条包含：id（日期+序号）、category（科技/社会/文化/教育/生态/经济/科学/国际之一）、title（保留原题）、keywords（3-4个议论文关键词）、summary（80-120字时事概括，含关键数据）、extension：{angles（2个观点角度，每条25字内）、arguments（2条可用论据，每条40字内）、quotes（1-2条名言并注明出处）、questions（1个思考题）、essayTopics（2-3个适用作文话题）}。
新闻条目：\n${JSON.stringify(items, null, 0)}`;
  try {
    const res = await fetch("https://api.deepseek.com/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
      body: JSON.stringify({
        model: "deepseek-chat", temperature: 0.7, max_tokens: 8000,
        messages: [{ role: "system", content: "你是严谨的中文素材编辑，输出合法 JSON。" }, { role: "user", content: prompt }]
      })
    });
    if (!res.ok) throw new Error("HTTP " + res.status + " " + (await res.text()).slice(0, 200));
    const data = await res.json();
    const txt = data.choices[0].message.content.replace(/```json|```/g, "").trim();
    return JSON.parse(txt);
  } catch (e) {
    console.warn("  ⚠ AI 润色失败（保留骨架）：" + e.message);
    return null;
  }
}

async function main() {
  console.log("📰 抓取新闻源…");
  const pool = (await Promise.all(FEEDS.map(fetchFeed))).flat();
  const seen = new Set();
  const picked = [];
  for (const it of pool) {
    const t = it.title;
    if (t.length < 14 || t.length > 60 || EXCLUDE.some((re) => re.test(t))) continue;
    const key = t.replace(/[^\u4e00-\u9fa5]/g, "").slice(0, 12);
    if (seen.has(key)) continue;
    seen.add(key);
    picked.push(it);
    if (picked.length >= 8) break;
  }
  if (!picked.length) { console.error("❌ 未抓到任何新闻，请检查网络或改用 add-day 手动入库。"); process.exit(1); }

  const raw = picked.map((it, i) => ({
    id: `${todayStr().replace(/-/g, "")}-${String(i + 1).padStart(2, "0")}`,
    category: guessCat(it.title),
    title: it.title,
    source: "RSS 自动采集",
    url: it.link,
    keywords: [],
    summary: (it.desc || "详见来源链接。").slice(0, 160),
    extension: { angles: [], arguments: [], quotes: [], questions: [], essayTopics: [] }
  }));

  const enriched = await enrichWithAI(raw);
  const items = (enriched && enriched.length ? enriched : raw).map((it, i) => ({ ...raw[i], ...it }));

  const date = todayStr();
  const dict = loadThemeDict();
  for (const it of items) tagItem(it, dict); // 自动主题打标
  const day = { date, weekday: ["周日", "周一", "周二", "周三", "周四", "周五", "周六"][new Date().getDay()], title: `每日时事精选 · ${date.slice(5).replace("-", "月")}日`, items };
  const data = readData();
  mergeDay(data, day);
  writeData(data);
  const hasAI = Boolean(enriched);
  console.log(`✅ 已生成 ${date}（${items.length} 条，${hasAI ? "含 AI 润色" : "仅骨架，建议用 DEEPSEEK_API_KEY 重跑或手动补写"}）。`);
}

main();
