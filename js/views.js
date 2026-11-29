/* 新闻视图渲染：统计、分类筛选、日期页签、高频主题、素材卡列表 */
window.ShilunViews = (function () {
  "use strict";
  const Core = window.ShilunCore;
  const { state, esc } = Core;
  const $ = (s) => document.querySelector(s);

  /* ---------- 统计 ---------- */
  function renderStats() {
    const el = $("#statsBar");
    const scope = state.favOnly ? Core.favs.size : Core.allItems.length;
    el.innerHTML = `
      <div class="stat"><b>${Core.days.length}</b><span>天精选</span></div>
      <div class="stat"><b>${scope}</b><span>条素材</span></div>
      <div class="stat"><b>${Core.favs.size}</b><span>已收藏</span></div>
      <div class="stat"><b>${ShilunConfig.CATS.length}</b><span>个领域</span></div>`;
    $("#favCount").textContent = Core.favs.size;
    $("#favBtn").classList.toggle("on", state.favOnly);
    $("#todayLabel").textContent = Core.days.length ? (Core.days[0].date + " · 共" + Core.days[0].items.length + "条") : "—";
  }

  /* ---------- 分类筛选 ---------- */
  function renderCats() {
    const el = $("#catChips");
    const cats = ["全部", ...ShilunConfig.CATS.filter((c) => Core.allItems.some((i) => i.category === c))];
    el.innerHTML = cats.map((c) =>
      `<button class="chip${state.cat === c ? " on" : ""}" data-cat="${esc(c)}">${esc(c)}</button>`
    ).join("");
    el.querySelectorAll(".chip").forEach((b) =>
      b.addEventListener("click", () => { state.cat = b.dataset.cat; renderAll(); }));
  }

  /* ---------- 主题筛选（自动打标关键词） ---------- */
  function renderThemes() {
    const el = $("#themeChips");
    const dict = (typeof THEME_DICT !== "undefined" && THEME_DICT) || [];
    el.innerHTML = dict.map((d) =>
      `<button class="chip tm${state.theme === d.tag ? " on" : ""}" data-theme="${esc(d.tag)}">${esc(d.tag)}</button>`
    ).join("");
    el.querySelectorAll(".chip").forEach((b) =>
      b.addEventListener("click", () => {
        state.theme = state.theme === b.dataset.theme ? null : b.dataset.theme;
        renderThemes(); renderCards(); renderCloud(); renderFilterBar();
      }));
  }

  /* ---------- 筛选结果条：计数 + 一键清除每个筛选 ---------- */
  function dayLabel(date) {
    const d = Core.days.find((x) => x.date === date);
    return d ? date.slice(5).replace("-", "/") + " " + d.weekday : date;
  }
  function filterChipHTML(text, kind) {
    return `<span class="fchip" data-clear="${kind}">${esc(text)} <b>×</b></span>`;
  }
  function renderFilterBar() {
    const el = $("#filterBar");
    const list = Core.filteredItems();
    const s = Core.state;
    const chips = [];
    if (s.query) chips.push(filterChipHTML(`搜索：${s.query}`, "query"));
    if (s.cat !== "全部") chips.push(filterChipHTML(s.cat, "cat"));
    if (s.theme) chips.push(filterChipHTML(`主题：${s.theme}`, "theme"));
    if (s.day) chips.push(filterChipHTML(dayLabel(s.day), "day"));
    if (s.favOnly) chips.push(filterChipHTML("收藏", "fav"));
    el.innerHTML =
      `<span class="fcount">共 ${list.length} 条</span>${chips.join("")}` +
      (chips.length > 1 ? `<span class="fclear" data-clear="all">清除全部</span>` : "");
    el.querySelectorAll("[data-clear]").forEach((b) =>
      b.addEventListener("click", () => {
        const k = b.dataset.clear;
        if (k === "query") { s.query = ""; $("#searchInput").value = ""; }
        if (k === "cat") s.cat = "全部";
        if (k === "theme") s.theme = null;
        if (k === "day") s.day = null;
        if (k === "fav") s.favOnly = false;
        if (k === "all") { s.query = ""; s.cat = "全部"; s.theme = null; s.day = null; s.favOnly = false; $("#searchInput").value = ""; }
        renderAll();
      }));
  }

  /* ---------- 日期页签 ---------- */
  function renderDayTabs() {
    const el = $("#dayTabs");
    const today = new Date().toISOString().slice(0, 10);
    el.innerHTML = `
      <button class="day-tab${state.day === null ? " on" : ""}" data-day="">
        <b>全部日期</b><span>${Core.allItems.length} 条素材</span>
      </button>` +
      Core.days.map((d) => {
        const badge = d.date === today ? '<span class="n">今日</span>' : "";
        return `<button class="day-tab${state.day === d.date ? " on" : ""}" data-day="${d.date}">
          <b>${d.date.slice(5).replace("-", "/")}${badge}</b><span>${d.weekday} · ${d.items.length} 条</span>
        </button>`;
      }).join("");
    el.querySelectorAll(".day-tab").forEach((b) =>
      b.addEventListener("click", () => { state.day = b.dataset.day || null; renderAll(); }));
  }

  /* ---------- 高频主题 ---------- */
  function renderCloud() {
    const el = $("#keywordCloud");
    const base = state.day
      ? Core.allItems.filter((it) => it.date === state.day)
      : Core.allItems;
    const counter = {};
    base.forEach((it) => (it.keywords || []).forEach((k) => { counter[k] = (counter[k] || 0) + 1; }));
    const top = Object.entries(counter).sort((a, b) => b[1] - a[1]).slice(0, 16);
    if (!top.length) { $("#cloudCard").hidden = true; return; }
    $("#cloudCard").hidden = false;
    el.innerHTML = top.map(([k, n], i) =>
      `<button class="kw ${i < 3 ? "hot1" : i < 7 ? "hot2" : ""}" data-kw="${esc(k)}">${esc(k)}<small> ${n}</small></button>`
    ).join("");
    el.querySelectorAll(".kw").forEach((b) =>
      b.addEventListener("click", () => {
        state.query = b.dataset.kw;
        $("#searchInput").value = state.query;
        renderCards(); renderCloud(); renderDayTabs(); renderFilterBar();
      }));
  }

  /* ---------- 素材卡 ---------- */
  function cardHTML(it) {
    const ex = it.extension || {};
    const isFav = Core.isFav(it.id);
    const topics = (ex.essayTopics || it.keywords || []).slice(0, 4);
    return `
    <article class="card t-${esc(it.category)}" data-id="${esc(it.id)}">
      <div class="card-head">
        <span class="cat cat-${esc(it.category)}">${esc(it.category)}</span>
        <h3 class="card-title">${esc(it.title)}</h3>
        <span class="date-chip">${esc(it.date.slice(5).replace("-", "/"))}</span>
      </div>
      <div class="kw-row">${(it.keywords || []).map((k) => `<span class="tag">${esc(k)}</span>`).join("")}</div>
      <div class="card-body">
        <div class="blk"><div class="blk-label">时事概括</div><p>${esc(it.summary)}</p></div>
        ${ex.angles && ex.angles.length ? `<div class="blk"><div class="blk-label">话题延伸 · 观点角度</div><ul>${ex.angles.map((a) => `<li>${esc(a)}</li>`).join("")}</ul></div>` : ""}
        ${ex.arguments && ex.arguments.length ? `<div class="blk"><div class="blk-label">可用论据</div><ul>${ex.arguments.map((a) => `<li>${esc(a)}</li>`).join("")}</ul></div>` : ""}
        ${ex.quotes && ex.quotes.length ? `<div class="blk"><div class="blk-label">名言金句</div><ul>${ex.quotes.map((a) => `<li>${esc(a)}</li>`).join("")}</ul></div>` : ""}
        ${ex.questions && ex.questions.length ? `<div class="blk"><div class="blk-label">思考题</div>${ex.questions.map((a) => `<div class="q-item">${esc(a)}</div>`).join("")}</div>` : ""}
        ${topics.length ? `<div class="blk"><div class="blk-label">适用作文话题</div><div class="kw-row" style="padding:0">${topics.map((t) => `<span class="tag">${esc(t)}</span>`).join("")}</div></div>` : ""}
      </div>
      <div class="card-foot">
        <span class="src">${esc(it.date.slice(5).replace("-", "月") + "日")} · ${esc(it.source)}</span>
        <a class="btn copy" href="${esc(it.url)}" target="_blank" rel="noopener">查看原文 ↗</a>
        <button class="btn fav${isFav ? " on" : ""}" data-act="fav">${isFav ? "★ 已收藏" : "☆ 收藏"}</button>
        <button class="btn copy" data-act="copy">📋 复制素材卡</button>
      </div>
    </article>`;
  }

  function renderCards() {
    const list = Core.filteredItems();
    const el = $("#cardList");
    el.innerHTML = list.map(cardHTML).join("");
    $("#emptyTip").hidden = list.length > 0;

    el.querySelectorAll("[data-act='fav']").forEach((b) => {
      b.addEventListener("click", () => {
        const id = b.closest(".card").dataset.id;
        Core.toggleFav(id);
        const on = Core.isFav(id);
        // 就地更新按钮与统计，不重绘列表 → 保留滚动位置
        b.classList.toggle("on", on);
        b.textContent = on ? "★ 已收藏" : "☆ 收藏";
        renderStats();
        if (Core.state.favOnly && !on) renderCards(); // 收藏视图里取消收藏后移除该卡
        Core.toast(on ? "已收藏 ⭐" : "已取消收藏");
      });
    });
    el.querySelectorAll("[data-act='copy']").forEach((b) => {
      b.addEventListener("click", () => {
        const it = Core.allItems.find((x) => x.id === b.closest(".card").dataset.id);
        if (it) Core.copyText(Core.materialCard(it));
      });
    });
  }

  function renderAll() {
    renderStats(); renderCats(); renderThemes(); renderDayTabs(); renderCloud(); renderFilterBar(); renderCards();
  }

  return { renderStats, renderCats, renderThemes, renderDayTabs, renderCloud, renderFilterBar, renderCards, renderAll };
})();
