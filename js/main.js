/* 入口：装配数据、绑定全局事件、切换新闻/名言库视图 */
(function () {
  "use strict";
  const Core = window.ShilunCore;
  const Views = window.ShilunViews;
  const LibView = window.ShilunLibView;
  const $ = (s) => document.querySelector(s);

  /* ---------- 数据装配 ---------- */
  const days = (typeof DATA !== "undefined" && DATA.days) || [];
  const QUOTES = (typeof QUOTE_LIB !== "undefined" && QUOTE_LIB) || [];
  const EXAMPLES = (typeof EXAMPLE_LIB !== "undefined" && EXAMPLE_LIB) || [];
  Core.init(days);
  LibView.init(QUOTES, EXAMPLES);

  /* ---------- 视图切换 ---------- */
  function setView(v) {
    Core.state.view = v;
    const isLib = v === "lib";
    $("#libView").hidden = !isLib;
    $("#newsView").hidden = isLib;
    $("#newsToolbar").hidden = isLib;
    $("#libBtn").classList.toggle("on", isLib);
    if (isLib) LibView.render();
  }

  /* ---------- 全局事件 ---------- */
  $("#searchInput").addEventListener("input", (e) => {
    Core.state.query = e.target.value.trim();
    Views.renderCards(); Views.renderCloud(); Views.renderFilterBar();
  });
  $("#favBtn").addEventListener("click", () => {
    if (Core.state.view === "lib") setView("news");
    Core.state.favOnly = !Core.state.favOnly;
    Views.renderAll();
    if (Core.state.favOnly && Core.favs.size) {
      Core.toast("正在显示收藏素材");
    } else if (Core.state.favOnly && !Core.favs.size) {
      Core.toast("还没有收藏，点卡片右下角“☆ 收藏”试试");
    }
  });
  $("#libBtn").addEventListener("click", () => {
    if (!QUOTES.length) {
      Core.toast("名言库未生成：在项目目录运行 node scripts/data/import-gh.mjs");
      return;
    }
    if (Core.state.view === "lib") { setView("news"); }
    else { Core.state.favOnly = false; setView("lib"); }
    Views.renderStats();
  });
  $("#libInput").addEventListener("input", LibView.render);
  $("#shuffleBtn").addEventListener("click", () => {
    $("#libInput").value = "";
    LibView.render();
    Core.toast("已换一批 🎲");
  });

  /* ---------- 回到顶部 ---------- */
  const topBtn = $("#topBtn");
  window.addEventListener("scroll", () => {
    topBtn.classList.toggle("show", window.scrollY > 600);
  }, { passive: true });
  topBtn.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));

  Views.renderAll();
})();
