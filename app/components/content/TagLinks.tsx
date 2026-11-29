import { Link } from "capsomer/react/link";

/** A post's tags as links to each tag's page; nothing when it has none. */
export function TagLinks({ tags, className }: { tags: string[]; className: string }) {
  if (!tags.length) return null;
  return (
    <ul className={className} aria-label="Tags">
      {tags.map((t) => (
        <li key={t}>
          <Link to={`/tag/${encodeURIComponent(t)}`} className="gm-tag">
            {t}
          </Link>
        </li>
      ))}
    </ul>
  );
}
