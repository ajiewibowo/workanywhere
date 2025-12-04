// lib/programmatic/seo/role-schema-composer.ts

import {
  buildRoleBreadcrumbJsonLd,
  RoleBreadcrumbJsonLdInput,
} from "@/lib/programmatic/seo/role-breadcrumb-jsonld";
import {
  buildRoleFaqJsonLd,
  RoleFaqInput,
} from "@/lib/programmatic/seo/role-faq-jsonld";

export interface RoleSchemaGraphInput {
  slug: string;
  title: string;
  skills?: string[];
  isRemoteNative?: boolean;
}

/**
 * Build object JSON-LD dengan @graph untuk:
 * - BreadcrumbList
 * - FAQPage
 *
 * Occupation schema tetap dihandle oleh helper role-jsonld.ts
 * (script terpisah), supaya tidak perlu refactor sekarang.
 */
export function buildRoleSchemaGraphForPage(
  input: RoleSchemaGraphInput
): Record<string, unknown> {
  const breadcrumbInput: RoleBreadcrumbJsonLdInput = {
    slug: input.slug,
    title: input.title,
  };

  const faqInput: RoleFaqInput = {
    title: input.title,
    skills: input.skills,
    isRemoteNative: input.isRemoteNative ?? true,
  };

  const breadcrumbSchema = buildRoleBreadcrumbJsonLd(breadcrumbInput);
  const faqSchema = buildRoleFaqJsonLd(faqInput);

  const graph: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@graph": [breadcrumbSchema, faqSchema],
  };

  return graph;
}

/**
 * Helper untuk mengubah @graph object menjadi string JSON
 * yang siap di-inject ke:
 *
 * <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />
 */
export function stringifyRoleSchemaGraphForPage(
  input: RoleSchemaGraphInput
): string {
  const graph = buildRoleSchemaGraphForPage(input);
  return JSON.stringify(graph);
}
