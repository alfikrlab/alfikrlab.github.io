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
  let currentSiteName = "Alfikr|Lab";
  const defaultPageTitle = document.title;

  function escHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function isSafeUrl(url) {
    const val = String(url || "").trim();
    if (!val) return false;
    return /^(https?:\/\/|\/|\.\/)/i.test(val);
  }

  function makeSlug(text, fallback) {
    if (!text) return fallback;
    return (
      text
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, "")
        .trim()
        .replace(/\s+/g, "-")
        .slice(0, 60)
        .replace(/^-+|-+$/g, "") || fallback
    );
  }

  function parseTags(tagStr) {
    return String(tagStr || "")
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);
  }

  function stripHtml(html) {
    const doc = new DOMParser().parseFromString(String(html || ""), "text/html");
    return (doc.body.textContent || "").replace(/\s+/g, " ").trim();
  }

  function setAccentVars(hex) {
    if (!/^#[0-9a-fA-F]{6}$/.test(String(hex || ""))) return;
    document.documentElement.style.setProperty("--accent", hex);
    document.documentElement.style.setProperty("--accent-soft", hex + "24");
  }

  function setActiveNav(activeId) {
    ["bnav-home", "bnav-tags", "bnav-pages", "bnav-search", "bnav-theme"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.classList.toggle("active", id === activeId);
    });
  }

  function fallbackCopy(text, done) {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try {
      if (document.execCommand("copy")) done();
    } catch (e) {}
    document.body.removeChild(ta);
  }

  function copyWithFeedback(text, btn, defaultText, okText) {
    const done = () => {
      btn.textContent = okText;
      setTimeout(() => { btn.textContent = defaultText; }, 2000);
    };
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(done).catch(() => fallbackCopy(text, done));
    } else {
      fallbackCopy(text, done);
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
        const m = codeEl.className.match(/language-([a-z0-9_-]+)/i);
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
    if (!cfg || typeof cfg !== "object") return;
    if (!localStorage.getItem("lab_accent") && cfg.accentColor) {
      setAccentVars(cfg.accentColor);
    }
    if (!localStorage.getItem("lab_theme") && cfg.defaultTheme) {
      document.documentElement.setAttribute("data-theme", cfg.defaultTheme);
      const tc = document.getElementById("lab-theme-color");
      if (tc) tc.setAttribute("content", cfg.defaultTheme === "light" ? "#e6ebf2" : "#131519");
    }
    const hdrName = document.getElementById("hdr-sitename");
    if (cfg.siteName) {
      currentSiteName = cfg.siteName;
      if (hdrName) hdrName.textContent = cfg.siteName;
    }
    const profAuthor = document.getElementById("prof-author");
    if (profAuthor && cfg.authorName) profAuthor.textContent = cfg.authorName;
    const profRole = document.getElementById("prof-role");
    if (profRole && cfg.authorRole) profRole.textContent = cfg.authorRole;
    const profBio = document.getElementById("prof-bio");
    if (profBio && cfg.authorBio) profBio.textContent = cfg.authorBio;
    const profVer = document.getElementById("prof-verified");
    if (profVer) profVer.style.display = cfg.verified === false ? "none" : "inline-flex";

    const profAv = document.getElementById("prof-avatar");
    if (profAv && isSafeUrl(cfg.avatarUrl)) {
      profAv.innerHTML = `<img src="${escHtml(cfg.avatarUrl)}" alt="Avatar" />`;
    }
    const profCov = document.getElementById("prof-cover");
    if (profCov && isSafeUrl(cfg.coverUrl)) {
      profCov.style.backgroundImage = `url("${escHtml(cfg.coverUrl)}")`;
    }
  }

  window.closeLabSheet = function () {
    if (sheetBackdrop) sheetBackdrop.classList.remove("open");
    if (floatingSheet) floatingSheet.classList.remove("open");
  };

  window.openLabSheet = function (type) {
    if (!sheetBody || !sheetTitle) return;
    if (type === "pages") {
      setActiveNav("bnav-pages");
      sheetTitle.textContent = "Halaman & Menu Utama";
      const pageBtns = staticPages.map((pg, idx) => {
        const slug = pg.slug || makeSlug(pg.title, "page-" + idx);
        return `<a href="?page=${encodeURIComponent(slug)}" class="sheet-item">📄 ${escHtml(pg.title)}</a>`;
      }).join("");
      sheetBody.innerHTML = `<div class="sheet-grid">${pageBtns}<a href="./" class="sheet-item">🏠 Beranda Lab</a></div>`;
    } else if (type === "tags") {
      setActiveNav("bnav-tags");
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
    closeLabSheet();
    setActiveNav("bnav-search");
    if (heroSection) heroSection.style.display = "block";
    if (searchDrawer) {
      const opened = searchDrawer.classList.toggle("open");
      if (opened && searchInput) searchInput.focus();
      if (!opened) setActiveNav("bnav-home");
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  window.goLabHome = function () {
    closeLabSheet();
    setActiveNav("bnav-home");
    if (searchInput) searchInput.value = "";
    try { history.replaceState(null, "", "./"); } catch (e) {}
    renderPostList(blogPosts);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  function extractCleanExcerpt(post) {
    if (post.excerpt) return escHtml(post.excerpt);
    const cleaned = String(post.content || "")
      .replace(/<style[\s\S]*?<\/style>/gi, "")
      .replace(/<script[\s\S]*?<\/script>/gi, "")
      .replace(/<h1[^>]*>[\s\S]*?<\/h1>/gi, "");
    const doc = new DOMParser().parseFromString(cleaned, "text/html");
    const firstP = doc.body.querySelector("p");
    const rawText = ((firstP ? firstP.textContent : doc.body.textContent) || "").replace(/\s+/g, " ").trim();
    const snippet = rawText.slice(0, 145) + (rawText.length > 145 ? "..." : "");
    return escHtml(snippet);
  }

  function renderPostList(posts, activeTag) {
    document.title = defaultPageTitle;
    if (heroSection) heroSection.style.display = "block";
    const banner = activeTag
      ? `<div class="filter-bar"><span>Topik: <strong style="color:var(--accent);">#${escHtml(activeTag)}</strong></span><a href="./" class="pill-mini">Semua</a></div>`
      : "";
    if (!posts.length) {
      appContainer.innerHTML = banner + `<div class="post-card-wrap"><p style="color:var(--text-muted);">Belum ada catatan yang cocok.</p></div>`;
      return;
    }

    const mapped = posts.map((post) => {
      const origIdx = blogPosts.indexOf(post);
      return { post, origIdx: origIdx >= 0 ? origIdx : 0 };
    }).reverse();

    appContainer.innerHTML = banner + mapped.map(({ post, origIdx }) => {
      const slug = post.slug || makeSlug(post.title, "post-" + origIdx);
      const tagsHtml = parseTags(post.tags).map((t) => `<a href="?tag=${encodeURIComponent(t)}" class="tag-pill">#${escHtml(t)}</a>`).join("");
      return `<article class="article-card"><div class="card-meta">${tagsHtml}<span>${escHtml(post.date || "")}</span></div><h2 class="card-title"><a href="?post=${encodeURIComponent(slug)}">${escHtml(post.title)}</a></h2><p class="card-excerpt">${extractCleanExcerpt(post)}</p><a href="?post=${encodeURIComponent(slug)}" class="read-more-pill">Baca catatan ›</a></article>`;
    }).join("");
  }

  function renderStaticPage(slug) {
    setActiveNav("bnav-pages");
    if (heroSection) heroSection.style.display = "none";
    const page = staticPages.find((p, idx) => (p.slug || makeSlug(p.title, "page-" + idx)) === slug);
    if (!page) {
      appContainer.innerHTML = `<div class="post-card-wrap"><p>Halaman tidak ditemukan.</p><p style="margin-top:12px;"><a href="./" class="read-more-pill">← Beranda</a></p></div>`;
      return;
    }
    document.title = `${page.title} — ${currentSiteName}`;
    const hasH1 = /<h1[^>]*>/i.test(page.content || "");
    appContainer.innerHTML = `<div class="post-topbar"><a href="./" class="nav-pill-btn">‹ Beranda Lab</a><button type="button" id="btn-share-link" class="nav-pill-btn">Salin Link</button></div><div class="post-card-wrap"><article class="post-content" id="labArticleBody">${hasH1 ? "" : `<h1>${escHtml(page.title)}</h1>`}${page.content || ""}</article></div>`;
    const shareBtn = document.getElementById("btn-share-link");
    if (shareBtn) shareBtn.onclick = () => copyWithFeedback(window.location.href, shareBtn, "Salin Link", "Tersalin ✓");
    enhanceCodeBlocks(appContainer);
    runEmbeddedScripts(appContainer);
  }

  function renderSinglePost(posts, slug) {
    setActiveNav("bnav-home");
    if (heroSection) heroSection.style.display = "none";
    const index = posts.findIndex((p, idx) => (p.slug || makeSlug(p.title, "post-" + idx)) === slug);
    if (index === -1) {
      appContainer.innerHTML = `<div class="post-card-wrap"><p>Catatan tidak ditemukan.</p><p style="margin-top:12px;"><a href="./" class="read-more-pill">← Beranda</a></p></div>`;
      return;
    }
    const post = posts[index];
    const prevPost = index > 0 ? posts[index - 1] : null;
    const nextPost = index < posts.length - 1 ? posts[index + 1] : null;
    document.title = `${post.title} — ${currentSiteName}`;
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
      if (!postsRes.ok) throw new Error("Gagal memuat data catatan (" + postsRes.status + ")");
      if (setRes && setRes.ok) applySettings(await setRes.json());
      const parsed = await postsRes.json();
      allItems = Array.isArray(parsed) ? parsed : [];
      staticPages = allItems.filter((i) => i.type === "page");
      blogPosts = allItems.filter((i) => i.type !== "page");

      const params = new URLSearchParams(window.location.search);
      const pathMatch = window.location.pathname.match(/^\/(post|page)\/([^/]+)\/?$/);
      const routePage = params.get("page") || (pathMatch && pathMatch[1] === "page" ? decodeURIComponent(pathMatch[2]) : "");
      const routePost = params.get("post") || (pathMatch && pathMatch[1] === "post" ? decodeURIComponent(pathMatch[2]) : "");
      if (routePage) renderStaticPage(routePage);
      else if (routePost) renderSinglePost(blogPosts, routePost);
      else if (params.get("tag")) {
        setActiveNav("bnav-tags");
        const tag = params.get("tag");
        renderPostList(
          blogPosts.filter((p) => parseTags(p.tags).some((t) => t.toLowerCase() === tag.toLowerCase())),
          tag
        );
      } else {
        setActiveNav("bnav-home");
        renderPostList(blogPosts);
      }

      if (searchInput) {
        searchInput.addEventListener("input", (e) => {
          const q = e.target.value.toLowerCase().trim();
          if (!q) {
            renderPostList(blogPosts);
            return;
          }
          renderPostList(
            blogPosts.filter((p) => {
              const title = (p.title || "").toLowerCase();
              const tags = (p.tags || "").toLowerCase();
              const excerpt = (p.excerpt || "").toLowerCase();
              const text = stripHtml(p.content).toLowerCase();
              return title.includes(q) || tags.includes(q) || excerpt.includes(q) || text.includes(q);
            })
          );
        });
      }
    } catch (err) {
      appContainer.innerHTML = `<div class="post-card-wrap"><p style="color:#f87171;">Error: ${escHtml(err.message)}</p></div>`;
    }
  }
  document.addEventListener("DOMContentLoaded", init);
})();