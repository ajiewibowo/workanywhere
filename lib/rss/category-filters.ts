import type { SupabaseClient } from "@supabase/supabase-js";

export interface CategoryConfig {
  readableName: string;
  titlePatterns: string[];
  skillKeywords: string[];
}

/**
 * Apply category filter to Supabase query
 * Filters are based on title (case-insensitive) and skills array
 */
export function getCategoryFilter(category: string): CategoryConfig | null {
  const categoryLower = category.toLowerCase();

  switch (categoryLower) {
    case "developer": {
      return {
        readableName: "Developer",
        titlePatterns: [
          "%Developer%",
          "%Software Developer%",
          "%Software Engineer%",
          "%Programmer%",
        ],
        skillKeywords: ["Developer", "Software Developer", "Software Engineer", "Programmer"],
      };
    }

    case "engineer": {
      return {
        readableName: "Engineer",
        titlePatterns: [
          "%Engineer%",
          "%SWE%",
          "%Platform Engineer%",
          "%Infrastructure Engineer%",
        ],
        skillKeywords: ["Engineer", "SWE", "Platform Engineer"],
      };
    }

    case "frontend": {
      return {
        readableName: "Frontend",
        titlePatterns: [
          "%Frontend%",
          "%Front-End%",
          "%React%",
          "%Next.js%",
          "%Vue%",
          "%Angular%",
        ],
        skillKeywords: ["Frontend", "React", "Next.js", "Vue", "Angular", "TypeScript"],
      };
    }

    case "backend": {
      return {
        readableName: "Backend",
        titlePatterns: [
          "%Backend%",
          "%Back-End%",
          "%API%",
          "%Node%",
          "%Go%",
          "%Python%",
          "%Java%",
          "%Rust%",
        ],
        skillKeywords: ["Backend", "Node", "Go", "Python", "Java", "Rust", "API"],
      };
    }

    case "fullstack": {
      return {
        readableName: "Fullstack",
        titlePatterns: ["%Fullstack%", "%Full-Stack%", "%Full Stack%"],
        skillKeywords: [],
      };
    }

    case "design": {
      return {
        readableName: "Design",
        titlePatterns: [
          "%Designer%",
          "%Design%",
          "%UI/UX%",
          "%UX%",
          "%UI%",
        ],
        skillKeywords: ["Design", "UI", "UX", "UI/UX", "Designer"],
      };
    }

    case "data-ai": {
      return {
        readableName: "Data & AI",
        titlePatterns: [
          "%Data%",
          "%ML%",
          "%AI%",
          "%Machine Learning%",
          "%Data Scientist%",
          "%Data Engineer%",
          "%Data Analyst%",
        ],
        skillKeywords: [
          "Data",
          "ML",
          "AI",
          "Machine Learning",
          "Data Scientist",
          "Data Engineer",
          "Data Analyst",
        ],
      };
    }

    case "product": {
      return {
        readableName: "Product",
        titlePatterns: [
          "%Product Manager%",
          "%Product Owner%",
          "%PM%",
          "%Product Lead%",
        ],
        skillKeywords: [],
      };
    }

    case "marketing": {
      return {
        readableName: "Marketing",
        titlePatterns: [
          "%Marketing%",
          "%Growth%",
          "%Content%",
          "%SEO%",
          "%Demand Gen%",
          "%Digital Marketing%",
        ],
        skillKeywords: [],
      };
    }

    case "sales": {
      return {
        readableName: "Sales",
        titlePatterns: [
          "%Sales%",
          "%Account Executive%",
          "%AE%",
          "%SDR%",
          "%BDR%",
          "%Business Development%",
        ],
        skillKeywords: [],
      };
    }

    case "support": {
      return {
        readableName: "Customer Support",
        titlePatterns: [
          "%Support%",
          "%Customer Support%",
          "%Customer Service%",
          "%Customer Success%",
          "%CSM%",
        ],
        skillKeywords: [],
      };
    }

    case "senior": {
      return {
        readableName: "Senior",
        titlePatterns: [
          "%Senior%",
          "%Sr.%",
          "%Lead%",
          "%Principal%",
          "%Staff Engineer%",
        ],
        skillKeywords: [],
      };
    }

    default:
      return null;
  }
}

/**
 * Apply category filter to a Supabase query
 * Combines title ILIKE filters with skills array contains filters
 */
export function applyCategoryFilter(
  query: ReturnType<SupabaseClient["from"]>,
  config: CategoryConfig
): ReturnType<SupabaseClient["from"]> {
  // Build title filter patterns
  const titleFilters = config.titlePatterns.map((pattern) => `title.ilike.${pattern}`);

  // Build skills filter patterns - using cs (contains) operator for array columns
  // Format: skills.cs.{value} means skills array contains value
  const skillsFilters = config.skillKeywords.map((keyword) => {
    return `skills.cs.{${keyword}}`;
  });

  // Combine all filters
  const allFilters = [...titleFilters, ...skillsFilters];
  
  if (allFilters.length === 0) {
    return query;
  }

  // Apply all filters in a single .or() call
  return query.or(allFilters.join(","));
}

