// Comment server for Luke's two blogs, Print Lab and photography. Runs on Cloudflare Workers (free plan)
// with a D1 database bound as DB. See README.md in this folder.
//
// Settings:
//   DB              D1 database binding
//   MOD_PASSWORD    secret, at least 12 characters, used to sign in at /moderate
//   ALLOWED_ORIGIN  the Print Lab blog's address, https://print.studiograham.net
//   PHOTO_ORIGIN    the photography site's address, https://www.studiograham.net
//   SERVER_URL      this server's own address, for the link in alert emails
//   RESEND_API_KEY  secret, optional: a resend.com key that sends the alert emails
//   NOTIFY_EMAIL    secret, optional: where alerts go. With Resend's shared sender
//                   this must be the address of the Resend account itself

const MAX_NAME = 40;
const MAX_BODY = 2000;
const MAX_REQUEST = 20000;      // bytes, before parsing
const POSTS_PER_HOUR = 5;       // per visitor
const LOGINS_PER_HOUR = 10;     // wrong passwords per visitor
const MAX_WAITING = 300;        // stop accepting when this many are waiting
const SESSION_DAYS = 90;
const HOUR = 3600e3;
const DAY = 24 * HOUR;
const ALERT_GAP = 55 * 60e3;    // at most about one alert email an hour

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS comments (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     post TEXT NOT NULL,
     name TEXT NOT NULL,
     body TEXT NOT NULL,
     reply TEXT NOT NULL DEFAULT '',
     status TEXT NOT NULL DEFAULT 'waiting',
     created INTEGER NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS comments_by_status ON comments (status, post, created)`,
  // Rate limiting only. Holds a scrambled visitor code, never an IP address,
  // and is wiped daily along with the salt that made it.
  `CREATE TABLE IF NOT EXISTS hits (who TEXT NOT NULL, kind TEXT NOT NULL, at INTEGER NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS hits_by_who ON hits (who, kind, at)`,
  `CREATE TABLE IF NOT EXISTS salts (day TEXT PRIMARY KEY, salt TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, expires INTEGER NOT NULL)`,
  // One row: when the last alert was tried, the newest comment it covered, and any error.
  `CREATE TABLE IF NOT EXISTS alerts (id INTEGER PRIMARY KEY CHECK (id = 1), tried INTEGER NOT NULL, seen INTEGER NOT NULL, error TEXT NOT NULL DEFAULT '')`,
  `INSERT OR IGNORE INTO alerts (id, tried, seen) VALUES (1, 0, 0)`,
];

let ready;
function prepare(db) {
  ready ??= db.batch(SCHEMA.map((sql) => db.prepare(sql))).catch((e) => {
    ready = undefined;
    throw e;
  });
  return ready;
}

const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
const sha256 = async (text) => hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)));
const random = () => hex(crypto.getRandomValues(new Uint8Array(32)));
const today = () => new Date().toISOString().slice(0, 10);

class Problem extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
      ...headers,
    },
  });
}

async function readJson(request) {
  if (!(request.headers.get("content-type") || "").startsWith("application/json")) {
    throw new Problem(415, "Expected JSON.");
  }
  const text = await request.text();
  if (text.length > MAX_REQUEST) throw new Problem(413, "That comment is too long.");
  try {
    const data = JSON.parse(text);
    if (data && typeof data === "object") return data;
  } catch {}
  throw new Problem(400, "That didn't arrive properly. Please try again.");
}

// Tidy text: drop control and text-direction characters, trim, limit blank lines.
function clean(value, { lines = false } = {}) {
  let s = typeof value === "string" ? value.normalize("NFC").replace(/\r\n?/g, "\n") : "";
  s = s.replace(/[\u0000-\u0009\u000b-\u001f\u007f-\u009f\u200b\u200e\u200f\u202a-\u202e\u2060\u2066-\u2069\ufeff]/g, " ");
  s = lines ? s.replace(/\n{3,}/g, "\n\n") : s.replace(/\s+/g, " ");
  return s.trim();
}

// A post is known by its path: /blog/name/ is photography, /name/ is Print Lab.
const PHOTO = /^\/blog\/[a-z0-9-]{1,100}\/$/;
const siteOf = (post, env) => (PHOTO.test(post) ? env.PHOTO_ORIGIN : env.ALLOWED_ORIGIN);

function cleanPost(value) {
  if (typeof value !== "string" || !(PHOTO.test(value) || /^\/[a-z0-9-]{1,100}\/$/.test(value))) {
    throw new Problem(400, "Unknown post.");
  }
  return value;
}

// A code for "the same visitor today". The salt changes daily and old ones are
// deleted, so it can't be traced back or followed from day to day.
async function visitor(request, db) {
  const day = today();
  await db.prepare("INSERT OR IGNORE INTO salts (day, salt) VALUES (?, ?)").bind(day, random()).run();
  const { salt } = await db.prepare("SELECT salt FROM salts WHERE day = ?").bind(day).first();
  return sha256(salt + (request.headers.get("cf-connecting-ip") || "unknown"));
}

async function countHits(db, who, kind) {
  return db.prepare("SELECT COUNT(*) AS n FROM hits WHERE who = ? AND kind = ? AND at > ?")
    .bind(who, kind, Date.now() - HOUR).first("n");
}

const addHit = (db, who, kind) =>
  db.prepare("INSERT INTO hits (who, kind, at) VALUES (?, ?, ?)").bind(who, kind, Date.now()).run();

async function tidyUp(db) {
  await db.batch([
    db.prepare("DELETE FROM hits WHERE at < ?").bind(Date.now() - HOUR),
    db.prepare("DELETE FROM salts WHERE day <> ?").bind(today()),
    db.prepare("DELETE FROM sessions WHERE expires < ?").bind(Date.now()),
  ]);
}

// ---------- Email alerts ----------

// Emails Luke about comments no alert has covered yet. The first goes straight
// away. More within the hour are held for the hourly run, so a burst of spam
// means one email, not hundreds. Only counts are sent, never names or comments.
async function alertLuke(env) {
  if (!env.RESEND_API_KEY || !env.NOTIFY_EMAIL) return;
  const db = env.DB;
  const { results } = await db.prepare(
    "SELECT id, post FROM comments WHERE status = 'waiting' AND id > (SELECT seen FROM alerts) ORDER BY id"
  ).all();
  if (!results.length) return;

  // Only one request can claim the slot, even if several arrive together.
  const now = Date.now();
  const claim = await db.prepare("UPDATE alerts SET tried = ? WHERE tried < ?").bind(now, now - ALERT_GAP).run();
  if (!claim.meta.changes) return;

  const photo = results.filter((c) => PHOTO.test(c.post)).length;
  const count = (n, blog) => (n ? [`${n} on ${blog}`] : []);
  const total = results.length === 1 ? "1 new comment" : `${results.length} new comments`;
  let error = "";
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, "content-type": "application/json" },
      body: JSON.stringify({
        from: "Blog comments <onboarding@resend.dev>",
        to: [env.NOTIFY_EMAIL],
        subject: `${total} waiting for you`,
        text: `${total}: ${[...count(results.length - photo, "Print Lab"), ...count(photo, "Photography")].join(", ")}.\n\nRead, publish or delete:\n${env.SERVER_URL}/moderate\n`,
      }),
    });
    if (!res.ok) error = `Resend answered ${res.status}`;
  } catch {
    error = "Couldn't reach Resend";
  }
  // After a failure "seen" stays put, so the hourly run tries again.
  await db.prepare("UPDATE alerts SET error = ?, seen = ?").bind(error, error ? results[0].id - 1 : results.at(-1).id).run();
  if (error) console.error(error);
}

// ---------- Public ----------

async function listPublic(url, db, cors) {
  const post = cleanPost(url.searchParams.get("post"));
  const { results } = await db.prepare(
    "SELECT id, name, body, reply, created FROM comments WHERE status = 'published' AND post = ? ORDER BY created LIMIT 500"
  ).bind(post).all();
  return json({ comments: results }, 200, cors);
}

async function addComment(request, env) {
  const db = env.DB;
  const data = await readJson(request);
  const post = cleanPost(data.post);
  if (request.headers.get("origin") !== siteOf(post, env)) throw new Problem(403, "Wrong origin.");
  const name = clean(data.name);
  const body = clean(data.body, { lines: true });

  // "website" is a hidden box people never see. Only bots fill it in.
  if (data.website) return;

  if (!name) throw new Problem(400, "Please add a name. A nickname is fine.");
  if (name.length > MAX_NAME) throw new Problem(400, `Please keep the name under ${MAX_NAME} characters.`);
  if (!body) throw new Problem(400, "Please write a comment first.");
  if (body.length > MAX_BODY) throw new Problem(400, `Please keep it under ${MAX_BODY} characters.`);
  if ((body.match(/https?:\/\/|www\./gi) || []).length > 1 || /https?:|www\./i.test(name)) {
    throw new Problem(400, "Please use no more than one link, and none in your name.");
  }

  const who = await visitor(request, db);
  if ((await countHits(db, who, "comment")) >= POSTS_PER_HOUR) {
    throw new Problem(429, "That's a lot of comments at once. Please try again in an hour.");
  }
  const waiting = await db.prepare("SELECT COUNT(*) AS n FROM comments WHERE status = 'waiting'").first("n");
  if (waiting >= MAX_WAITING) throw new Problem(503, "Comments are taking a break. Please try again later.");

  await addHit(db, who, "comment");
  await db.prepare("INSERT INTO comments (post, name, body, created) VALUES (?, ?, ?, ?)")
    .bind(post, name, body, Date.now()).run();
}

// ---------- Moderation ----------

const COOKIE = "__Host-printlab";
const cookie = (value, maxAge) =>
  `${COOKIE}=${value}; Path=/; Max-Age=${maxAge}; HttpOnly; Secure; SameSite=Strict`;

// Mixing the password in means changing it signs every device out.
const sessionKey = (token, env) => sha256(`${token}:${env.MOD_PASSWORD}`);
const readCookie = (request) =>
  (request.headers.get("cookie") || "").match(new RegExp(`(?:^|;\\s*)${COOKIE}=([0-9a-f]{64})`))?.[1];

async function signIn(request, env) {
  if (!env.MOD_PASSWORD || env.MOD_PASSWORD.length < 12) {
    throw new Problem(503, "Set MOD_PASSWORD to at least 12 characters in Cloudflare first.");
  }
  const { password } = await readJson(request);
  const who = await visitor(request, env.DB);
  if ((await countHits(env.DB, who, "login")) >= LOGINS_PER_HOUR) {
    throw new Problem(429, "Too many tries. Please wait an hour.");
  }
  // Compare hashes, so timing says nothing about the password.
  if (typeof password !== "string" || (await sha256(password)) !== (await sha256(env.MOD_PASSWORD))) {
    await addHit(env.DB, who, "login");
    throw new Problem(401, "That password isn't right.");
  }
  const token = random();
  await env.DB.prepare("INSERT INTO sessions (token, expires) VALUES (?, ?)")
    .bind(await sessionKey(token, env), Date.now() + SESSION_DAYS * DAY).run();
  return json({ ok: true }, 200, { "set-cookie": cookie(token, SESSION_DAYS * 86400) });
}

async function requireLuke(request, env) {
  const token = readCookie(request);
  const row = token && env.MOD_PASSWORD && (await env.DB.prepare(
    "SELECT 1 AS ok FROM sessions WHERE token = ? AND expires > ?"
  ).bind(await sessionKey(token, env), Date.now()).first());
  if (!row) throw new Problem(401, "Please sign in.");
}

async function moderate(url, request, env) {
  const db = env.DB;
  const action = url.pathname.slice("/moderate/api/".length);

  if (request.method === "POST" && request.headers.get("origin") !== url.origin) {
    throw new Problem(403, "Wrong origin.");
  }
  if (request.method === "POST" && action === "signin") return signIn(request, env);
  await requireLuke(request, env);

  if (request.method === "GET" && action === "list") {
    const status = url.searchParams.get("status") === "published" ? "published" : "waiting";
    const [list, counts] = await db.batch([
      db.prepare(`SELECT * FROM comments WHERE status = ? ORDER BY created ${status === "waiting" ? "ASC" : "DESC"} LIMIT 300`).bind(status),
      db.prepare("SELECT status, COUNT(*) AS n FROM comments GROUP BY status"),
    ]);
    const count = (s) => counts.results.find((r) => r.status === s)?.n || 0;
    return json({
      waiting: count("waiting"),
      published: count("published"),
      comments: list.results.map((c) => ({
        ...c,
        blog: PHOTO.test(c.post) ? "Photography" : "Print Lab",
        url: siteOf(c.post, env) + c.post,
      })),
    });
  }

  if (request.method === "POST" && action === "signout") {
    await db.prepare("DELETE FROM sessions WHERE token = ?").bind(await sessionKey(readCookie(request), env)).run();
    return json({ ok: true }, 200, { "set-cookie": cookie("", 0) });
  }

  if (request.method === "POST" && ["publish", "hide", "delete"].includes(action)) {
    const data = await readJson(request);
    if (!Number.isInteger(data.id)) throw new Problem(400, "Which comment?");
    let statement;
    if (action === "publish") {
      const reply = clean(data.reply, { lines: true });
      if (reply.length > MAX_BODY) throw new Problem(400, `Please keep the reply under ${MAX_BODY} characters.`);
      statement = db.prepare("UPDATE comments SET status = 'published', reply = ? WHERE id = ?").bind(reply, data.id);
    } else if (action === "hide") {
      statement = db.prepare("UPDATE comments SET status = 'waiting' WHERE id = ?").bind(data.id);
    } else {
      statement = db.prepare("DELETE FROM comments WHERE id = ?").bind(data.id);
    }
    const { meta } = await statement.run();
    if (!meta.changes) throw new Problem(404, "That comment has already gone.");
    return json({ ok: true });
  }
  throw new Problem(404, "Not found.");
}

// ---------- Routing ----------

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const isPublic = url.pathname === "/comments";
    const origin = request.headers.get("origin");
    const allowed = [env.ALLOWED_ORIGIN, env.PHOTO_ORIGIN].includes(origin);
    const cors = isPublic
      ? { ...(allowed && { "access-control-allow-origin": origin }), vary: "Origin" }
      : {};
    try {
      if (isPublic && request.method === "OPTIONS") {
        return new Response(null, {
          status: 204,
          headers: { ...cors, "access-control-allow-methods": "GET, POST", "access-control-allow-headers": "content-type", "access-control-max-age": "86400" },
        });
      }
      if (request.method === "GET" && (url.pathname === "/" || url.pathname === "/moderate/")) {
        return Response.redirect(`${url.origin}/moderate`, 302);
      }
      if (request.method === "GET" && url.pathname === "/moderate") return page();

      if (isPublic && request.method === "GET") {
        await prepare(env.DB);
        return await listPublic(url, env.DB, cors);
      }
      if (isPublic && request.method === "POST") {
        if (!allowed) throw new Problem(403, "Wrong origin.");
        await prepare(env.DB);
        await addComment(request, env);
        ctx.waitUntil(Promise.all([tidyUp(env.DB), alertLuke(env)]));
        return json({ ok: true }, 200, cors);
      }
      if (url.pathname.startsWith("/moderate/api/")) {
        await prepare(env.DB);
        return await moderate(url, request, env);
      }
      throw new Problem(404, "Not found.");
    } catch (e) {
      if (e instanceof Problem) return json({ error: e.message }, e.status, cors);
      console.error(e);
      return json({ error: "Something went wrong. Please try again later." }, 500, cors);
    }
  },

  // Every hour: clear old visitor codes, and send any alert that was held back.
  async scheduled(_event, env) {
    await prepare(env.DB);
    await tidyUp(env.DB);
    await alertLuke(env);
  },
};

// ---------- Moderation page ----------

function page() {
  const nonce = random();
  return new Response(PAGE.replaceAll("NONCE", nonce), {
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "no-store",
      "content-security-policy": `default-src 'none'; script-src 'nonce-${nonce}'; style-src 'nonce-${nonce}'; connect-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'`,
      "referrer-policy": "no-referrer",
      "x-content-type-options": "nosniff",
      "x-robots-tag": "noindex",
    },
  });
}

