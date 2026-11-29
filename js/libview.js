/* 名言事例库视图：搜索、列表渲染、点击复制 */
window.ShilunLibView = (function () {
  "use strict";
  const Core = window.ShilunCore;
  const { esc } = Core;
  const $ = (s) => document.querySelector(s);

  let QUOTES = [];
  let EXAMPLES = [];

  function init(quotes, examples) {
    QUOTES = quotes;
    EXAMPLES = examples;
  }

  function match(q, x) {
    const hay = (x.c || "") + " " + (x.k || []).join(" ");
    if (!q) return true;
    const toks = q.split(/\s+/).filter(Boolean);
    return toks.every((t) => hay.includes(t)) || hay.includes(q);
  }

  function rowHTML(x, label) {
    return `<div class="lib-row" data-copy="${esc(x.c)}">
      ${esc(x.c)}<span class="src">—— ${esc(x.s || "佚名")}${label}</span>
      <span class="kws">${(x.k || []).slice(0, 4).map((k) => `<i>${esc(k)}</i>`).join("")}</span>
    </div>`;
  }

  function render() {
    const q = $("#libInput").value.trim();
    let qs = QUOTES.filter((x) => match(q, x));
    let es = EXAMPLES.filter((x) => match(q, x));
    if (!q) { // 未输入时随机展示，点条目即可复制
      qs = [...QUOTES].sort(() => Math.random() - 0.5).slice(0, 10);
      es = [...EXAMPLES].sort(() => Math.random() - 0.5).slice(0, 5);
    } else {
      qs = qs.slice(0, 30);
      es = es.slice(0, 15);
    }
    $("#quoteList").innerHTML = qs.map((x) => rowHTML(x, "（名言）")).join("") || '<div class="empty">没有匹配的名言</div>';
    $("#exampleList").innerHTML = es.map((x) => rowHTML(x, "（事例）")).join("") || '<div class="empty">没有匹配的事例</div>';
    $("#libCount").textContent = QUOTES.length + EXAMPLES.length;
    $("#shuffleBtn").hidden = Boolean(q);
    document.querySelectorAll(".lib-row").forEach((r) =>
      r.addEventListener("click", () => Core.copyText(r.dataset.copy)));
  }

  return { init, render, get quotes() { return QUOTES; } };
})();
