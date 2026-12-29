// @ts-nocheck
(function () {
  const appContainer = document.getElementById("app-content");
  const heroSection = document.getElementById("hero-section");
  const searchInput = document.getElementById("search-input");
  const progressBar = document.getElementById("readProgress");
  const bttBtn = document.getElementById("labBttBtn");
  const staticNav = document.getElementById("static-pages-nav");
  if (!appContainer) return;

  let allItems = [], blogPosts = [], staticPages = [];

  function escHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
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
      btn.classList.add("copied");
      setTimeout(() => {
        btn.textContent = defaultText;
        btn.classList.remove("copied");
      }, 2000);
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

  function renderHeaderStaticNav(activePageSlug) {
    if (!staticNav) return;
    staticNav.innerHTML = staticPages.map((pg, idx) => {
      const slug = pg.slug || makeSlug(pg.title, "page-" + idx);
      const isActive = activePageSlug === slug ? "active" : "";
      return `<a href="?page=${encodeURIComponent(slug)}" class="${isActive}">${escHtml(pg.title)}</a>`;
    }).join("");
  }

  function extractCleanExcerpt(post) {
    if (post.excerpt) return escHtml(post.excerpt);
    let html = (post.content || "")
      .replace(/<style[\s\S]*?<\/style>/gi, "")
      .replace(/<script[\s\S]*?<\/script>/gi, "")
      .replace(/<h1[^>]*>[\s\S]*?<\/h1>/gi, "")
      .replace(/<div[^>]*class=["'][^"']*(?:meta|badge|tag|date)[^"']*["'][^>]*>[\s\S]*?<\/div>/gi, "");
    const pMatch = html.match(/<p[^>]*>([\s\S]*?)<\/p>/i);
    const rawText = (pMatch ? pMatch[1] : html).replace(/<[^>]*>?/gm, " ").replace(/\s+/g, " ").trim();
    const snippet = rawText.slice(0, 150) + (rawText.length > 150 ? "..." : "");
    return escHtml(snippet);
  }

  function calcReadMinutes(html) {
    const plain = (html || "").replace(/<[^>]*>?/gm, " ").trim();
    const words = plain ? plain.split(/\s+/).length : 0;
    return Math.max(1, Math.ceil(words / 200));
  }

  function filterByTag(tag) {
    const clean = tag.toLowerCase();
    const filtered = blogPosts.filter((p) => parseTags(p.tags).some((t) => t.toLowerCase() === clean));
    if (searchInput) searchInput.value = "";
    try { history.replaceState(null, "", "?tag=" + encodeURIComponent(tag)); } catch (e) {}
    renderPostList(filtered, tag);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

    function renderPostList(posts, activeTag) {
    renderHeaderStaticNav(null);
    if (heroSection) heroSection.style.display = "block";
    if (progressBar) progressBar.style.width = "0%";

    const banner = activeTag
      ? `<div class="filter-bar"><span>Topik: <strong style="color:var(--accent);">#${escHtml(activeTag)}</strong> (${posts.length} catatan)</span><button type="button" id="btn-clear-tag" class="nav-pill-btn" style="padding:4px 10px;font-size:0.75rem;">Semua</button></div>`
      : "";

    if (!Array.isArray(posts) || posts.length === 0) {
      appContainer.innerHTML = banner + `<div class="post-card-wrap"><p style="color: var(--text-muted);">Belum ada catatan yang ditemukan.</p></div>`;
    } else {
      const sorted = [...posts].reverse();
      appContainer.innerHTML = banner + sorted.map((post, idx) => {
        const postSlug = post.slug || makeSlug(post.title, "post-" + idx);
        const excerpt = extractCleanExcerpt(post);
        const tagsHtml = parseTags(post.tags).map((t) =>
          `<button type="button" class="tag-pill tag-pill-btn" data-tag="${escHtml(t)}">#${escHtml(t)}</button>`
        ).join("");
        return `
          <article class="article-card">
            <div class="card-meta">
              ${tagsHtml}
              ${post.date ? `<span>${escHtml(post.date)}</span>` : ""}
            </div>
            <h2 class="card-title">
              <a href="?post=${encodeURIComponent(postSlug)}">${escHtml(post.title || "Tanpa Judul")}</a>
            </h2>
            <p class="card-excerpt">${excerpt}</p>
            <a href="?post=${encodeURIComponent(postSlug)}" class="read-more-pill">Baca catatan ›</a>
          </article>
        `;
      }).join("");
    }

    appContainer.querySelectorAll(".tag-pill-btn").forEach((btn) => {
      btn.addEventListener("click", () => filterByTag(btn.getAttribute("data-tag")));
    });

    const clearBtn = document.getElementById("btn-clear-tag");
    if (clearBtn) {
      clearBtn.addEventListener("click", () => {
        try { history.replaceState(null, "", "./"); } catch (e) {}
        renderPostList(blogPosts);
      });
    }
  }

  function renderStaticPage(slug) {
    renderHeaderStaticNav(slug);
    if (heroSection) heroSection.style.display = "none";

    const page = staticPages.find(
      (p, idx) => (p.slug || makeSlug(p.title, "page-" + idx)) === slug
    );

    if (!page) {
      appContainer.innerHTML = `<div class="post-card-wrap"><p>Halaman tidak ditemukan.</p><p style="margin-top:12px;"><a href="./" class="read-more-pill">← Kembali ke beranda</a></p></div>`;
      return;
    }

    document.title = `${page.title} — alfikr_lab`;
    const cleanContent = (page.content || "").trim();
    const hasH1 = /<h1[^>]*>/i.test(cleanContent);
    const titleBlock = hasH1 ? "" : `<h1>${escHtml(page.title)}</h1>`;

    appContainer.innerHTML = `
      <div class="post-topbar">
        <a href="./" class="nav-pill-btn">‹ Beranda Lab</a>
        <button type="button" id="btn-share-link" class="nav-pill-btn">Salin Link</button>
      </div>
      <div class="post-card-wrap">
        <article class="post-content" id="labArticleBody">
          ${titleBlock}
          ${cleanContent}
        </article>
      </div>
    `;

    const shareBtn = document.getElementById("btn-share-link");
    if (shareBtn) {
      shareBtn.onclick = () => copyWithFeedback(window.location.href, shareBtn, "Salin Link", "Tersalin ✓");
    }

    enhanceCodeBlocks(appContainer);
    runEmbeddedScripts(appContainer);
  }

  function renderSinglePost(posts, slug) {
    renderHeaderStaticNav(null);
    if (heroSection) heroSection.style.display = "none";

    const index = posts.findIndex(
      (p, idx) => (p.slug || makeSlug(p.title, "post-" + idx)) === slug || ("post-" + idx) === slug
    );

    if (index === -1) {
      appContainer.innerHTML = `<div class="post-card-wrap"><p>Catatan tidak ditemukan.</p><p style="margin-top:12px;"><a href="./" class="read-more-pill">← Kembali ke daftar</a></p></div>`;
      return;
    }

    const post = posts[index];
    const prevPost = index > 0 ? posts[index - 1] : null;
    const nextPost = index < posts.length - 1 ? posts[index + 1] : null;

    document.title = `${post.title} — alfikr_lab`;

    let cleanContent = (post.content || "").trim()
      .replace(/^<article[^>]*class=["'][^"']*post-content[^"']*["'][^>]*>/i, "")
      .replace(/<\/article>\s*$/i, "");

    const hasH1 = /<h1[^>]*>/i.test(cleanContent);
    const titleBlock = hasH1 ? "" : `<h1>${escHtml(post.title)}</h1>`;
    const readMin = calcReadMinutes(cleanContent);
    const tagsHtml = parseTags(post.tags).map((t) =>
      `<a href="./?tag=${encodeURIComponent(t)}" class="tag-pill">#${escHtml(t)}</a>`
    ).join("");

    const prevHtml = prevPost
      ? `<a class="post-nav-card" href="?post=${encodeURIComponent(prevPost.slug || makeSlug(prevPost.title, "post-" + (index - 1)))}"><span class="post-nav-dir">‹ Sebelumnya</span><span>${escHtml(prevPost.title)}</span></a>`
      : `<div></div>`;
    const nextHtml = nextPost
      ? `<a class="post-nav-card is-next" href="?post=${encodeURIComponent(nextPost.slug || makeSlug(nextPost.title, "post-" + (index + 1)))}"><span class="post-nav-dir">Berikutnya ›</span><span>${escHtml(nextPost.title)}</span></a>`
      : `<div></div>`;

    appContainer.innerHTML = `
      <div class="post-topbar">
        <a href="./" class="nav-pill-btn">‹ Kembali ke daftar</a>
        <button type="button" id="btn-share-link" class="nav-pill-btn">Salin Link</button>
      </div>
      <div class="post-card-wrap">
        <div class="post-meta-bar">
          ${tagsHtml}
          <span>Dipublikasikan: ${escHtml(post.date || "-")}</span>
          <span>•</span>
          <span>Estimasi baca: ${readMin} mnt</span>
        </div>
        <div class="toc-box" id="labTocBox">
          <div class="toc-title">Daftar Isi</div>
          <ul class="toc-list" id="labTocList"></ul>
        </div>
        <article class="post-content" id="labArticleBody">
          ${titleBlock}
          ${cleanContent}
        </article>
      </div>
      ${(prevPost || nextPost) ? `<div class="post-nav-grid">${prevHtml}${nextHtml}</div>` : ""}
    `;

    const bodyEl = document.getElementById("labArticleBody");
    const tocBox = document.getElementById("labTocBox");
    const tocList = document.getElementById("labTocList");
    if (bodyEl && tocBox && tocList) {
      const headings = Array.from(bodyEl.querySelectorAll("h2, h3")).filter((h) => h.textContent.trim());
      if (headings.length >= 2) {
        headings.forEach((h, i) => {
          if (!h.id) h.id = "bagian-" + (i + 1);
          const li = document.createElement("li");
          if (h.tagName.toLowerCase() === "h3") li.className = "toc-h3";
          const a = document.createElement("a");
          a.href = "#" + h.id;
          a.textContent = h.textContent.trim();
          li.appendChild(a);
          tocList.appendChild(li);
        });
        tocBox.classList.add("has-toc");
      }
    }

    const shareBtn = document.getElementById("btn-share-link");
    if (shareBtn) {
      shareBtn.onclick = () => copyWithFeedback(window.location.href, shareBtn, "Salin Link", "Tersalin ✓");
    }

    enhanceCodeBlocks(appContainer);
    runEmbeddedScripts(appContainer);
  }

  window.addEventListener("scroll", () => {
    const top = window.scrollY || document.documentElement.scrollTop;
    if (bttBtn) bttBtn.classList.toggle("show", top > 300);
    if (progressBar && document.getElementById("labArticleBody")) {
      const h = document.documentElement.scrollHeight - document.documentElement.clientHeight;
      progressBar.style.width = h > 0 ? Math.min(100, (top / h) * 100) + "%" : "0%";
    }
  }, { passive: true });

  async function init() {
    try {
      const url = "." + String.fromCharCode(47) + "data" + String.fromCharCode(47) + "posts.json?t=" + Date.now();
      const res = await fetch(url);
      if (!res.ok) throw new Error("Gagal memuat data/posts.json");
      allItems = await res.json();

      staticPages = allItems.filter((item) => item.type === "page");
      blogPosts = allItems.filter((item) => item.type !== "page");

      const params = new URLSearchParams(window.location.search);
      const pageSlug = params.get("page");
      const postSlug = params.get("post") || params.get("p");
      const activeTag = params.get("tag");

      if (pageSlug) {
        renderStaticPage(pageSlug);
      } else if (postSlug) {
        renderSinglePost(blogPosts, postSlug);
      } else if (activeTag) {
        const clean = activeTag.toLowerCase();
        const filtered = blogPosts.filter((p) => parseTags(p.tags).some((t) => t.toLowerCase() === clean));
        renderPostList(filtered, activeTag);
      } else {
        renderPostList(blogPosts);
      }

      if (searchInput) {
        searchInput.addEventListener("input", (e) => {
          const q = e.target.value.toLowerCase().trim();
          const filtered = blogPosts.filter(
            (p) => (p.title || "").toLowerCase().includes(q) || (p.content || "").toLowerCase().includes(q) || (p.tags || "").toLowerCase().includes(q)
          );
          renderPostList(filtered);
        });
      }
    } catch (err) {
      appContainer.innerHTML = `<div class="post-card-wrap"><p style="color:#f87171;">Error: ${escHtml(err.message)}</p></div>`;
    }
  }

  document.addEventListener("DOMContentLoaded", init);
})();
