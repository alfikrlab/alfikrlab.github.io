// @ts-nocheck
(function () {
  const appContainer = document.getElementById("app-content");
  const heroSection = document.getElementById("hero-section");
  const searchInput = document.getElementById("search-input");
  const progressBar = document.getElementById("readProgress");
  if (!appContainer) return;

  let allPosts = [];

  function makeSlug(text, fallback) {
    if (!text) return fallback;
    return text.toLowerCase().replace(/[^a-z0-9\s-]/g, "").trim().replace(/\s+/g, "-").replace(/-+$/g, "").slice(0, 60) || fallback;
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

  function extractCleanExcerpt(post) {
    if (post.excerpt) return post.excerpt;
    let html = (post.content || "")
      .replace(/<style[\s\S]*?<\/style>/gi, "")
      .replace(/<script[\s\S]*?<\/script>/gi, "")
      .replace(/<h1[^>]*>[\s\S]*?<\/h1>/gi, "")
      .replace(/<div[^>]*class=["'][^"']*(?:meta|badge|tag|date)[^"']*["'][^>]*>[\s\S]*?<\/div>/gi, "");
    const pMatch = html.match(/<p[^>]*>([\s\S]*?)<\/p>/i);
    const rawText = (pMatch ? pMatch[1] : html).replace(/<[^>]*>?/gm, " ").replace(/\s+/g, " ").trim();
    return rawText.slice(0, 150) + (rawText.length > 150 ? "..." : "");
  }

  function calcReadMinutes(html) {
    const plain = (html || "").replace(/<[^>]*>?/gm, " ").trim();
    const words = plain ? plain.split(/\s+/).length : 0;
    return Math.max(1, Math.ceil(words / 200));
  }

  function renderPostList(posts) {
    if (heroSection) heroSection.style.display = "block";
    if (progressBar) progressBar.style.width = "0%";

    if (!Array.isArray(posts) || posts.length === 0) {
      appContainer.innerHTML = `<div class="post-card-wrap"><p style="color: var(--text-muted);">Belum ada catatan yang ditemukan.</p></div>`;
      return;
    }

    const sorted = [...posts].reverse();
    appContainer.innerHTML = sorted.map((post, idx) => {
      const postSlug = post.slug || makeSlug(post.title, "post-" + idx);
      const excerpt = extractCleanExcerpt(post);
      return `
        <article class="article-card">
          <div class="card-meta">
            ${post.tags ? `<span class="tag-pill">#${post.tags}</span>` : ""}
            ${post.date ? `<span>${post.date}</span>` : ""}
          </div>
          <h2 class="card-title">
            <a href="?post=${encodeURIComponent(postSlug)}">${post.title || "Tanpa Judul"}</a>
          </h2>
          <p class="card-excerpt">${excerpt}</p>
          <a href="?post=${encodeURIComponent(postSlug)}" class="read-more-pill">Baca catatan ›</a>
        </article>
      `;
    }).join("");
  }

  function renderSinglePost(posts, slug) {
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
    const titleBlock = hasH1 ? "" : `<h1>${post.title}</h1>`;
    const readMin = calcReadMinutes(cleanContent);

    const prevHtml = prevPost
      ? `<a class="post-nav-card" href="?post=${encodeURIComponent(prevPost.slug || makeSlug(prevPost.title, "post-" + (index - 1)))}"><span class="post-nav-dir">‹ Sebelumnya</span><span>${prevPost.title}</span></a>`
      : `<div></div>`;
    const nextHtml = nextPost
      ? `<a class="post-nav-card is-next" href="?post=${encodeURIComponent(nextPost.slug || makeSlug(nextPost.title, "post-" + (index + 1)))}"><span class="post-nav-dir">Berikutnya ›</span><span>${nextPost.title}</span></a>`
      : `<div></div>`;

    appContainer.innerHTML = `
      <div class="post-topbar">
        <a href="./" class="nav-pill-btn">‹ Kembali ke daftar</a>
        <button type="button" id="btn-share-link" class="nav-pill-btn">Salin Link</button>
      </div>
      <div class="post-card-wrap">
        <div class="post-meta-bar">
          ${post.tags ? `<span class="tag-pill">#${post.tags}</span>` : ""}
          <span>Dipublikasikan: ${post.date || "-"}</span>
          <span>•</span>
          <span>Estimasi baca: ${readMin} mnt</span>
        </div>
        <article class="post-content">
          ${titleBlock}
          ${cleanContent}
        </article>
      </div>
      ${(prevPost || nextPost) ? `<div class="post-nav-grid">${prevHtml}${nextHtml}</div>` : ""}
    `;

    const shareBtn = document.getElementById("btn-share-link");
    if (shareBtn) {
      shareBtn.onclick = () => copyWithFeedback(window.location.href, shareBtn, "Salin Link", "Tersalin ✓");
    }

    enhanceCodeBlocks(appContainer);
    runEmbeddedScripts(appContainer);

    window.addEventListener("scroll", () => {
      if (!progressBar) return;
      const top = window.scrollY || document.documentElement.scrollTop;
      const h = document.documentElement.scrollHeight - document.documentElement.clientHeight;
      progressBar.style.width = h > 0 ? Math.min(100, (top / h) * 100) + "%" : "0%";
    }, { passive: true });
  }

  async function init() {
    try {
      const url = "." + String.fromCharCode(47) + "data" + String.fromCharCode(47) + "posts.json?t=" + Date.now();
      const res = await fetch(url);
      if (!res.ok) throw new Error("Gagal memuat data/posts.json");
      allPosts = await res.json();

      const params = new URLSearchParams(window.location.search);
      const slug = params.get("post") || params.get("p");

      if (slug) {
        renderSinglePost(allPosts, slug);
      } else {
        renderPostList(allPosts);
      }

      if (searchInput) {
        searchInput.addEventListener("input", (e) => {
          const q = e.target.value.toLowerCase().trim();
          const filtered = allPosts.filter(
            (p) => (p.title || "").toLowerCase().includes(q) || (p.content || "").toLowerCase().includes(q) || (p.tags || "").toLowerCase().includes(q)
          );
          renderPostList(filtered);
        });
      }
    } catch (err) {
      appContainer.innerHTML = `<div class="post-card-wrap"><p style="color:#f87171;">Error: ${err.message}</p></div>`;
    }
  }

  document.addEventListener("DOMContentLoaded", init);
})();
