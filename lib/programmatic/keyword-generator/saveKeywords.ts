import fs from "fs";
import path from "path";

export function saveKeywords(slug: string, keywords: string[]) {
  const filePath = path.join(
    process.cwd(),
    "lib/programmatic/keywords/debug",
    `${slug}.json`
  );

  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(
    filePath,
    JSON.stringify(
      {
        slug,
        count: keywords.length,
        keywords,
      },
      null,
      2
    )
  );
}