const PAGE = `<!DOCTYPE html>
<html lang="en-AU">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light dark">
<title>Blog comments</title>
<style nonce="NONCE">
:root { --bg: #f3efe6; --card: #fffdf8; --ink: #1d2430; --muted: #555e6c; --line: #1d2430; --accent: #ff6b3d; --bad: #b3261e; }
@media (prefers-color-scheme: dark) { :root { --bg: #11151c; --card: #1a202a; --ink: #ecebe6; --muted: #a3abb8; --line: #3b4554; --bad: #ff9a8f; } }
* { box-sizing: border-box; }
[hidden] { display: none !important; }
body { margin: 0; font: 17px/1.55 "Space Grotesk", system-ui, -apple-system, "Segoe UI", sans-serif; background: var(--bg); color: var(--ink); }
main { width: min(720px, 100% - 32px); margin: 0 auto; padding: 32px 0 80px; }
header { display: flex; justify-content: space-between; align-items: center; gap: 12px; margin-bottom: 20px; }
h1 { font-size: 28px; letter-spacing: -0.02em; line-height: 1.15; margin: 0; }
button, input, textarea { font: inherit; color: inherit; }
button { min-height: 44px; padding: 8px 18px; border: 2px solid var(--line); border-radius: 999px; background: var(--card); cursor: pointer; }
button.main { background: var(--ink); color: var(--bg); border-color: var(--ink); }
button.bad { color: var(--bad); }
button.plain { white-space: nowrap; border-color: transparent; background: none; color: var(--muted); padding-inline: 8px; }
button:disabled { opacity: .5; }
:focus-visible { outline: 3px solid #7a6cf0; outline-offset: 2px; }
.tabs { display: flex; gap: 8px; margin-bottom: 20px; }
.tabs button[aria-pressed="true"] { background: var(--ink); color: var(--bg); border-color: var(--ink); }
article, form { background: var(--card); border: 2px solid var(--line); border-radius: 14px; padding: 18px 20px; margin-bottom: 18px; }
article { box-shadow: 5px 5px 0 var(--accent); }
.meta { margin: 0 0 8px; color: var(--muted); font-size: 15px; }
.meta strong { color: var(--ink); font-size: 18px; }
.body { white-space: pre-wrap; overflow-wrap: anywhere; margin: 0 0 14px; }
label { display: block; font-size: 15px; color: var(--muted); }
input, textarea { display: block; width: 100%; margin: 4px 0 14px; padding: 10px 12px; border: 2px solid var(--line); border-radius: 10px; background: var(--bg); font-size: 17px; }
textarea { min-height: 64px; resize: vertical; }
.row { display: flex; flex-wrap: wrap; gap: 8px; }
.note { color: var(--muted); }
#error { color: var(--bad); }
</style>
</head>
<body>
<main>
  <header><h1>Blog comments</h1><button class="plain" id="signout" hidden>Sign out</button></header>
  <p id="error" role="alert" hidden></p>
  <form id="signin" hidden>
    <label>Password<input type="password" id="password" autocomplete="current-password" required></label>
    <button class="main">Sign in</button>
  </form>
  <section id="desk" hidden>
    <div class="tabs">
      <button data-tab="waiting">Waiting</button>
      <button data-tab="published">Published</button>
    </div>
    <div id="list" aria-live="polite"></div>
  </section>
</main>
<script nonce="NONCE">
const $ = (id) => document.getElementById(id);
let tab = "waiting";

function el(tag, props = {}, ...kids) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...kids);
  return node;
}
function showError(message) {
  $("error").textContent = message || "";
  $("error").hidden = !message;
}
async function api(action, data) {
  const res = await fetch("/moderate/api/" + action, data ? {
    method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(data),
  } : {});
  const out = await res.json().catch(() => ({ error: "Something went wrong. Please try again." }));
  if (!res.ok) throw Object.assign(new Error(out.error), { status: res.status });
  return out;
}
function signedOut() {
  $("desk").hidden = $("signout").hidden = true;
  $("signin").hidden = false;
}
async function run(work) {
  showError();
  try { await work(); }
  catch (e) {
    if (e.status === 401) signedOut();
    showError(e.message || "Can't reach the comment server.");
  }
}

function card(c) {
  const box = el("article");
  const when = new Date(c.created).toLocaleString("en-AU", { dateStyle: "medium", timeStyle: "short" });
  const link = el("a", { href: c.url, target: "_blank", rel: "noopener", textContent: c.blog + ": " + c.post.split("/").at(-2).replaceAll("-", " ") });
  link.style.color = "inherit";
  box.append(el("p", { className: "meta" }, el("strong", { textContent: c.name }), " on ", link, " · " + when));
  box.append(el("p", { className: "body", textContent: c.body }));
  const reply = el("textarea", { value: c.reply, maxLength: 2000, rows: 2 });
  box.append(el("label", {}, "Your reply (optional)", reply));

  const buttons = el("div", { className: "row" });
  const act = (label, className, action, data = () => ({})) => {
    const b = el("button", { type: "button", textContent: label, className });
    b.onclick = () => run(async () => {
      for (const x of buttons.children) x.disabled = true;
      try { await api(action, { id: c.id, ...data() }); }
      finally { for (const x of buttons.children) x.disabled = false; }
      await load();
    });
    return b;
  };
  const live = c.status === "published";
  buttons.append(act(live ? "Save reply" : "Publish", "main", "publish", () => ({ reply: reply.value })));
  if (live) buttons.append(act("Take down", "", "hide"));
  const ask = el("button", { type: "button", textContent: "Delete", className: "bad" });
  ask.onclick = () => {
    const sure = act("Yes, delete for good", "bad", "delete");
    ask.replaceWith(sure);
    sure.focus();
  };
  buttons.append(ask);
  box.append(buttons);
  return box;
}

async function load() {
  const data = await api("list?status=" + tab);
  $("signin").hidden = true;
  $("desk").hidden = $("signout").hidden = false;
  for (const b of document.querySelectorAll("[data-tab]")) {
    const n = data[b.dataset.tab];
    b.textContent = (b.dataset.tab === "waiting" ? "Waiting" : "Published") + " (" + n + ")";
    b.setAttribute("aria-pressed", b.dataset.tab === tab);
  }
  $("list").replaceChildren(...(data.comments.length
    ? data.comments.map(card)
    : [el("p", { className: "note", textContent: tab === "waiting" ? "Nothing waiting. All caught up." : "Nothing published yet." })]));
}

for (const b of document.querySelectorAll("[data-tab]")) b.onclick = () => run(() => { tab = b.dataset.tab; return load(); });
$("signout").onclick = () => run(async () => { await api("signout", {}); signedOut(); });
$("signin").onsubmit = (e) => {
  e.preventDefault();
  run(async () => {
    await api("signin", { password: $("password").value });
    $("password").value = "";
    await load();
  });
};
load().catch((e) => { signedOut(); if (e.status !== 401) showError(e.message); });
</script>
</body>
</html>`;
