// An episode's WebVTT transcript at /:slug/transcript.vtt, named by <podcast:transcript> in the feed. The stored value
// is the WebVTT as written, served unchanged.
import type { Route } from "./+types/transcript";
import { getEnv } from "@dustinedwards/site-runtime/context";
import { requirePost } from "~/lib/posts.server";

export async function loader({ params, context }: Route.LoaderArgs) {
  const post = await requirePost(getEnv(context), params.slug, "/transcript.vtt");
  if (!post.transcript) throw new Response("Not found", { status: 404 });
  return new Response(post.transcript, { headers: { "Content-Type": "text/vtt; charset=utf-8" } });
}
