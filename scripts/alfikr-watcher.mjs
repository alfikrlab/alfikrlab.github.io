import fs from 'fs';

const GROQ_KEYS = (process.env.GROQ_API_KEYS || '').split(',').map(s => s.trim()).filter(Boolean);
const GEMINI_KEY = (process.env.GEMINI_API_KEY || '').trim();
const BLOG_URL = (process.env.BLOG_URL || 'https://alfikr.my.id').replace(/\/$/, '');
const BLOGGER_BRIDGE_URL = (process.env.BLOGGER_BRIDGE_URL || '').trim();
const BLOGGER_BRIDGE_SECRET = (process.env.BLOGGER_BRIDGE_SECRET || '').trim();
const BLOG_NICHE = process.env.BLOG_NICHE || 'Teknologi, AI, Blogging, dan Produktivitas Digital';

const GROQ_ENDPOINT = 'https://api.groq.com/openai/v1/chat/completions';
const GROQ_MODELS = ['openai/gpt-oss-120b', 'openai/gpt-oss-20b', 'qwen/qwen3.8-27b'];
const GEMINI_ENDPOINT = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent';
const JINA_SEARCH_BASE = 'https://r.jina.ai/https://html.duckduckgo.com/html/?q=';

const POSTS_FILE = 'data/posts.json';
const LOG_FILE = 'data/watcher-log.json';

function loadJson(path, fallback) {
  try {
    return fs.existsSync(path) ? JSON.parse(fs.readFileSync(path, 'utf8')) : fallback;
  } catch {
    return fallback;
  }
}

function saveJson(path, data) {
  fs.mkdirSync('data', { recursive: true });
  fs.writeFileSync(path, JSON.stringify(data, null, 2), 'utf8');
}

function parseAiJson(rawText) {
  const cleaned = String(rawText || '')
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  return JSON.parse(cleaned);
}

async function askAiWithFailover(systemPrompt, userPrompt) {
  for (const key of GROQ_KEYS) {
    for (const model of GROQ_MODELS) {
      try {
        const res = await fetch(GROQ_ENDPOINT, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${key}`
          },
          body: JSON.stringify({
            model,
            response_format: { type: 'json_object' },
            messages: [
              { role: 'system', content: systemPrompt },
              { role: 'user', content: userPrompt }
            ],
            temperature: 0.7
          })
        });
        if (res.ok) {
          const data = await res.json();
          const content = data.choices?.[0]?.message?.content || '';
          if (content.trim()) { console.log("[32m[AMAN] Groq ("+model+") oke[0m"); return content; }
        } else {
          const errText = await res.text().catch(() => '');
          console.warn(`Groq (${model}) HTTP ${res.status}:`, errText.slice(0, 200));
        }
      } catch (e) {
        console.warn(`Groq (${model}) gagal, lanjut:`, e.message);
      }
    }
  }

  if (GEMINI_KEY) { console.log("[33m[GESER] Groq limit, pindah ke Gemini...[0m");
    const res = await fetch(`${GEMINI_ENDPOINT}?key=${encodeURIComponent(GEMINI_KEY)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
        generationConfig: {
          
          responseMimeType: 'application/json'
        }
      })
    });
    if (res.ok) {
      const data = await res.json();
      const text = data.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('') || '';
      if (text.trim()) { console.log("[32m[AMAN] Gemini 3.5 Flash-Lite oke[0m"); return text; }
    } else {
      const errText = await res.text().catch(() => '');
      console.warn(`Gemini HTTP ${res.status}:`, errText.slice(0, 200));
    }
  }

  console.log("[31m[HABIS] Yah, semua API key habis! Reset 15.00 WIB[0m"); throw new Error("Yah, semua API key habis! Reset 15.00 WIB");
}

async function main() {
  const posts = loadJson(POSTS_FILE, []);
  const logs = loadJson(LOG_FILE, []);

  // 1. Audit Kesehatan Domain Blog
  let health = { ok: false, status: 0 };
  try {
    const start = Date.now();
    const res = await fetch(BLOG_URL);
    health = { ok: res.ok, status: res.status, latencyMs: Date.now() - start };
  } catch (e) {
    health = { ok: false, error: e.message };
  }

  // 2. Riset Tren Web Real-Time
  const existingTitles = posts.slice(-40).map(p => p.title).filter(Boolean).join(' | ');
  const trendRaw = await fetch(JINA_SEARCH_BASE + encodeURIComponent(BLOG_NICHE + ' terbaru'))
    .then(r => (r.ok ? r.text() : ''))
    .catch(() => '');

  // 3. Susun 1 DRAF Berkualitas (Aman AdSense — Selalu Draft untuk Review Manusia)
  const sysPrompt = `Kamu adalah Editor Senior AlfikrWorks yang mematuhi pedoman Google Helpful Content & AdSense.
Buat 1 draf artikel mendalam, informatif, orisinal, bebas clickbait, dan bebas klise AI dalam JSON valid:
- "title": Judul artikel SEO menarik (maks 70 karakter, JANGAN mirip judul lama).
- "slug": slug-url-bersih-huruf-kecil.
- "labels": array maksimal 3 kategori/label.
- "htmlContent": Isi artikel 700-900 kata dalam HTML bersih (<h2>, <h3>, <p>, <ul>, <li>, <strong>), sertakan catatan "[CATATAN EDITOR: Tambahkan opini atau contoh nyata di sini sebelum publish]" agar mudah dilengkapi sentuhan manusia.
- "fbPromoDraft": Draf caption Facebook edukatif yang natural (tanpa spam link).`;

  const aiText = await askAiWithFailover(
    sysPrompt,
    `Niche Blog: ${BLOG_NICHE}\nJudul lama (dilarang duplikat): ${existingTitles || 'Belum ada'}\nReferensi tren:\n${trendRaw.slice(0, 4500)}`
  );
  const draft = parseAiJson(aiText);

  if (!draft || !draft.title || !draft.htmlContent) {
    throw new Error('Output JSON AI tidak lengkap (title/htmlContent kosong).');
  }

  let bloggerDraftId = '';
  if (BLOGGER_BRIDGE_URL) {
    const blogRes = await fetch(BLOGGER_BRIDGE_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        secret: BLOGGER_BRIDGE_SECRET,
        action: 'publish_post',
        title: draft.title,
        content: draft.htmlContent,
        labels: Array.isArray(draft.labels) ? draft.labels.slice(0, 3) : [],
        isDraft: true
      })
    });
    if (!blogRes.ok) {
      throw new Error(`Blogger Bridge HTTP ${blogRes.status}`);
    }
    const blogData = await blogRes.json();
    if (blogData.ok) bloggerDraftId = blogData.postId || '';
  }

  posts.push({
    title: draft.title,
    slug: draft.slug,
    status: 'DRAFT_MENUNGGU_ACC',
    bloggerDraftId,
    fbPromoDraft: draft.fbPromoDraft || '',
    createdAt: new Date().toISOString()
  });
  saveJson(POSTS_FILE, posts);

  logs.unshift({
    timestamp: new Date().toISOString(),
    domainHealth: health,
    draftCreated: draft.title,
    bloggerDraftId,
    fbPromoDraft: draft.fbPromoDraft || '',
    note: 'Tersimpan sebagai DRAFT di Blogger. Review manusia sebelum publish.'
  });
  saveJson(LOG_FILE, logs.slice(0, 30));
  console.log('Siklus Pengawas Aman Selesai:', JSON.stringify(logs[0], null, 2));
}

main().catch(err => {
  console.error('Error Watcher:', err);
  process.exit(1);
});