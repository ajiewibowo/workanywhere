// lib/tools/templates/index.ts
// Central export for all tool templates

import { jobTitleNormalizer } from "./normalizer";
import { keywordExtractor } from "./keyword-extractor";

export const toolTemplates = {
  "job-title-normalizer": jobTitleNormalizer,
  "resume-keyword-extractor": keywordExtractor,
};
