// The old germomics.com/txasm/... addresses, from when germomics hosted the branch's site. txasm.org maps the same
// path (it drops the /txasm prefix and finds the page), so a link or search result from then still lands on it.
import { redirect } from "react-router";
import type { Route } from "./+types/txasm.$";

export function loader({ params, request }: Route.LoaderArgs) {
  const { search } = new URL(request.url);
  return redirect(`https://txasm.org/txasm/${params["*"] ?? ""}${search}`, 301);
}
