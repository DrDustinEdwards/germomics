// /subscribe/confirm?token=...: the double opt-in link mailed by /subscribe. Opening it only checks it and shows a
// confirm button, because mail scanners and link previews open every link in a message; the subscription starts on
// POST, from that button. noindex, rendered live (workers/app.ts) and never prefetched.
import type { Route } from "./+types/subscribe.confirm";
import { getEnv } from "@dustinedwards/site-runtime/context";
import { checkConfirmation, confirmSubscription, type Confirmation } from "~/lib/newsletter.server";
import { formToken } from "~/lib/body.server";
import { LinkNotice } from "~/components/content/LinkNotice";

type Result = Confirmation & { token?: string };

export function meta() {
  return [{ title: "Confirm subscription · Germomics" }, { name: "robots", content: "noindex" }];
}

export async function loader({ request, context }: Route.LoaderArgs): Promise<Result> {
  const token = new URL(request.url).searchParams.get("token");
  const result = await checkConfirmation(getEnv(context), token);
  return result.status === "confirm" && token ? { ...result, token } : result;
}

export async function action({ request, context }: Route.ActionArgs): Promise<Result> {
  return confirmSubscription(getEnv(context), await formToken(request));
}

const TITLES: Record<Result["status"], string> = {
  confirm: "Confirm your subscription",
  done: "You’re subscribed",
  expired: "This link has expired",
  invalid: "Link not recognized",
};

export default function ConfirmSubscription({ loaderData, actionData }: Route.ComponentProps) {
  const { status, email, token } = actionData ?? loaderData;
  const again = status === "expired" || status === "invalid";
  return (
    <LinkNotice
      title={TITLES[status]}
      confirm={status === "confirm" ? "Confirm subscription" : undefined}
      token={token}
      links={[
        { to: "/", label: "Home" },
        ...(again ? [{ to: "/subscribe", label: "Sign up again" }] : []),
      ]}
    >
      {status === "confirm" && (
        <>
          Send the Germomics newsletter to <strong className="gm-ink">{email}</strong>?
        </>
      )}
      {status === "done" && (
        <>
          The Germomics newsletter will be sent to <strong className="gm-ink">{email}</strong>.
          Every email has a link to unsubscribe.
        </>
      )}
      {status === "expired" &&
        "Confirmation links work for 7 days. Sign up again and we’ll send a new one."}
      {status === "invalid" &&
        "This confirmation link is missing, already used or replaced by a newer one. Sign up again for a new link."}
    </LinkNotice>
  );
}
