// Runtime secrets set in the Cloudflare dashboard (and in .dev.vars for local dev), never in
// cloudflare.config.ts, so `cf workers types` does not know about them. Merged into the generated global
// Env interface here so context.cloudflare.env.* stays typed. The ones every site has (ADMIN_EMAIL, the Access
// settings, OPERATOR_TOKEN, CARREL_SITE_KEY, ANTHROPIC_API_KEY, ADMIN_IDLE_SECRET, MAINTENANCE...) are site-runtime's
// SiteSecrets; this file keeps only germomics' own.
type SiteSecrets = import("@dustinedwards/site-runtime/worker").SiteSecrets;

interface Env extends SiteSecrets {
  /** Hex HMAC key for the newsletter's confirmation links (site-runtime ./signed-token). Unset closes newsletter signup. */
  SUBSCRIBE_LINK_KEY?: string;
}

declare module "virtual:islands" {
  export const SITE_SCRIPT: Readonly<{
    src: string;
    integrity?: string;
    crossOrigin?: "anonymous";
  }>;
}
