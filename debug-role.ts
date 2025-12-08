import { getRoleConfig } from "./lib/programmatic/role-factory/RoleFactory";

const slugs = [
  "software-engineer",
  "remote-software-engineer",
  "product-manager",
  "remote-product-manager",
];

for (const slug of slugs) {
  const result = getRoleConfig(slug);
  console.log(slug, "→", result ? "FOUND" : "NOT FOUND");
}
