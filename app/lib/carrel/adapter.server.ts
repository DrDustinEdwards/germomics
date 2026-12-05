// The site's side of Carrel's contract (@dustinedwards/site-api): an adapter over the writing in D1 (articles, episodes
// and the Markdown pages) and the images in BLOG_IMAGES (./media.server.ts). Carrel is the only editor of the writing.
// Every write snapshots the row into post_versions first and renders with Prelum, refusing a source it cannot render.
// A version hashes everything Carrel can change, so a rename or two saves in one second never collide.
// Carrel holds scheduled posts and publishes each at its time, so the site stores nothing the public may not see yet.
import { logEvent } from "@dustinedwards/site-runtime/log";
import { RefusedError, type SiteAdapter } from "@dustinedwards/site-api";
import { notFoundReport } from "@dustinedwards/site-runtime/not-found";
import { TEXT_PAGES } from "~/lib/content.server";
import { libraryMedia, renderMarkdown, RENDER_VERSION } from "~/lib/render.server";
import { PAGE_HREF, SITE_ORIGIN } from "~/lib/site";
import { carrelMedia } from "./media.server";
import { pageKeyOf } from "./pages.server";
import { parsePageSource } from "./source";
import { type RenderDocument, rendered } from "./adapter-support.server";
import { createContent } from "./adapter-content.server";
import { createWrites } from "./adapter-writes.server";

export type { RenderDocument } from "./adapter-support.server";

export function createCarrelAdapter(
  env: Env,
  log: (entry: Record<string, unknown>) => void = (entry) => logEvent(String(entry.event), entry),
  options: { renderDocument?: RenderDocument } = {},
): SiteAdapter {
  const writes = createWrites(env, log, options);
  const content = createContent(writes);
  const { draftPost, recordChange } = writes;

  return {
    site: { id: "germomics", name: "Germomics", origin: SITE_ORIGIN },
    content,
    // The Prelum render every stored body was made with (render.server.ts keeps the constant, checked against Prelum's).
    renderVersion: RENDER_VERSION,

    // The draft through the site's own route and layout, in-process (workers/app.ts), so it has the header, footer and
    // byline; a source whose front matter cannot be read previews as its body alone (a save still refuses it).
    preview: {
      async render({ id, source }) {
        const { renderDocument } = options;
        if (!renderDocument) throw new Error("the document renderer is not on this request");
        const key = pageKeyOf(id ?? "");
        let path: string;
        let draft: Parameters<RenderDocument>[1];
        if (key) {
          path = PAGE_HREF[key];
          if (!path || TEXT_PAGES.has(key)) throw new RefusedError("That page has no preview.");
          const { title, body } = parsePageSource(source);
          const { html } = await rendered(() => renderMarkdown(body, libraryMedia(env), { env }));
          draft = { page: { key, title, html } };
        } else {
          const post = await draftPost(id, source);
          path = `/${post.slug}`;
          draft = { post };
        }
        const response = await renderDocument(
          new Request(new URL(path, SITE_ORIGIN), { headers: { Accept: "text/html" } }),
          draft,
        );
        if (!response.ok)
          throw new RefusedError(
            `The preview did not render: ${path} answered ${response.status}.`,
          );
        // A page's own robots tag indexes it; the strictest tag wins, so this one keeps a preview out of every index.
        return (await response.text()).replace(
          /<head\b[^>]*>/i,
          (head) => `${head}<meta name="robots" content="noindex, nofollow">`,
        );
      },
    },

    media: carrelMedia(env, recordChange),
    // The 404s workers/app.ts counts, for Carrel's report.
    insight: { notFound: (query) => notFoundReport(env.DB, query) },
  };
}
