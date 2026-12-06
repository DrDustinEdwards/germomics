import { env } from "cloudflare:test";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  adjacentPosts,
  episodesInSeason,
  getPostBySlug,
  isVisibleNow,
  listArticles,
  listEpisodes,
  listPosts,
  listSeasons,
  postsByGuest,
  postsByTag,
  relatedPosts,
  searchPosts,
} from "~/lib/posts.server";
import type { Post } from "~/db/schema";
import { rerenderUsing } from "~/lib/render.server";
import { resetDb } from "@dustinedwards/devkit/d1";
import { applyMigrations } from "./helpers/d1";

// Every public read goes through posts.server, and its gate keeps a draft or a trashed post off lists, pages, search
// and feeds. Carrel holds scheduled posts, so the site has none to hide. Listing reads also leave out the heavy fields.
const e = env as unknown as Env;
const PAST = "2020-01-01T00:00:00.000Z";

type Row = {
  kind?: string;
  slug: string;
  title?: string;
  status?: string;
  trashedAt?: string | null;
  publishedAt?: string | null;
  tags?: string[];
  guests?: { name: string }[];
  season?: number | null;
  episode?: number | null;
  body?: string;
};
async function add(r: Row): Promise<number> {
  const res = await e.DB.prepare(
    "INSERT INTO posts (kind, slug, title, status, trashed_at, published_at, tags, guests, season_number, episode_number, body, transcript, audio_peaks) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'WEBVTT', '[1,2]') RETURNING id",
  )
    .bind(
      r.kind ?? "article",
      r.slug,
      r.title ?? r.slug,
      r.status ?? "published",
      r.trashedAt ?? null,
      r.publishedAt ?? PAST,
      JSON.stringify(r.tags ?? []),
      JSON.stringify(r.guests ?? []),
      r.season ?? null,
      r.episode ?? null,
      r.body ?? `<p>${r.slug}</p>`,
    )
    .first<{ id: number }>();
  return res!.id;
}
const slugs = (ps: Post[]) => ps.map((p) => p.slug);

beforeAll(() => applyMigrations(e.DB));
beforeEach(async () => {
  await resetDb(e.DB);
});

describe("the public gate", () => {
  beforeEach(async () => {
    await add({ slug: "live", publishedAt: "2024-01-01T00:00:00.000Z" });
    await add({ slug: "older", publishedAt: "2023-01-01T00:00:00.000Z" });
    await add({ slug: "draft", status: "draft" });
    await add({ slug: "binned", trashedAt: PAST });
  });

  it("lists only published posts outside the trash, newest first", async () => {
    expect(slugs(await listPosts(e))).toEqual(["live", "older"]);
  });

  it("lists every visible post when no limit is given, and honors a limit when one is", async () => {
    for (let i = 0; i < 205; i++)
      await add({
        slug: `p${i}`,
        publishedAt: `2022-01-01T00:00:${String(i % 60).padStart(2, "0")}.000Z`,
      });
    expect((await listPosts(e)).length).toBe(207);
    expect((await listPosts(e, { limit: 3 })).length).toBe(3);
  });

  it("hides a draft and a trashed post from the page unless drafts are asked for", async () => {
    expect((await getPostBySlug(e, "live"))?.slug).toBe("live");
    expect(await getPostBySlug(e, "draft")).toBeNull();
    expect(await getPostBySlug(e, "binned")).toBeNull();
    expect(await getPostBySlug(e, "nope")).toBeNull();
    expect((await getPostBySlug(e, "draft", { includeDrafts: true }))?.slug).toBe("draft");
  });

  it("keeps hidden posts out of search, matching every word and a prefix of the last", async () => {
    expect(slugs(await searchPosts(e, "liv"))).toEqual(["live"]);
    expect(await searchPosts(e, "draft")).toEqual([]);
    expect(await searchPosts(e, "binned")).toEqual([]);
    expect(await searchPosts(e, "  ?! ")).toEqual([]);
    expect(await searchPosts(e, "nothing-like-it")).toEqual([]);
  });

  it("counts only live posts toward the 50 it reads from the index", async () => {
    for (let i = 0; i < 60; i++)
      await add({ slug: `wip-${i}`, title: "crowding word", status: "draft" });
    await add({ slug: "answer", title: "crowding word" });
    expect(slugs(await searchPosts(e, "crowding"))).toEqual(["answer"]);
  });

  it("agrees with the in-JS check on single rows", async () => {
    const base = { status: "published", trashedAt: null } as unknown as Post;
    expect(isVisibleNow(base)).toBe(true);
    expect(isVisibleNow({ ...base, status: "draft" })).toBe(false);
    expect(isVisibleNow({ ...base, trashedAt: PAST })).toBe(false);
  });
});

