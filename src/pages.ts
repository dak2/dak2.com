// 各ページの HTML を組み立てる（routes/ のハンドラから呼ぶ）
import { posts, postListItems, profile, slides, findPost, type PostListItem, type Slide } from "./content";
import { layout, esc, SITE_TITLE, SITE_DESCRIPTION, SITE_URL, TWITTER_WIDGET } from "./layout";
import ogpCache from "../build/ogp-cache.json";

const ogp = ogpCache as Record<string, { title?: string; image?: string }>;

// og:url・canonical・RSS 用のオリジン。本番は常に https://dak2.com、ローカル開発だけアクセス元を使う
export function siteOrigin(requestUrl: string) {
  const url = new URL(requestUrl);
  const isLocal = url.hostname === "localhost" || url.hostname === "127.0.0.1";
  return isLocal ? url.origin : SITE_URL;
}

// サイト内パスを絶対 URL に（og:image は絶対 URL が必須）
const abs = (origin: string, p: string) => (/^https?:\/\//.test(p) ? p : origin + p);

// ---- 部品 ----

const empty = (msg: string) => `<p class="empty">${msg}</p>`;

function postRow(p: PostListItem) {
  const linkAttrs =
    p.kind === "external" ? `href="${esc(p.url)}" target="_blank" rel="noopener"` : `href="/posts/${p.slug}"`;
  return `<li class="post-row">
  <a class="post-row-title" ${linkAttrs}>${esc(p.title)}</a>
  <div class="post-row-meta">
    <time>${esc(p.date)}</time>
  </div>
</li>`;
}

const postIndexList = (items: PostListItem[]) =>
  items.length ? `<ul class="post-list">${items.map(postRow).join("")}</ul>` : empty("まだ記事はありません。");

function slideCard(s: Slide) {
  const image = s.image || (s.url ? ogp[s.url]?.image : undefined);
  const thumb = image
    ? `<img class="slide-thumb" src="${esc(image)}" alt="" loading="lazy" decoding="async">`
    : `<div class="slide-thumb slide-thumb-empty" aria-hidden="true">${esc(s.event || "Slides")}</div>`;
  const links = [
    s.video ? `<a href="${esc(s.video)}" target="_blank" rel="noopener">動画</a>` : "",
  ].filter(Boolean);
  const title = s.url
    ? `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.title)}</a>`
    : esc(s.title);
  return `<li class="slide">
  ${s.url ? `<a href="${esc(s.url)}" target="_blank" rel="noopener" tabindex="-1">${thumb}</a>` : thumb}
  <div class="slide-body">
    <h2 class="slide-title">${title}</h2>
    <p class="slide-meta"><time>${esc(s.date)}</time>${s.event ? ` · ${esc(s.event)}` : ""}</p>
    ${links.length ? `<p class="slide-links">${links.join(" ")}</p>` : ""}
  </div>
</li>`;
}

const sectionHead = (title: string, href: string) =>
  `<div class="section-head"><h2>${title}</h2><a href="${href}">すべて見る →</a></div>`;

// ---- ページ ----

export function homePage(origin: string) {
  const content = `
<section class="intro">
  <p>${esc(SITE_DESCRIPTION)}</p>
</section>
${postListItems.length ? `<section>${sectionHead("Posts", "/posts")}${postIndexList(postListItems.slice(0, 3))}</section>` : ""}
${slides.length ? `<section>${sectionHead("Slides", "/slides")}<ul class="slides">${slides.slice(0, 2).map(slideCard).join("")}</ul></section>` : ""}`;
  return layout({ title: SITE_TITLE, description: SITE_DESCRIPTION, url: origin + "/", content });
}

export function profilePage(origin: string) {
  return layout({
    title: `${profile.title || "Profile"} | ${SITE_TITLE}`,
    description: profile.description,
    url: origin + "/profile",
    section: "profile",
    content: `<h1 class="page-title">${esc(profile.title || "Profile")}</h1><div class="profile">${profile.html}</div>`,
  });
}

export function postsIndexPage(origin: string) {
  return layout({
    title: `Posts | ${SITE_TITLE}`,
    description: "dak2 の記事一覧",
    url: origin + "/posts",
    section: "posts",
    content: `<h1 class="page-title">Posts</h1>${postIndexList(postListItems)}`,
  });
}

export function postPage(origin: string, slug: string) {
  const post = findPost(slug);
  if (!post) return undefined;
  return layout({
    title: `${post.title} | ${SITE_TITLE}`,
    description: post.description,
    url: `${origin}/posts/${post.slug}`,
    image: post.image ? abs(origin, post.image) : undefined,
    type: "article",
    section: "posts",
    extraHead: post.hasTweet ? TWITTER_WIDGET : "",
    content: `<article><h1>${esc(post.title)}</h1><time>${esc(post.date)}</time>${post.html}</article>`,
  });
}

export function slidesPage(origin: string) {
  return layout({
    title: `Slides | ${SITE_TITLE}`,
    description: "dak2 の登壇資料",
    url: origin + "/slides",
    section: "slides",
    content: `<h1 class="page-title">Slides</h1><ul class="slides">${slides.map(slideCard).join("")}</ul>`,
  });
}

export function feedXml(origin: string) {
  const items = posts
    .map((p) => ({ title: p.title, url: `${origin}/posts/${p.slug}`, date: p.date, desc: p.description }))
    .map(
      (i) =>
        `<item><title>${esc(i.title)}</title><link>${i.url}</link><guid>${i.url}</guid><pubDate>${new Date(i.date).toUTCString()}</pubDate><description>${esc(i.desc)}</description></item>`,
    )
    .join("");
  return `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>${SITE_TITLE}</title><link>${origin}</link><description>${esc(SITE_DESCRIPTION)}</description>${items}</channel></rss>`;
}

export function notFoundResponse(origin: string, pathname: string) {
  const body = layout({
    title: `Not Found | ${SITE_TITLE}`,
    url: origin + pathname,
    content: `<h1 class="page-title">404</h1><p>ページが見つかりません。</p>`,
  });
  return new Response(body, { status: 404, headers: { "content-type": "text/html; charset=utf-8" } });
}
