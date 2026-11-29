// Privacy and terms: the last-saved date and a "draft, not legal advice" banner above the page body.
import { Icon, iconInfo } from "capsomer/react/icons";
import { formatDate } from "capsomer/behavior/time";
import { BodyRenderer } from "~/components/content/BodyRenderer";

function ReviewBanner() {
  return (
    <aside role="note" className="gm-legal-draft">
      <p className="gm-legal-draft-title">
        <Icon d={iconInfo} /> Draft, pending review
      </p>
      <p className="gm-legal-draft-text">
        This is a plain-language draft, not legal advice. A lawyer has not reviewed it.
      </p>
    </aside>
  );
}

export function LegalPage({
  title,
  html,
  updatedAt,
}: {
  title: string;
  html: string;
  updatedAt?: string;
}) {
  return (
    <article data-context="prose" className="gm-legal">
      <h1 className="gm-legal-title">{title}</h1>
      {updatedAt ? (
        <p className="gm-legal-updated">
          Last updated: {formatDate(`${updatedAt.slice(0, 10)}T00:00:00Z`, { zone: "UTC" })}
        </p>
      ) : null}
      <ReviewBanner />
      <BodyRenderer html={html} page />
    </article>
  );
}