describe("listing reads", () => {
  it("filters by kind, honors the limit, and leaves out the heavy fields", async () => {
    await add({ slug: "ep", kind: "episode", publishedAt: "2024-02-01T00:00:00.000Z" });
    await add({ slug: "a1", publishedAt: "2024-03-01T00:00:00.000Z" });
    await add({ slug: "a2", publishedAt: "2024-01-01T00:00:00.000Z" });
    expect(slugs(await listEpisodes(e))).toEqual(["ep"]);
    expect(slugs(await listArticles(e))).toEqual(["a1", "a2"]);
    expect(slugs(await listArticles(e, 1))).toEqual(["a1"]);
    const [card] = await listEpisodes(e);
    expect(card).toMatchObject({
      body: "",
      transcript: null,
      audioPeaks: null,
      sources: null,
    });
    const full = (await getPostBySlug(e, "ep"))!;
    expect(full.transcript).toBe("WEBVTT");
    expect(full.audioPeaks).toEqual([1, 2]);
  });

  it("lists visible seasons newest first, and a season's episodes from number one", async () => {
    await add({ slug: "s1e2", kind: "episode", season: 1, episode: 2 });
    await add({ slug: "s1e1", kind: "episode", season: 1, episode: 1 });
    await add({ slug: "s2e1", kind: "episode", season: 2, episode: 1 });
    await add({ slug: "s3-draft", kind: "episode", season: 3, episode: 1, status: "draft" });
    await add({ slug: "no-season", kind: "episode" });
    await add({ slug: "art", kind: "article", season: 9 });
    expect(await listSeasons(e)).toEqual([2, 1]);
    expect(slugs(await episodesInSeason(e, 1))).toEqual(["s1e1", "s1e2"]);
    expect(await episodesInSeason(e, 3)).toEqual([]);
  });

  it("finds visible posts by tag and episodes by guest", async () => {
    await add({ slug: "t1", tags: ["cholera", "x"] });
    await add({ slug: "t2", tags: ["plague"] });
    await add({ slug: "t3", tags: ["cholera"], status: "draft" });
    await add({ slug: "g1", kind: "episode", guests: [{ name: "Ada Lovelace" }] });
    await add({ slug: "g2", kind: "article", guests: [{ name: "Ada Lovelace" }] });
    expect(slugs(await postsByTag(e, "cholera"))).toEqual(["t1"]);
    expect(slugs(await postsByGuest(e, "ada-lovelace"))).toEqual(["g1"]);
    expect(await postsByGuest(e, "nobody")).toEqual([]);
  });
});

describe("navigation between posts", () => {
  it("gives the older post as previous and the newer as next, within the same kind", async () => {
    await add({ slug: "old", publishedAt: "2024-01-01T00:00:00.000Z" });
    const mid = await add({ slug: "mid", publishedAt: "2024-02-01T00:00:00.000Z" });
    await add({ slug: "new", publishedAt: "2024-03-01T00:00:00.000Z" });
    await add({ slug: "ep", kind: "episode", publishedAt: "2024-02-15T00:00:00.000Z" });
    const midPost = (await getPostBySlug(e, "mid"))!;
    expect(midPost.id).toBe(mid);
    const { prev, next } = adjacentPosts(await listPosts(e), midPost);
    expect([prev?.slug, next?.slug]).toEqual(["old", "new"]);
    const ends = adjacentPosts(await listPosts(e), (await getPostBySlug(e, "new"))!);
    expect([ends.prev?.slug, ends.next]).toEqual(["mid", null]);
    const hidden =
      (await getPostBySlug(e, "nope", { includeDrafts: true })) ??
      ({ id: -1, kind: "article" } as Post);
    expect(adjacentPosts(await listPosts(e), hidden)).toEqual({ prev: null, next: null });
  });

  it("ranks related posts by shared tags, never the post itself, up to the limit", async () => {
    await add({ slug: "me", tags: ["a", "b", "c"], publishedAt: "2024-05-01T00:00:00.000Z" });
    await add({ slug: "two", tags: ["a", "b"], publishedAt: "2024-01-01T00:00:00.000Z" });
    await add({ slug: "one", tags: ["c"], publishedAt: "2024-04-01T00:00:00.000Z" });
    await add({ slug: "none", tags: [], publishedAt: "2024-03-01T00:00:00.000Z" });
    await add({ slug: "three", tags: ["a", "b", "c"], publishedAt: "2024-02-01T00:00:00.000Z" });
    const me = (await getPostBySlug(e, "me"))!;
    expect(slugs(relatedPosts(await listPosts(e), me))).toEqual(["three", "two", "one"]);
    expect(slugs(relatedPosts(await listPosts(e), me, 1))).toEqual(["three"]);
  });
});

describe("re-rendering what names a library file", () => {
  it("finds a post by a key longer than D1's 50-byte LIKE limit", async () => {
    const key =
      "carrel/1760000000000-a-long-file-name-for-a-picture-that-is-well-past-fifty-bytes.png";
    const id = await add({ slug: "with-picture", body: `![x](/media/${key})` });
    await e.DB.prepare("UPDATE posts SET render_version = 'old' WHERE id = ?").bind(id).run();
    await add({ slug: "without-picture", body: "no picture" });
    expect(await rerenderUsing(e, key)).toBe(1);
  });
});
