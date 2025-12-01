import { slugify } from "./stringHelpers";

const BASE_URL = "https://www.workanywhere.pro";

export function getProgrammaticSlugForRole(role: string): string {
  return slugify(role); // e.g. "data entry" -> "data-entry"
}

export function getProgrammaticPathForRole(role: string): string {
  const slug = getProgrammaticSlugForRole(role);
  return `/remote-jobs/${slug}`;
}

export function getProgrammaticCanonicalUrlForRole(role: string): string {
  const path = getProgrammaticPathForRole(role);
  return `${BASE_URL}${path}`;
}

