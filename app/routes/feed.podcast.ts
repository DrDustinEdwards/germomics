// The podcast feed, at exactly /feed/podcast/ (trailing slash): the URL every directory polls. Never redirected.
import { FEED_CONTENT_TYPES } from "@drdustinedwards/site-helpers/feeds";
import { SITE_ORIGIN } from "~/lib/site";
import type { Route } from "./+types/feed.podcast";
import type { GuestView } from "~/lib/types";
import { getEnv } from "@dustinedwards/site-runtime/context";
import { listFullPosts } from "~/lib/posts.server";
import { getEpisodeGuests } from "~/lib/people.server";
import { soundbitesByEpisode } from "~/lib/soundbites.server";
import { getShowConfig } from "~/lib/show.server";
import { buildPodcastFeed } from "~/lib/rss.server";

export async function loader({ context }: Route.LoaderArgs) {
  const env = getEnv(context);
  const [show, episodes, clips] = await Promise.all([
    getShowConfig(env),
    listFullPosts(env, "episode"),
    soundbitesByEpisode(env),
  ]);
  // Each episode's guests, for <podcast:person>.
  const guestsByEpisode = new Map<number, GuestView[]>();
  await Promise.all(
    episodes.map(async (e) => guestsByEpisode.set(e.id, await getEpisodeGuests(env, e))),
  );
  const xml = buildPodcastFeed(show, episodes, SITE_ORIGIN, guestsByEpisode, clips);
  // No Cache-Control, as in feed.site.ts: the edge stores it and a publish purges it.
  return new Response(xml, { headers: { "Content-Type": FEED_CONTENT_TYPES.rss } });
}
