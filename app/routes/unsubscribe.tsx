// /unsubscribe?token=...: opening the link only shows a confirm button, because mail scanners and link previews open
// every link in a message. The change happens on POST, from that button or an RFC 8058 List-Unsubscribe-Post one-click
// request, and is idempotent. noindex.
import type { Route } from "./+types/unsubscribe";
import { getEnv } from "@dustinedwards/site-runtime/context";
import { listPages } from "~/lib/newsletter.server";
import { LinkNotice } from "~/components/content/LinkNotice";

export function meta() {
  return [{ title: "Unsubscribe · Germomics" }, { name: "robots", content: "noindex" }];
}

export async function loader({ request, context }: Route.LoaderArgs) {
  return listPages.unsubscribeLoader(getEnv(context), request);
}

export async function action({ request, context }: Route.ActionArgs) {
  return listPages.unsubscribeAction(getEnv(context), request);
}

const TITLES = {
  confirm: "Unsubscribe?",
  done: "Unsubscribed",
  already: "Unsubscribed",
  invalid: "Link not recognized",
};

export default function Unsubscribe({ loaderData, actionData }: Route.ComponentProps) {
  const { status, email, token } = actionData ?? loaderData;
  return (
    <LinkNotice
      title={TITLES[status]}
      confirm={status === "confirm" ? "Unsubscribe" : undefined}
      token={token}
      links={[
        { to: "/", label: "Home" },
        { to: "/subscribe", label: "Re-subscribe" },
      ]}
    >
      {status === "confirm" && (
        <>
          Stop sending the Germomics newsletter to <strong className="gm-ink">{email}</strong>?
        </>
      )}
      {status === "done" && (
        <>
          <strong className="gm-ink">{email}</strong> has been removed from the Germomics
          newsletter.
        </>
      )}
      {status === "already" && "You’re already unsubscribed. No further emails will be sent."}
      {status === "invalid" &&
        "This unsubscribe link is missing or invalid. If you keep receiving emails, reply to one and we’ll remove you."}
    </LinkNotice>
  );
}
