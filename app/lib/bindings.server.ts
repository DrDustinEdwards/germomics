// cloudflare.config.ts names its Durable Objects by Worker name, which cf types as a bare namespace and `ctx.exports` as
// an unknown stub (a typed `cf-worker` entrypoint would make Env depend on workers/app.ts, which depends on Env). These
// give each its class: the old `wrangler types` output, kept in one place.
import type { CronLock } from "@dustinedwards/site-runtime/cron-lock/durable-object";
import type { RateLimiter } from "@dustinedwards/site-runtime/rate-limit/durable-object";
import type { Renderer } from "../../workers/app";

export const rateLimiterOf = (env: Env) =>
  env.RATE_LIMITER as unknown as DurableObjectNamespace<RateLimiter>;

export const cronLockOf = (env: Env) =>
  env.CRON_LOCK as unknown as DurableObjectNamespace<CronLock>;

export const rendererOf = (ctx: ExecutionContext) =>
  ctx.exports.Renderer as unknown as Service<Renderer>;
