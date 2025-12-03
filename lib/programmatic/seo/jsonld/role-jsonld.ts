import { buildBreadcrumbs } from "./breadcrumbs";
import { buildRoleSchema } from "./role-schema";
import { buildJobPostingAggregate } from "./jobposting";
import { buildFaq } from "./faq";

export function buildRoleJsonLd({
  role,
  description,
  skills,
  coreTech,
  seniority,
  remoteFriendly,
  salary,
  jobCount,
}: any) {
  return {
    "@context": "https://schema.org",
    "@graph": [
      buildBreadcrumbs(role),
      buildRoleSchema({
        role,
        description,
        skills,
        coreTech,
        seniority,
        remoteFriendly,
      }),
      buildJobPostingAggregate({
        role,
        salary,
        jobCount,
      }),
      buildFaq(role),
    ],
  };
}
