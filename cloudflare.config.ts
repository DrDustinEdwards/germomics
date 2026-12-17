/// <reference types="node" />
import { bindings, defineConfig, exports, triggers } from "cf/config";

export default defineConfig({
  worker: {
    name: "germomics",
    // No newer than the workerd that @cloudflare/vite-plugin bundles supports, or `npm run dev` refuses to start.
    compatibilityDate: "2026-10-19",
    // global_fetch_strictly_public: a Worker on a Custom Domain that fetches its own hostname gets a 522 (Cloudflare error 522 docs); with it the site API webmention hook reads the live page through the public front door.
    compatibilityFlags: ["nodejs_compat", "enable_request_signal", "global_fetch_strictly_public"],
    entrypoint: "./workers/app.ts",
    // The Custom Domains the site is served on, as they are attached today.
    domains: ["germomics.com", "www.germomics.com"],
    // Run the Worker next to D1 (primary in ENAM, read replication off). A page render waits on D1
    // round trips, each 1-3 ms from there instead of up to 150 ms from a distant colo. Static assets
    // are still served from the visitor's colo.
    placement: {
      region: "aws:us-east-1",
    },
    // The page's edge cache (workers/app.ts, site-runtime ./edge-cache). The default export is the GATEWAY, cache
    // disabled, so it runs on every request (Carrel's API, writes, the admin and the live paths). It calls the Renderer
    // through ctx.exports with the path and query as the cache key, and the Renderer's responses are stored. Every write
    // purges the "pages" tag. No `cross_version_cache`, so the Worker version stays in the key and every deploy starts cold.
    cache: {
      enabled: true,
    },
    // Every invocation's logs are kept (head_sampling_rate 1: the site's traffic is far under Workers Logs' daily cap, and
    // a sampled request line would hide the one 5xx being looked for); a tenth of requests are traced.
    observability: {
      enabled: true,
      logs: {
        enabled: true,
        headSamplingRate: 1,
      },
      traces: {
        enabled: true,
        headSamplingRate: 0.1,
      },
    },
    // 03:17 UTC nightly: runBackup() in app/lib/backup.server.ts. Every minute: site-api maintenance,
    // the media backfill and stale renders (app/lib/cron.server.ts).
    triggers: [
      triggers.scheduled({
        schedule: "17 3 * * *",
      }),
      triggers.scheduled({
        schedule: "* * * * *",
      }),
    ],
    // Dashboard-set secrets (ADMIN_EMAIL, CO_OWNER_EMAILS, ACCESS_TEAM_DOMAIN, ACCESS_AUD, CARREL_SITE_KEY and the
    // rest) are secret_text bindings, which a deploy keeps.
    env: {
      EMAIL_FROM: bindings.text<string>("no-reply@germomics.com"),
      // Turnstile site key (public, safe to commit) of the germomics.com widget. A plain-text var set in the dashboard is
      // dropped from a deploy's config, and `cf deploy` stops on the difference, so it is declared here. The secret
      // half, TURNSTILE_SECRET_KEY, is a dashboard secret, which a deploy keeps.
      TURNSTILE_SITE_KEY: bindings.text("0x4AAAAAAGxS5X-D5t5x9XDN"),
      // The deployed commit for /health's `sha`: the deploy job's build reads GITHUB_SHA. Empty for a local build.
      DEPLOY_SHA: bindings.text(process.env.GITHUB_SHA ?? ""),
      // Native bindings, reached only via context.cloudflare.env in loaders/actions.
      DB: bindings.d1({
        name: "germomics",
        id: "fbdeae30-5986-4816-9b7c-21136d8e372c",
      }),
      APP_KV: bindings.kv({
        id: "da89f831723f4ce5802f0c877f4c2209",
      }),
      MEDIA: bindings.r2({
        name: "germomics-audio",
      }),
      BLOG_IMAGES: bindings.r2({
        name: "germomics-blog-images",
      }),
      GAME_ASSETS: bindings.r2({
        name: "germomics-game-assets",
      }),
      // Nightly D1 dumps (d1-dump). The bucket must exist before this deploys; see CLAUDE.md "Backup".
      BACKUPS: bindings.r2({
        name: "germomics-backups",
      }),
      // Email Sending (germomics.com is onboarded; DKIM and SPF on cf-bounce): the newsletter's confirmation email
      // (app/lib/newsletter.server.ts). No restriction attribute, so it can send to any subscriber.
      SEND_EMAIL: bindings.sendEmail({}),
      // Per-IP rate limits for /admin, the AI endpoint, the signup POST, game scores and Carrel's site API: site-runtime's
      // RateLimiter, exported from workers/app.ts. One SQLite-backed instance per key.
      // CronLock leases each job so one never runs twice at once; CronTicker reruns a sub-hourly job whose minute trigger
      // was missed (site-runtime ./cron-lock).
      RATE_LIMITER: bindings.durableObject({
        worker: "germomics",
        exportName: "RateLimiter",
      }),
      CRON_LOCK: bindings.durableObject({
        worker: "germomics",
        exportName: "CronLock",
      }),
      CRON_TICKER: bindings.durableObject({
        worker: "germomics",
        exportName: "CronTicker",
      }),
      // Cloudflare Images, for /media's resized copies of BLOG_IMAGES originals (app/routes/media.$.ts).
      // Each unique source and size bills once a month (5,000 free), which is why the sizes are a closed set.
      IMAGES: bindings.images({}),
      // The deployed version's id and time: /health's cron check holds a job's "never ran" warning until its first window
      // since the deploy has passed.
      CF_VERSION_METADATA: bindings.versionMetadata(),
      // CSP violation reports (/csp-report), per address. Loose, because a page tripping ten rules sends ten.
      // namespace must be unique to this site: sites in one account that share one share counters.
      CSP_REPORT_RATE_LIMIT: bindings.rateLimit({
        namespace: "7302",
        simple: {
          limit: 60,
          period: 60,
        },
      }),
      // The episode renderer reads the six drawings from static assets (app/lib/blog-diagram.server.ts).
      // The files are public either way. Without this binding, env.ASSETS does not exist, the swap
      // finds nothing, and the page keeps the Mermaid image.
      ASSETS: bindings.assets(),
    },
    // The classes already live as SQLite Durable Objects (the old `migrations` v1 and v2, now retired: moving to
    // `exports` needs no data migration). Gradual deploys are not offered for a Worker with these, so the deploy ships at 0.
    exports: {
      RateLimiter: exports.durableObject({
        storage: "sqlite",
      }),
      CronLock: exports.durableObject({
        storage: "sqlite",
      }),
      CronTicker: exports.durableObject({
        storage: "sqlite",
      }),
      default: exports.worker({
        cache: {
          enabled: false,
        },
      }),
      Renderer: exports.worker({
        cache: {
          enabled: true,
        },
      }),
    },
  },
});
