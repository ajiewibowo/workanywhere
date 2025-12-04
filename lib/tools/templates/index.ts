// lib/tools/templates/index.ts
// Central export for all tool templates

import { jobTitleNormalizer } from "./normalizer";
import { keywordExtractor } from "./keyword-extractor";
import { remoteSavingsCalculator } from "./remote-savings-calculator";
import { timeZoneOverlapCalculator } from "./time-zone-overlap";

export const toolTemplates = {
  "job-title-normalizer": jobTitleNormalizer,
  "resume-keyword-extractor": keywordExtractor,
  "remote-savings-calculator": remoteSavingsCalculator,
  "time-zone-overlap": timeZoneOverlapCalculator,
};
