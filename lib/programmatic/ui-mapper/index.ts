// lib/programmatic/ui-mapper/index.ts

import { parseMarkdownToJSON } from "./markdown-to-json";
import { RoleContent } from "./schema";

export function mapMarkdownToRoleJSON(markdown: string): RoleContent {
  console.log("[ui-mapper] start");
  const json = parseMarkdownToJSON(markdown);
  console.log("[ui-mapper] done");
  return json;
}
