// content/ 以下の Markdown は build/markdown.ts（Vite プラグイン）がビルド時に HTML 化している
import profileMd from "../content/profile.md";
import slidesJson from "../content/slides.json";
import externalPostsJson from "../content/external-posts.json";

export type Entry = {
  slug: string;
  title: string;
  date: string;
  description: string;
  image?: string; // og:image 用（サイト内パス or 外部 URL）
  hasTweet: boolean; // X の埋め込みを含むか（widgets.js を読むか）
  html: string;
};

type Module = Omit<Entry, "slug">;

function collection(modules: Record<string, Module>): Entry[] {
  return Object.entries(modules)
    .map(([path, mod]) => {
      const slug = path.split("/").pop()!.replace(/\.md$/, "");
      return { ...mod, slug };
    })
    .sort((a, b) => b.date.localeCompare(a.date) || b.slug.localeCompare(a.slug));
}

// Posts: しっかり書く記事
export const posts = collection(
  import.meta.glob("../content/posts/*.md", { import: "default", eager: true }) as Record<string, Module>,
);

export type ExternalPost = { title: string; date: string; url: string };
export type PostListItem =
  | ({ kind: "internal" } & Entry)
  | ({ kind: "external" } & ExternalPost);

const externalPosts: ExternalPost[] = externalPostsJson;

export const postListItems: PostListItem[] = [
  ...posts.map((p) => ({ kind: "internal" as const, ...p })),
  ...externalPosts.map((p) => ({ kind: "external" as const, ...p })),
].sort((a, b) => b.date.localeCompare(a.date));

export const findPost = (slug: string) => posts.find((p) => p.slug === slug);

// Profile: 1 ページの Markdown
export const profile = profileMd as Module;

// Slides: content/slides.json
export type Slide = {
  title: string;
  date: `${number}/${number}/${number}`;
  event?: string;
  url?: string; // Speaker Deck などのスライド URL
  video?: string; // 発表動画の URL
  image?: string; // サムネイル（省略時は url の OGP 画像）
};

export const slides = (slidesJson as Slide[]).slice().sort((a, b) => b.date.localeCompare(a.date));
