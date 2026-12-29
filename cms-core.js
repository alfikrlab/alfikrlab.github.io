// @ts-nocheck
(function () {
  const appContainer = document.getElementById("app-content");
  const heroSection = document.getElementById("hero-section");
  const searchInput = document.getElementById("search-input");
  const searchDrawer = document.getElementById("search-drawer");
  const sheetBackdrop = document.getElementById("sheetBackdrop");
  const floatingSheet = document.getElementById("floatingSheet");
  const sheetTitle = document.getElementById("sheetTitle");
  const sheetBody = document.getElementById("sheetBody");
  if (!appContainer) return;

  let allItems = [], blogPosts = [], staticPages = [];

  function escHtml(str) {
    return String(str || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function makeSlug(text, fallback) {
    if (!text) return fallback;
    return text.toLowerCase().replace(/[^a-z0-9\s-]/g, "").trim().replace(/\s+/g, "-").replace(/-+$/g, "").slice(0, 60) || fallback;
  }

  function parseTags(tagStr) {
    return String(tagStr || "").split(",").map((t) => t.trim()).filter(Boolean);
  }

  function copyWithFeedback(text, btn, defaultText, okText) {
    const done = () => {
      btn.textContent = okText;
      setTimeout(() => { btn.textContent = defaultText; }, 2000);
    };
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(done).catch(() => {});
    } else {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand("copy"); done(); } catch (e) {}
      document.body.removeChild(ta);
    }
  }

  function enhanceCodeBlocks(root) {
    root.querySelectorAll("pre").forEach((pre) => {
      if (pre.parentElement && pre.parentElement.classList.contains("code-wrapper")) return;
      const wrapper = document.createElement("div");
      wrapper.className = "code-wrapper";
      const header = document.createElement("div");
      header.className = "code-header";
      const codeEl = pre.querySelector("code");
      let lang = "SNIPPET";
      if (codeEl && codeEl.className) {
        const m = codeEl.className.match(/language-(\w+)/);
        if (m) lang = m[1].toUpperCase();
      }
      const label = document.createElement("span");
      label.textContent = lang;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn-copy-snippet";
      btn.textContent = "Salin Kode";
      btn.onclick = () => copyWithFeedback(codeEl ? codeEl.innerText : pre.innerText, btn, "Salin Kode", "Tersalin ✓");
      header.append(label, btn);
      pre.parentNode.insertBefore(wrapper, pre);
      wrapper.append(header, pre);
    });
  }

  function runEmbeddedScripts(container) {
    container.querySelectorAll("script").forEach((oldScript) => {
      const newScript = document.createElement("script");
      Array.from(oldScript.attributes).forEach((attr) => newScript.setAttribute(attr.name, attr.value));
      newScript.textContent = oldScript.textContent;
      oldScript.parentNode.replaceChild(newScript, oldScript);
    });
  }

  function applySettings(cfg) {
    if (!cfg) return;
    if (cfg.accentColor) {
      document.documentElement.style.setProperty("--accent", cfg.accentColor);
      try { localStorage.setItem("lab_accent", cfg.accentColor); } catch (e) {}
    }
    if (!localStorage.getItem("lab_theme") && cfg.defaultTheme) {
      document.documentElement.setAttribute("data-theme", cfg.defaultTheme);
    }
    const hdrName = document.getElementById("hdr-sitename");
    if (hdrName && cfg.siteName) hdrName.textContent = cfg.siteName;
    const profAuthor = document.getElementById("prof-author");
    if (profAuthor && cfg.authorName) profAuthor.textContent = cfg.authorName;
    const profRole = document.getElementById("prof-role");
    if (profRole && cfg.authorRole) profRole.textContent = cfg.authorRole;
    const profBio = document.getElementById("prof-bio");
    if (profBio && cfg.authorBio) profBio.textContent = cfg.authorBio;
    const profVer = document.getElementById("prof-verified");
    if (profVer) profVer.style.display = cfg.verified === false ? "none" : "inline-flex";
    const profAv = document.getElementById("prof-avatar");
    if (profAv && cfg.avatarUrl) profAv.innerHTML = `<img src="${escHtml(cfg.avatarUrl)}" alt="Avatar" />`;
    const profCov = document.getElementById("prof-cover");
    if (profCov && cfg.coverUrl) profCov.style.backgroundImage = `url('${escHtml(cfg.coverUrl)}')`;
  }

  window.closeLabSheet = function () {
    if (sheetBackdrop) sheetBackdrop.classList.remove("open");
    if (floatingSheet) floatingSheet.classList.remove("open");
  };

  window.openLabSheet = function (type) {
    if (!sheetBody || !sheetTitle) return;
    if (type === "pages") {
      sheetTitle.textContent = "Halaman & Menu Utama";
      const pageBtns = staticPages.map((pg, idx) => {
        const slug = pg.slug || makeSlug(pg.title, "page-" + idx);
        return `<a href="?page=${encodeURIComponent(slug)}" class="sheet-item">📄 ${escHtml(pg.title)}</a>`;
      }).join("");
      sheetBody.innerHTML = `<div class="sheet-grid">${pageBtns}<a href="./" class="sheet-item">🏠 Beranda Lab</a><a href="./admin.html" class="sheet-item">⚙️ CMS Admin</a></div>`;
    } else if (type === "tags") {
      sheetTitle.textContent = "Jelajahi Topik";
      const tagMap = new Set();
      blogPosts.forEach((p) => parseTags(p.tags).forEach((t) => tagMap.add(t)));
      const tagsHtml = Array.from(tagMap).map((t) => `<a href="?tag=${encodeURIComponent(t)}" class="tag-pill" style="font-size:0.82rem;padding:6px 12px;">#${escHtml(t)}</a>`).join("");
      sheetBody.innerHTML = `<div class="sheet-tags">${tagsHtml || '<span style="color:var(--text-muted);font-size:0.85rem;">Belum ada topik.</span>'}</div>`;
    }
    if (sheetBackdrop) sheetBackdrop.classList.add("open");
    if (floatingSheet) floatingSheet.classList.add("open");
  };

  window.toggleLabSearch = function () {
    if (heroSection) heroSection.style.display = "block";
    if (searchDrawer) {
      searchDrawer.classList.toggle("open");
      if (searchDrawer.classList.contains("open") && searchInput) searchInput.focus();
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  window.goLabHome = function () {
    closeLabSheet();
    try { history.replaceState(null, "", "./"); } catch (e) {}
    renderPostList(blogPosts);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  function extractCleanExcerpt(post) {
    if (post.excerpt) return escHtml(post.excerpt);
    let html = (post.content || "")
      .replace(/<style[\s\S]*?<\/style>/gi, "")
      .replace(/<script[\s\S]*?<\/script>/gi, "")
      .replace(/<h1[^>]*>[\s\S]*?<\/h1>/gi, "")
      .replace(/<div[^>]*class=["'][^"']*(?:meta|badge|tag|date)[^"']*["'][^>]*>[\s\S]*?<\/div>/gi, "");
    const pMatch = html.match(/<p[^>]*>([\s\S]*?)<\/p>/i);
    const tmp = document.createElement("div");
    tmp.innerHTML = pMatch ? pMatch[1] : html;
    const rawText = (tmp.textContent || tmp.innerText || "").replace(/\s+/g, " ").trim();
    const snippet = rawText.slice(0, 145) + (rawText.length > 145 ? "..." : "");
    return escHtml(snippet);
  }


  function renderPostList(posts, activeTag) {
    if (heroSection) heroSection.style.display = "block";
    const banner = activeTag ? `<div class="filter-bar"><span>Topik: <strong style="color:var(--accent);">#${escHtml(activeTag)}</strong></span><a href="./" class="pill-mini">Semua</a></div>` : "";
    if (!posts.length) {
      appContainer.innerHTML = banner + `<div class="post-card-wrap"><p style="color:var(--text-muted);">Belum ada catatan.</p></div>`;
      return;
    }
    appContainer.innerHTML = banner + [...posts].reverse().map((post, idx) => {
      const slug = post.slug || makeSlug(post.title, "post-" + idx);
      const tagsHtml = parseTags(post.tags).map((t) => `<a href="?tag=${encodeURIComponent(t)}" class="tag-pill">#${escHtml(t)}</a>`).join("");
      return `<article class="article-card"><div class="card-meta">${tagsHtml}<span>${escHtml(post.date || "")}</span></div><h2 class="card-title"><a href="?post=${encodeURIComponent(slug)}">${escHtml(post.title)}</a></h2><p class="card-excerpt">${extractCleanExcerpt(post)}</p><a href="?post=${encodeURIComponent(slug)}" class="read-more-pill">Baca catatan ›</a></article>`;
    }).join("");
  }

  function renderStaticPage(slug) {
    if (heroSection) heroSection.style.display = "none";
    const page = staticPages.find((p, idx) => (p.slug || makeSlug(p.title, "page-" + idx)) === slug);
    if (!page) {
      appContainer.innerHTML = `<div class="post-card-wrap"><p>Halaman tidak ditemukan.</p><p style="margin-top:12px;"><a href="./" class="read-more-pill">← Beranda</a></p></div>`;
      return;
    }
    document.title = `${page.title} — alfikr_lab`;
    const hasH1 = /<h1[^>]*>/i.test(page.content || "");
    appContainer.innerHTML = `<div class="post-topbar"><a href="./" class="nav-pill-btn">‹ Beranda Lab</a><button type="button" id="btn-share-link" class="nav-pill-btn">Salin Link</button></div><div class="post-card-wrap"><article class="post-content" id="labArticleBody">${hasH1 ? "" : `<h1>${escHtml(page.title)}</h1>`}${page.content || ""}</article></div>`;
    const shareBtn = document.getElementById("btn-share-link");
    if (shareBtn) shareBtn.onclick = () => copyWithFeedback(window.location.href, shareBtn, "Salin Link", "Tersalin ✓");
    enhanceCodeBlocks(appContainer);
    runEmbeddedScripts(appContainer);
  }

  function renderSinglePost(posts, slug) {
    if (heroSection) heroSection.style.display = "none";
    const index = posts.findIndex((p, idx) => (p.slug || makeSlug(p.title, "post-" + idx)) === slug);
    if (index === -1) {
      appContainer.innerHTML = `<div class="post-card-wrap"><p>Catatan tidak ditemukan.</p><p style="margin-top:12px;"><a href="./" class="read-more-pill">← Beranda</a></p></div>`;
      return;
    }
    const post = posts[index];
    const prevPost = index > 0 ? posts[index - 1] : null;
    const nextPost = index < posts.length - 1 ? posts[index + 1] : null;
    document.title = `${post.title} — alfikr_lab`;
    const hasH1 = /<h1[^>]*>/i.test(post.content || "");
    const tagsHtml = parseTags(post.tags).map((t) => `<a href="./?tag=${encodeURIComponent(t)}" class="tag-pill">#${escHtml(t)}</a>`).join("");
    const prevHtml = prevPost ? `<a class="post-nav-card" href="?post=${encodeURIComponent(prevPost.slug || makeSlug(prevPost.title, "post-" + (index - 1)))}"><span class="post-nav-dir">‹ Sebelumnya</span><span>${escHtml(prevPost.title)}</span></a>` : `<div></div>`;
    const nextHtml = nextPost ? `<a class="post-nav-card is-next" href="?post=${encodeURIComponent(nextPost.slug || makeSlug(nextPost.title, "post-" + (index + 1)))}"><span class="post-nav-dir">Berikutnya ›</span><span>${escHtml(nextPost.title)}</span></a>` : `<div></div>`;
    appContainer.innerHTML = `<div class="post-topbar"><a href="./" class="nav-pill-btn">‹ Beranda</a><button type="button" id="btn-share-link" class="nav-pill-btn">Salin Link</button></div><div class="post-card-wrap"><div class="post-meta-bar">${tagsHtml}<span>${escHtml(post.date || "-")}</span></div><article class="post-content" id="labArticleBody">${hasH1 ? "" : `<h1>${escHtml(post.title)}</h1>`}${post.content || ""}</article></div>${(prevPost || nextPost) ? `<div class="post-nav-grid">${prevHtml}${nextHtml}</div>` : ""}`;
    const shareBtn = document.getElementById("btn-share-link");
    if (shareBtn) shareBtn.onclick = () => copyWithFeedback(window.location.href, shareBtn, "Salin Link", "Tersalin ✓");
    enhanceCodeBlocks(appContainer);
    runEmbeddedScripts(appContainer);
  }

  async function init() {
    try {
      const [postsRes, setRes] = await Promise.all([
        fetch("./data/posts.json?t=" + Date.now()),
        fetch("./data/settings.json?t=" + Date.now()).catch(() => null)
      ]);
      if (setRes && setRes.ok) applySettings(await setRes.json());
      allItems = await postsRes.json();
      staticPages = allItems.filter((i) => i.type === "page");
      blogPosts = allItems.filter((i) => i.type !== "page");

      const params = new URLSearchParams(window.location.search);
      if (params.get("page")) renderStaticPage(params.get("page"));
      else if (params.get("post")) renderSinglePost(blogPosts, params.get("post"));
      else if (params.get("tag")) renderPostList(blogPosts.filter((p) => parseTags(p.tags).some((t) => t.toLowerCase() === params.get("tag").toLowerCase())), params.get("tag"));
      else renderPostList(blogPosts);

      if (searchInput) {
        searchInput.addEventListener("input", (e) => {
          const q = e.target.value.toLowerCase().trim();
          renderPostList(blogPosts.filter((p) => (p.title || "").toLowerCase().includes(q) || (p.content || "").toLowerCase().includes(q)));
        });
      }
    } catch (err) {
      appContainer.innerHTML = `<div class="post-card-wrap"><p style="color:#f87171;">Error: ${escHtml(err.message)}</p></div>`;
    }
  }
  document.addEventListener("DOMContentLoaded", init);
})();
