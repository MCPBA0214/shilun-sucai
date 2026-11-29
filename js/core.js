/* 核心模块：全局状态、收藏、复制、素材卡文本、筛选逻辑 */
window.ShilunCore = (function () {
  "use strict";
  const C = window.ShilunConfig;

  const state = {
    query: "",
    cat: "全部",
    theme: null,       // 主题标签（科技自立/生态长跑…），null = 不筛选
    day: null,          // null = 全部日期
    favOnly: false,
    view: "news"        // news | lib
  };

  let days = [];
  let allItems = [];
  let favs = new Set();

  function init(dataDays) {
    days = dataDays;
    allItems = days.flatMap((d) => d.items.map((it) => ({ ...it, date: d.date, weekday: d.weekday })));
    favs = loadFavs();
  }

  /* ---------- 收藏持久化 ---------- */
  function loadFavs() {
    try { return new Set(JSON.parse(localStorage.getItem(C.FAV_KEY) || "[]")); }
    catch { return new Set(); }
  }
  function saveFavs() {
    try { localStorage.setItem(C.FAV_KEY, JSON.stringify([...favs])); } catch {}
  }
  function isFav(id) { return favs.has(id); }
  function toggleFav(id) {
    if (favs.has(id)) favs.delete(id); else favs.add(id);
    saveFavs();
  }

  /* ---------- 通用工具 ---------- */
  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  function toast(msg) {
    const t = document.querySelector("#toast");
    if (!t) return;
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(t._tm);
    t._tm = setTimeout(() => t.classList.remove("show"), 1800);
  }
  async function copyText(text) {
    try {
      if (navigator.clipboard && window.isSecureContext !== false) {
        await navigator.clipboard.writeText(text);
      } else { fallbackCopy(text); }
      toast("已复制到剪贴板 ✅");
    } catch { fallbackCopy(text); toast("已复制到剪贴板 ✅"); }
  }
  function fallbackCopy(text) {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.cssText = "position:fixed;left:-999px;top:0";
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand("copy"); } catch {}
    ta.remove();
  }

  /* ---------- 数据筛选 ---------- */
  function filteredItems() {
    let list = allItems;
    if (state.day) list = list.filter((it) => it.date === state.day);
    if (state.cat !== "全部") list = list.filter((it) => it.category === state.cat);
    if (state.theme) list = list.filter((it) => (it.keywords || []).includes(state.theme));
    if (state.favOnly) list = list.filter((it) => favs.has(it.id));
    const q = state.query.trim().toLowerCase();
    if (q) {
      list = list.filter((it) => {
        const hay = [it.title, it.summary, it.category, it.source,
          (it.keywords || []).join(" "), (it.extension && it.extension.essayTopics || []).join(" "),
          JSON.stringify(it.extension || {})].join(" ").toLowerCase();
        return hay.includes(q);
      });
    }
    return list;
  }

  /* ---------- 素材卡文本（一键复制用） ---------- */
  function materialCard(it) {
    const ex = it.extension || {};
    const L = [];
    L.push("【主题】" + (ex.essayTopics || it.keywords || []).join(" / "));
    L.push("【日期】" + it.date);
    L.push("【事件】" + it.title + "（" + it.source + "）");
    L.push("【关键词】" + (it.keywords || []).join("、"));
    L.push("【时事概括】" + it.summary);
    if (ex.angles && ex.angles.length) L.push("【观点角度】\n" + ex.angles.map((x) => "· " + x).join("\n"));
    if (ex.arguments && ex.arguments.length) L.push("【可用论据】\n" + ex.arguments.map((x) => "· " + x).join("\n"));
    if (ex.quotes && ex.quotes.length) L.push("【名言金句】\n" + ex.quotes.join("\n"));
    if (ex.questions && ex.questions.length) L.push("【思考题】\n" + ex.questions.map((x) => "· " + x).join("\n"));
    L.push("【来源】" + it.url);
    return L.join("\n");
  }

  return {
    state, init, esc, toast, copyText,
    loadFavs, saveFavs, isFav, toggleFav,
    filteredItems, materialCard,
    get days() { return days; },
    get allItems() { return allItems; },
    get favs() { return favs; }
  };
})();
