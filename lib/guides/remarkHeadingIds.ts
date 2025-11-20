import { visit } from "unist-util-visit";
import type { Root, Heading } from "mdast";

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\w\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .trim();
}

/**
 * Remark plugin to add IDs to headings
 */
export function remarkHeadingIds() {
  return (tree: Root) => {
    visit(tree, "heading", (node: Heading) => {
      if (node.children && node.children.length > 0) {
        const text = node.children
          .map((child) => {
            if (child.type === "text") {
              return child.value;
            }
            return "";
          })
          .join("");
        const id = slugify(text);
        if (id) {
          if (!node.data) {
            node.data = {};
          }
          (node.data as Record<string, unknown>).id = id;
          node.data.hProperties = {
            ...(node.data.hProperties as Record<string, unknown> || {}),
            id,
          };
        }
      }
    });
  };
}

