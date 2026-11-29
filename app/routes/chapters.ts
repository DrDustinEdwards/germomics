// Podcasting 2.0 chapters JSON at /:slug/chapters.json, named by <podcast:chapters> in the feed and fetched live, so
// chapters stay editable after publishing.
import type { Route } from "./+types/chapters";
import { getEnv } from "@dustinedwards/site-runtime/context";
import { requirePost } from "~/lib/posts.server";
import { buildChaptersJson } from "~/lib/rss.server";

export async function loader({ params, context }: Route.LoaderArgs) {
  const post = await requirePost(getEnv(context), params.slug, "/chapters.json");
  return new Response(buildChaptersJson(post), {
    headers: {
      "Content-Type": "application/json+chapters; charset=utf-8",
      // Podcast apps fetch chapters cross-origin.
      "Access-Control-Allow-Origin": "*",
    },
  });
}
