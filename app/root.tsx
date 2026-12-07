import {
  Links,
  Meta,
  Outlet,
  UNSAFE_FrameworkContext,
  useLocation,
  useMatches,
} from "react-router";
import { useContext, useState } from "react";
import { SITE_SCRIPT } from "virtual:islands";
import { iconLinks } from "@drdustinedwards/site-helpers/icons";

import type { Route } from "./+types/root";
import "./app.css";
import { getEnv } from "@dustinedwards/site-runtime/context";
import { cloudflareBeaconPinned, searchForAgentsMeta } from "@dustinedwards/site-runtime/page-tags";
import { getSettings, once, siteContentContext } from "~/lib/context.server";
import { loadSettings, setting } from "~/lib/content.server";
import { getShowConfig } from "~/lib/show.server";
import { listSeasons } from "~/lib/posts.server";
import { themeInitScript } from "~/lib/theme";
import { pageDeferred } from "~/lib/hydration";
import {
  HydrationScripts,
  StreamBuffer,
  routeHydrates,
} from "@dustinedwards/site-runtime/deferred-scripts";
import { PRELOADS } from "~/lib/preloads";
import { socialLinks } from "~/lib/seo";
import { NO_PREFETCH, SITE_ORIGIN, WEB_ANALYTICS_TOKEN } from "~/lib/site";
import { LinkPrefetch } from "capsomer/react/link";
import { ErrorPage, errorTitle } from "capsomer/react/error-page";
import errorPageCss from "./error-page.css?url";
import { markup } from "capsomer/behavior/trusted-html";
import { documentAttrs } from "capsomer/behavior/document";

export const links: Route.LinksFunction = () => [
  ...iconLinks(),
  // Feed autodiscovery: the writing feed and the podcast feed (whose URL never changes).
  {
    rel: "alternate",
    type: "application/rss+xml",
    title: "Germomics: Writing",
    href: "/feed/site.xml",
  },
  {
    rel: "alternate",
    type: "application/rss+xml",
    title: "Germomics podcast",
    href: "/feed/podcast/",
  },
  ...PRELOADS.links,
];

// The title for an error the root itself shows; the public pages' is in routes/_site.tsx.
export function meta({ error }: Route.MetaArgs): Route.MetaDescriptors {
  return error ? [{ title: errorTitle(error, "Germomics") }] : [];
}

// Read once per request on first use and not awaited here, so loaders' own D1 queries share the round trip (context.server).
export const middleware: Route.MiddlewareFunction[] = [
  ({ context }, next) => {
    const env = getEnv(context);
    context.set(siteContentContext, {
      settings: once(() => loadSettings(env)),
    });
    return next();
  },
];

// The app renders the one Web Analytics beacon and the Search for Agents lines itself: every page leaves with
// no-transform (workers/app.ts untransformedPages), because Cloudflare's own injection of either drops the page's ETag.
export async function loader({ context }: Route.LoaderArgs) {
  const env = getEnv(context);
  const [settings, show, seasons] = await Promise.all([
    getSettings(context),
    getShowConfig(env),
    listSeasons(env),
  ]);
  const socials = socialLinks({
    facebook: setting(settings, "social.facebook"),
    twitter: setting(settings, "social.twitter"),
    instagram: setting(settings, "social.instagram"),
  });
  return {
    socials,
    subscribeLinks: show.subscribeLinks ?? {},
    seasons,
  };
}

export function Layout({ children }: { children: React.ReactNode }) {
  const nonce = useContext(UNSAFE_FrameworkContext)?.nonce;
  const hydrates = routeHydrates(useMatches());
  const deferred = pageDeferred(hydrates);
  const site = useLocation().pathname.startsWith("/admin") ? undefined : "germomics";
  // Whether the page is counted and offered to agents is decided once, by the document the server sent: a client
  // navigation from the admin to a public page must not make React create the beacon `<script src>`, which the page's
  // Trusted Types policy refuses. The beacon follows client navigations itself (`spa: 2`).
  const [counted] = useState(() => site !== undefined);
  return (
    <html lang="en" {...documentAttrs({ site })}>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="text-scale" content="scale" />
        {/* Brand chrome color: crystal violet in light, near-black violet in dark. */}
        <meta name="theme-color" content="#4F2D7F" media="(prefers-color-scheme: light)" />
        <meta name="theme-color" content="#120B1F" media="(prefers-color-scheme: dark)" />
        <Meta />
        <Links />
        {/* Set data-theme before paint — no flash of the wrong theme. The render's nonce lets it run. */}
        <script
          nonce={nonce}
          suppressHydrationWarning
          dangerouslySetInnerHTML={markup(themeInitScript)}
        />
        {/* A deferred page keeps its streamed loader data here until it hydrates (lib/hydration.ts). */}
        <StreamBuffer deferred={deferred} />
        {/* Every page's own script: the menus, the theme button, the share buttons and hydrate-on-intent (app/site.ts). */}
        <script {...SITE_SCRIPT} defer nonce={nonce} suppressHydrationWarning />
        {/* Public pages only: the admin is neither counted nor offered to agents. */}
        {counted &&
          searchForAgentsMeta(SITE_ORIGIN).map((line) => <meta key={line.name} {...line} />)}
        {counted && (
          <script
            {...cloudflareBeaconPinned(WEB_ANALYTICS_TOKEN)}
            nonce={nonce}
            suppressHydrationWarning
          />
        )}
      </head>
      <body>
        <LinkPrefetch exclude={NO_PREFETCH}>{children}</LinkPrefetch>
        <HydrationScripts deferred={deferred} />
      </body>
    </html>
  );
}

export default function App() {
  return <Outlet />;
}

// Capsomer's error page: never indexed, the stack only in development. Its styles load with it alone (app/error-page.css).
export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  return (
    <>
      <link rel="stylesheet" href={errorPageCss} precedence="default" />
      <ErrorPage error={error} home="/" dev={import.meta.env.DEV} />
    </>
  );
}
