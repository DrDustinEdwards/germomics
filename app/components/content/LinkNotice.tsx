import type { ReactNode } from "react";
import { Form } from "react-router";
import { Link } from "capsomer/react/link";

/** The page a mailed link opens: what it does, a confirm button while `confirm` is set, and where to go next. */
export function LinkNotice({
  title,
  children,
  confirm,
  token,
  links,
}: {
  title: string;
  children: ReactNode;
  confirm?: string;
  token?: string;
  links: { to: string; label: string }[];
}) {
  return (
    <div className="gm-notice">
      <h1 className="gm-notice-title">{title}</h1>
      <p className="gm-notice-text">{children}</p>
      {confirm ? (
        <Form method="post" className="gm-notice-form">
          <input type="hidden" name="token" value={token} />
          <button type="submit" className="gm-notice-button">
            {confirm}
          </button>
        </Form>
      ) : null}
      <div className="gm-notice-links">
        {links.map((l) => (
          <Link key={l.to} to={l.to} className="gm-link">
            {l.label}
          </Link>
        ))}
      </div>
    </div>
  );
}

export const Email = ({ email }: { email?: string }) =>
  email ? <strong className="gm-ink">{email}</strong> : <>this address</>;
