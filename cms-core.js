// @ts-nocheck
(function () {
  const appContainer = document.getElementById("app-content");
  const heroSection = document.getElementById("hero-section");
  const searchInput = document.getElementById("search-input");
  if (!appContainer) return;

  let allPosts = [];

  function makeSlug(text, fallback) {
    if (!text) return fallback;
    return text.toLowerCase().replace(/[^a-z0-9\s-]/g, "").trim().replace(/\s+/g, "-").slice(0, 60) || fallback;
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
          setTimeout(() => {
            btn.textContent = "Salin Kode";
            btn.classList.remove("copied");
          }, 2000);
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

  function renderPostList(posts) {
    if (heroSection) heroSection.style.display = "block";
    if (!Array.isArray(posts) || posts.length === 0) {
      appContainer.innerHTML = `<div class="post-content"><p>Belum ada catatan yang ditemukan.</p></div>`;
      return;
    }

    const sorted = [...posts].reverse();
    appContainer.innerHTML = sorted.map((post, idx) => {
      const postSlug = post.slug || makeSlug(post.title, "post-" + idx);
      const cleanText = (post.content || "")
        .replace(/<style[\s\S]*?<\/style>/gi, "")
        .replace(/<script[\s\S]*?<\/script>/gi, "")
        .replace(/<[^>]*>?/gm, " ")
        .replace(/\s+/g, " ")
        .trim();
      const excerpt = post.excerpt || cleanText.slice(0, 145) + (cleanText.length > 145 ? "..." : "");

      return `
        <article class="article-card">
          <div style="font-family: var(--font-mono); font-size: 0.78rem; color: var(--text-secondary); margin-bottom: 6px;">
            ${post.date || ""}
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

    const post = posts.find(
      (p, idx) => (p.slug || makeSlug(p.title, "post-" + idx)) === slug || ("post-" + idx) === slug
    );

    if (!post) {
      appContainer.innerHTML = `
        <div class="post-content">
          <p>Catatan tidak ditemukan.</p>
          <p><a href="./">← Kembali ke daftar</a></p>
        </div>`;
      return;
    }

    document.title = `${post.title} — alfikr_lab`;

    let cleanContent = (post.content || "").trim();
    cleanContent = cleanContent
      .replace(/^<article[^>]*class=["'][^"']*post-content[^"']*["'][^>]*>/i, "")
      .replace(/<\/article>\s*$/i, "");

    const hasH1 = /<h1[^>]*>/i.test(cleanContent);
    const titleBlock = hasH1 ? "" : `<h1>${post.title}</h1>`;

    appContainer.innerHTML = `
      <div style="margin-bottom: 16px;">
        <a href="./" style="font-family: var(--font-mono); font-size: 0.85rem;">← Kembali ke daftar</a>
      </div>
      <article class="post-content">
        <div style="font-family: var(--font-mono); font-size: 0.8rem; color: var(--text-secondary); margin-bottom: 12px; border-bottom: 1px solid var(--border-subtle); padding-bottom: 10px;">
          Dipublikasikan: ${post.date || "-"}
        </div>
        ${titleBlock}
        ${cleanContent}
      </article>
    `;

    enhanceCodeBlocks(appContainer);
    runEmbeddedScripts(appContainer);
  }

  async function init() {
    try {
      const res = await fetch("." + String.fromCharCode(47) + "data" + String.fromCharCode(47) + "posts.json?t=" + Date.now());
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
            (p) =>
              (p.title || "").toLowerCase().includes(q) ||
              (p.content || "").toLowerCase().includes(q)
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
