// /llms-full.txt: show notes, essays and About from D1 (not the transcripts), served by Prelum's llmsResponse
// (plain text, noindex).
import { llmsResponse } from "@drdustinedwards/site-helpers/llms";
import { SITE_ORIGIN } from "~/lib/site";
import type { Route } from "./+types/llms-full";
import { getEnv } from "@dustinedwards/site-runtime/context";
import { listFullPosts } from "~/lib/posts.server";
import { getShowConfig } from "~/lib/show.server";
import { buildLlmsFullTxt } from "~/lib/discovery.server";

export async function loader({ request, context }: Route.LoaderArgs) {
  const env = getEnv(context);
  const [show, episodes, articles] = await Promise.all([
    getShowConfig(env),
    listFullPosts(env, "episode"),
    listFullPosts(env, "article"),
  ]);
  return llmsResponse({
    origin: SITE_ORIGIN,
    request,
    body: buildLlmsFullTxt(show, episodes, articles, SITE_ORIGIN),
  });
}
