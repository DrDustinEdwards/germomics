// Double opt-in over `subscribers` (site-runtime's ./newsletter): an address stays pending until its owner opens the mailed signed link, and an unsubscribed one needs that confirmation too.
import {
  newsletter,
  newsletterPages,
  type Confirmation,
} from "@dustinedwards/site-runtime/newsletter";
import {
  drizzleSubscriberStore,
  unsubscribeFlow,
} from "@dustinedwards/site-runtime/newsletter-drizzle";
import { sendEmail } from "@dustinedwards/site-runtime/email";
import { renderEmail, verification } from "capsomer/email";
import { getDb } from "~/db/index.server";
import { subscribers } from "~/db/schema";
import { PUBLIC_FORM } from "~/lib/body.server";
import { SITE_ORIGIN } from "~/lib/site";

export type { Confirmation };

// This site's table has one confirmation column, consented_at.
const store = (env: Env) =>
  drizzleSubscriberStore(getDb(env), subscribers, { confirmed: ["consentedAt"] });

function list(env: Env) {
  return newsletter({
    store: store(env),
    keys: [env.SUBSCRIBE_LINK_KEY],
    origin: SITE_ORIGIN,
    async send({ email, url, token, expiresIn }) {
      if (!env.SEND_EMAIL || !env.EMAIL_FROM?.trim()) return false;
      const mail = renderEmail(verification, {
        brand: { name: "Germomics", family: "purple" },
        to: email,
        url,
        expiresIn,
        copy: {
          subject: "Confirm your Germomics newsletter subscription",
          heading: "Confirm your subscription",
          intro: `Someone asked for the Germomics newsletter to be sent to ${email}. Confirm to start receiving it.`,
          button: "Confirm subscription",
          ignore:
            "If this was not you, ignore this message. Nothing more is sent to this address unless it is confirmed.",
        },
      });
      const from = { email: env.EMAIL_FROM, name: "Germomics" };
      return (
        await sendEmail(env.SEND_EMAIL, { from, to: email, ...mail }, { secrets: [url, token] })
      ).sent;
    },
  });
}

/** "sent" also answers an address already on the list or mailed in the last few minutes (no mail goes; the page says the same, revealing nothing). */
export async function requestSubscription(
  env: Env,
  email: string,
  now = new Date(),
): Promise<"sent" | "unavailable"> {
  if (!env.SEND_EMAIL || !env.EMAIL_FROM?.trim()) return "unavailable";
  return list(env).request(email, now);
}

/** The two link pages' loaders and actions (site-runtime's ./newsletter). */
export const listPages = newsletterPages({
  list,
  unsubscribing: (env: Env) => unsubscribeFlow(getDb(env), subscribers, store(env)),
  formBytes: PUBLIC_FORM,
});
