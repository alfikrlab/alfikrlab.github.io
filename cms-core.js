// @ts-nocheck
(function () {
  const appContainer = document.getElementById("app-content");
  const heroSection = document.getElementById("hero-section");
  const searchInput = document.getElementById("search-input");
  if (!appContainer) return;

  let allPosts = [];

  function makeSlug(text, fallback) {
    if (!text) return fallback;
    return text.toLowerCase().replace(/[^a-z0-9\s-]/g, "").trim().replace(/\s+/g, "-").replace(/-+$/g, "").slice(0, 60) || fallback;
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
      btn.onclick = () => {
        const text = codeEl ? codeEl.innerText : pre.innerText;
        navigator.clipboard.writeText(text).then(() => {
          btn.textContent = "Tersalin ✓";
          btn.classList.add("copied");
          setTimeout(() => { btn.textContent = "Salin Kode"; btn.classList.remove("copied"); }, 2000);
        });
      };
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

  function renderPostList(posts) {
    if (heroSection) heroSection.style.display = "block";
    if (!Array.isArray(posts) || posts.length === 0) {
      appContainer.innerHTML = `<div class="post-content"><p>Belum ada catatan yang ditemukan.</p></div>`;
      return;
    }

    const sorted = [...posts].reverse();
    appContainer.innerHTML = sorted.map((post, idx) => {
      const postSlug = post.slug || makeSlug(post.title, "post-" + idx);
      const excerpt = extractCleanExcerpt(post);
      return `
        <article class="article-card">
          <div style="font-family: var(--font-mono); font-size: 0.78rem; color: var(--text-secondary); margin-bottom: 6px;">
            ${post.date || ""} ${post.tags ? `<span style="margin-left:8px; color:var(--accent);">#${post.tags}</span>` : ""}
          </div>
          <h2 style="margin: 0 0 10px; font-size: 1.28rem; line-height: 1.35;">
            <a href="?post=${encodeURIComponent(postSlug)}" style="color: var(--text-primary);">${post.title || "Tanpa Judul"}</a>
          </h2>
          <p style="color: var(--text-secondary); margin-bottom: 14px; font-size: 0.94rem;">${excerpt}</p>
          <a href="?post=${encodeURIComponent(postSlug)}" style="font-family: var(--font-mono); font-size: 0.84rem; font-weight: 500;">Baca catatan →</a>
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
      appContainer.innerHTML = `<div class="post-content"><p>Catatan tidak ditemukan.</p><p><a href="./">← Kembali ke daftar</a></p></div>`;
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

    const prevHtml = prevPost
      ? `<a href="?post=${encodeURIComponent(prevPost.slug || makeSlug(prevPost.title, "post-" + (index - 1)))}" style="font-size:0.85rem;">← ${prevPost.title}</a>`
      : `<span></span>`;
    const nextHtml = nextPost
      ? `<a href="?post=${encodeURIComponent(nextPost.slug || makeSlug(nextPost.title, "post-" + (index + 1)))}" style="font-size:0.85rem; text-align:right;">${nextPost.title} →</a>`
      : `<span></span>`;

    appContainer.innerHTML = `
      <div style="margin-bottom: 16px; display:flex; justify-content:space-between; align-items:center;">
        <a href="./" style="font-family: var(--font-mono); font-size: 0.85rem;">← Kembali ke daftar</a>
        <button type="button" id="btn-share-link" class="btn-copy-snippet">Salin Link</button>
      </div>
      <article class="post-content">
        <div style="font-family: var(--font-mono); font-size: 0.8rem; color: var(--text-secondary); margin-bottom: 12px; border-bottom: 1px solid var(--border-subtle); padding-bottom: 10px;">
          Dipublikasikan: ${post.date || "-"}
        </div>
        ${titleBlock}
        ${cleanContent}
      </article>
      <div style="display:flex; justify-content:space-between; gap:16px; margin-top:20px; padding-top:16px; border-top:1px solid var(--border-subtle);">
        ${prevHtml}
        ${nextHtml}
      </div>
    `;

    const shareBtn = document.getElementById("btn-share-link");
    if (shareBtn) {
      shareBtn.onclick = () => {
        navigator.clipboard.writeText(window.location.href).then(() => {
          shareBtn.textContent = "Link Tersalin ✓";
          shareBtn.classList.add("copied");
          setTimeout(() => { shareBtn.textContent = "Salin Link"; shareBtn.classList.remove("copied"); }, 2000);
        });
      };
    }

    enhanceCodeBlocks(appContainer);
    runEmbeddedScripts(appContainer);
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
      appContainer.innerHTML = `<div class="post-content"><p style="color:#f87171;">Error: ${err.message}</p></div>`;
    }
  }

  document.addEventListener("DOMContentLoaded", init);
})();
