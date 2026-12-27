// @ts-nocheck
(function () {
  const appContainer = document.getElementById("app-content");
  if (!appContainer) return;

  // Eksekusi ulang tag <script> yang ada di dalam konten artikel (agar Live Demo berjalan)
  function runEmbeddedScripts(container) {
    const scripts = container.querySelectorAll("script");
    scripts.forEach((oldScript) => {
      const newScript = document.createElement("script");
      Array.from(oldScript.attributes).forEach((attr) =>
        newScript.setAttribute(attr.name, attr.value)
      );
      newScript.textContent = oldScript.textContent;
      oldScript.parentNode.replaceChild(newScript, oldScript);
    });
  }

  // Ambil daftar artikel dari data/posts.json
  async function loadPosts() {
    try {
      const res = await fetch("./data/posts.json?t=" + Date.now());
      if (!res.ok) throw new Error("Gagal memuat data/posts.json");
      const posts = await res.json();

      const params = new URLSearchParams(window.location.search);
      const slug = params.get("post") || params.get("p");

      if (slug) {
        renderSinglePost(posts, slug);
      } else {
        renderPostList(posts);
      }
    } catch (err) {
      appContainer.innerHTML = `
        <div class="post-content">
          <p style="color: #f87171;">Gagal memuat artikel: ${err.message}</p>
        </div>`;
    }
  }

  // Tampilkan daftar semua artikel di halaman depan
  function renderPostList(posts) {
    if (!Array.isArray(posts) || posts.length === 0) {
      appContainer.innerHTML = `<div class="post-content"><p>Belum ada artikel yang dipublikasikan.</p></div>`;
      return;
    }

    // Urutkan terbaru di atas
    const sorted = [...posts].reverse();

    appContainer.innerHTML = sorted
      .map((post, idx) => {
        const postSlug = post.slug || "post-" + idx;
        const plainText = (post.content || "").replace(/<[^>]*>?/gm, "").trim();
        const excerpt = post.excerpt || plainText.slice(0, 150) + (plainText.length > 150 ? "..." : "");

        return `
          <article class="article-card">
            <div style="font-family: var(--font-mono); font-size: 0.8rem; color: var(--text-secondary); margin-bottom: 6px;">
              ${post.date || ""}
            </div>
            <h2 style="margin: 0 0 10px; font-size: 1.35rem;">
              <a href="?post=${encodeURIComponent(postSlug)}" style="color: var(--text-primary);">${post.title || "Tanpa Judul"}</a>
            </h2>
            <p style="color: var(--text-secondary); margin-bottom: 14px; font-size: 0.95rem;">${excerpt}</p>
            <a href="?post=${encodeURIComponent(postSlug)}" style="font-family: var(--font-mono); font-size: 0.85rem;">Baca catatan →</a>
          </article>
        `;
      })
      .join("");
  }

  // Tampilkan 1 artikel penuh saat diklik
  function renderSinglePost(posts, slug) {
    const post = posts.find((p, idx) => (p.slug || "post-" + idx) === slug);

    if (!post) {
      appContainer.innerHTML = `
        <div class="post-content">
          <p>Artikel tidak ditemukan.</p>
          <p><a href="./">← Kembali ke daftar eksperimen</a></p>
        </div>`;
      return;
    }

    document.title = `${post.title} — alfikr_lab`;

    appContainer.innerHTML = `
      <div style="margin-bottom: 16px;">
        <a href="./" style="font-family: var(--font-mono); font-size: 0.85rem;">← Kembali ke daftar</a>
      </div>
      <div class="post-content">
        <div style="font-family: var(--font-mono); font-size: 0.82rem; color: var(--text-secondary); margin-bottom: 8px;">
          Dipublikasikan: ${post.date || "-"}
        </div>
        ${post.content || ""}
      </div>
    `;

    runEmbeddedScripts(appContainer);
  }

  document.addEventListener("DOMContentLoaded", loadPosts);
})();
