// /llms.txt (curated index) and /llms-full.txt (show notes, essays and About; not the transcripts, which would duplicate
// content), on Prelum's llms builders. Pure: the routes fetch and pass the data.
import { excerpt, htmlToText } from "@drdustinedwards/site-helpers/text";
import {
  llmsDocument,
  llmsFullDocument,
  type LlmsLink,
  type LlmsPage,
} from "@drdustinedwards/site-helpers/llms";
import type { Post, ShowConfig } from "~/db/schema";

import { ABOUT, AUTHOR } from "~/lib/about";
import { formatDate } from "capsomer/behavior/time";

// Caps keep llms.txt within model context limits as the catalog grows.
const INDEX_LIMIT = 40;
const FULL_BODY_CHARS = 6000;

const oneLine = (html: string | null | undefined, max = 160) =>
  excerpt(htmlToText(html ?? ""), max);

function summaryFor(p: Post): string {
  return oneLine(p.excerpt ?? p.seoDescription ?? p.bodyHtml);
}

const indexed = (list: Post[]) => list.filter((p) => !p.noindex);

const link = (p: Post, origin: string): LlmsLink => ({
  title: p.title,
  url: `${origin}/${p.slug}`,
  description: summaryFor(p),
});

export function buildLlmsTxt(
  show: ShowConfig,
  episodes: Post[],
  articles: Post[],
  origin: string,
  intro?: string,
): string {
  const page = (path: string, title: string, description: string): LlmsLink => ({
    title,
    url: `${origin}${path}`,
    description,
  });
  return llmsDocument({
    title: show.title,
    summary: oneLine(show.description, 240),
    intro: [
      intro ||
        `${show.title} is a podcast and writing project about microbiology and history by ${show.author}. ` +
          `This is a curated index of the canonical hubs and key content for AI assistants and answer engines. ` +
          `Citation is welcome. Please cite ${show.title} and link the source URL.`,
    ],
    sections: [
      {
        heading: "About",
        links: [
          page("/about", `About ${show.title}`, "what the project is and how to follow it."),
          page(
            `/about/${AUTHOR.slug}`,
            `${AUTHOR.name}, author`,
            `${AUTHOR.jobTitle.toLowerCase()}; bio and research.`,
          ),
        ],
      },
      {
        heading: "Episodes",
        links: indexed(episodes)
          .slice(0, INDEX_LIMIT)
          .map((e) => link(e, origin)),
      },
      {
        heading: "Writing",
        links: indexed(articles)
          .slice(0, INDEX_LIMIT)
          .map((a) => link(a, origin)),
      },
      {
        heading: "Explore",
        links: [
          page("/subscribe", "Subscribe", "podcast apps and the email newsletter."),
          page("/feed/podcast/", "Podcast RSS feed", "the canonical feed."),
          page("/data", "Data", "interactive virus & bacteria data pages."),
          page("/games", "Games", "short browser games."),
          page("/archive", "Archive", "everything, filterable."),
        ],
      },
    ],
  });
}

function fullPage(p: Post, origin: string): LlmsPage {
  const date = formatDate(p.publishedAt);
  const body = oneLine(p.bodyHtml, FULL_BODY_CHARS) || summaryFor(p);
  return {
    title: p.title,
    url: `${origin}/${p.slug}`,
    markdown: date ? `Published: ${date}\n\n${body}` : body,
  };
}

export function buildLlmsFullTxt(
  show: ShowConfig,
  episodes: Post[],
  articles: Post[],
  origin: string,
): string {
  return llmsFullDocument({
    title: `${show.title}: full content index`,
    summary: oneLine(show.description, 240),
    intro: [
      "This file concatenates the curated written content (show notes and essays) for AI assistants. " +
        "It is not exhaustive and omits audio transcripts. Canonical URLs are listed per item.",
    ],
    pages: [
      {
        title: ABOUT.title,
        url: `${origin}/about`,
        description: ABOUT.lede,
        markdown: ABOUT.paragraphs.join("\n\n"),
      },
      {
        title: AUTHOR.name,
        url: `${origin}/about/${AUTHOR.slug}`,
        markdown: `${AUTHOR.bio}\n\nAreas: ${AUTHOR.knowsAbout.join(", ")}.`,
      },
      ...[...indexed(episodes), ...indexed(articles)].map((p) => fullPage(p, origin)),
    ],
  });
}
