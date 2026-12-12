// /privacy - the network's one privacy page (Prelum's privacyPolicy) with this site's facts. The email is the show's
// owner email, from show_config, so it is never typed twice. ?preview does nothing here: the page is code, not a content block.
import { privacyPolicy } from "@drdustinedwards/site-helpers/privacy";
import { getEnv } from "@dustinedwards/site-runtime/context";
import { LegalDoc } from "capsomer/react/legal-doc";
import { pageHead } from "~/lib/seo";
import type { Route } from "./+types/privacy";
import { getShowConfig } from "~/lib/show.server";

export function meta() {
  return pageHead({
    path: "/privacy",
    title: "Privacy",
    description:
      "What germomics.com stores and sends when you listen, read, subscribe or play a game, and who else handles it.",
  });
}

/** The day this page's text last changed. */
const UPDATED = "2026-12-12";

export async function loader({ context }: Route.LoaderArgs) {
  const { ownerEmail } = await getShowConfig(getEnv(context));
  return {
    policy: privacyPolicy({
      site: "Germomics",
      host: "germomics.com",
      email: ownerEmail,
      updated: UPDATED,
      // cloudflare.config.ts: logs on, one request in ten traced.
      traces: 0.1,
      // routes.ts and workers/app.ts: the cron prunes the 404 count at 90 days.
      missingPages: { days: 90 },
      features: [
        {
          id: "mailing-list",
          title: "The newsletter",
          blocks: [
            [
              "When you subscribe, the site stores your email address, the time you gave consent and a random code that makes your unsubscribe link work.",
              "It sends one confirmation email to the address you typed, through Cloudflare. The link in it works once and expires after 7 days. Nothing more is sent to the address until it is confirmed.",
              "When you unsubscribe, the site keeps your address, marked as left, so a later signup by someone else cannot put you back on the list.",
            ],
          ],
        },
        {
          id: "game-scores",
          title: "Game scores",
          blocks: [
            'When you submit a score, the site stores the game, the score, the time, and the name you typed, cut to letters, numbers, spaces, hyphens and underscores and 20 characters ("anon" if it is empty). A game\'s top ten are shown to everyone on its page, with the names.',
            "The site counts submissions from each network address for one minute, five at most, to stop abuse. That count is not stored with the score.",
          ],
        },
      ],
      storage: [
        {
          name: "germomics-theme",
          kind: "local storage",
          does: "your light or dark choice",
          lasts: "until you clear your browser's data",
        },
        {
          name: "germomics-saved",
          kind: "local storage",
          does: "the posts you saved for later; it never leaves your device",
          lasts: "until you clear your browser's data",
        },
        {
          name: [
            "germomics-rate",
            "germomics-volume",
            "germomics-muted",
            "germomics-resume-<episode>",
          ],
          kind: "local storage",
          does: "the player's speed, volume, mute choice and where you stopped in each episode",
          lasts: "until you clear your browser's data",
        },
        {
          name: "CF_Authorization",
          kind: "cookie",
          does: "the administrator's sign-in, set by Cloudflare Access on the admin pages only",
          lasts: "until the sign-in expires",
        },
      ],
      recipients: [
        {
          name: "OP3 (Open Podcast Prefix Project)",
          does: "counts downloads of episodes: podcast apps fetch each episode through its address in the feed, so it sees the app's request, which carries an IP address and the app's name",
          policy: "https://op3.dev/privacy",
        },
      ],
      retention: [
        "Your newsletter address and the dates on it: until you ask to have it deleted. After you unsubscribe, the address stays, marked as left.",
        "Game scores: kept with their names until you ask to have yours deleted.",
      ],
      choices: [
        "Unsubscribe with the link in any newsletter email.",
        "To have a score or your newsletter address deleted, write to the address above.",
      ],
    }),
  };
}

export default function Privacy({ loaderData }: Route.ComponentProps) {
  const { policy } = loaderData;
  return (
    <div className="gm-legal">
      <LegalDoc title={policy.title} updated={policy.updated} sections={policy.sections} />
    </div>
  );
}
