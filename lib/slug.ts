import slugifyLib from "slugify";

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-{2,}/g, "-");
}

export function makeSlug(str: string) {
  return slugifyLib(str, {
    lower: true,
    strict: true,
    remove: /[*+~.()'"!:@]/g,
  });
}

export function buildJobSlug(params: {
  title: string;
  company?: string | null;
  location?: string | null;
}) {
  const parts = [
    params.title,
    params.company,
    params.location,
  ]
    .filter(Boolean)
    .join(" ");

  return slugify(parts);
}

export function slugifyTitle(title: string, topic?: string): string {
  const parts = [title, topic].filter(Boolean).join(" ");
  return slugify(parts);
}

