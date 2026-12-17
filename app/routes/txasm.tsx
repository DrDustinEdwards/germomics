// /txasm - landing for the Texas Branch of the American Society for Microbiology, which germomics
// hosted for years. Prose comes from the page:txasm content block (D1, editable); a prominent CTA
// bridges to the branch's own site at txasm.org. The old /txasm/... addresses stay a 404 here, never a redirect, so
// the links germomics earned keep their value on germomics; this page lists where each kind of page lives now. ?preview shows the draft to a signed-in admin.
import { htmlToText } from "@drdustinedwards/site-helpers/text";
import { Icon, iconExternal } from "capsomer/react/icons";
import type { Route } from "./+types/txasm";
import { routePage } from "~/lib/content.server";
import { pageHead } from "~/lib/seo";
import { BodyRenderer } from "~/components/content/BodyRenderer";

// What the old germomics.com/txasm/... pages became on txasm.org.
const MOVED: ReadonlyArray<readonly [string, string]> = [
  ["Meetings, programs and abstract books", "https://txasm.org/meetings"],
  ["Newsletters", "https://txasm.org/newsletters"],
  ["Awards and awardees", "https://txasm.org/awards"],
  ["Officers", "https://txasm.org/branch-officers"],
  ["Registration", "https://txasm.org/registration"],
  ["Sponsorship", "https://txasm.org/sponsorship"],
  ["The Trail", "https://txasm.org/trail"],
  ["Contact", "https://txasm.org/contact"],
];

const TITLE = "Texas Branch of the American Society for Microbiology";

export function meta({ loaderData }: Route.MetaArgs) {
  if (!loaderData) return [{ title: TITLE }];
  const { title, description } = loaderData;
  return pageHead({ path: "/txasm", title, description });
}

export async function loader({ request, context }: Route.LoaderArgs) {
  const page = await routePage(context, request, "page:txasm");
  return {
    title: page.title || TITLE,
    description: htmlToText(page.html),
    html: page.html,
  };
}

export default function Txasm({ loaderData }: Route.ComponentProps) {
  const { title, html } = loaderData;
  return (
    <div className="gm-narrow">
      <h1 className="gm-page-title">{title}</h1>
      <div data-context="prose" className="gm-page-body">
        <BodyRenderer html={html} page />
        <ul>
          {MOVED.map(([label, href]) => (
            <li key={href}>
              <a href={href}>{label}</a>
            </li>
          ))}
        </ul>
      </div>

      <a href="https://txasm.org" className="gm-txasm-button">
        Visit txasm.org
        <Icon d={iconExternal} />
        <span className="cap-sr-only"> (another site)</span>
      </a>
    </div>
  );
}
