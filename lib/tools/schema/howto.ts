// lib/tools/schema/howto.ts
// JSON-LD builder for HowTo schema (v1)

export function resumeKeywordExtractorHowToSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "HowTo",
    "name": "How to extract resume keywords for remote jobs",
    "description":
      "Use the AI Resume Keyword Extractor by WorkAnywhere.pro to quickly identify important keywords in your resume for remote job applications.",
    "step": [
      {
        "@type": "HowToStep",
        "position": 1,
        "name": "Open the resume keyword extractor tool",
        "text":
          "Go to the AI Resume Keyword Extractor tool on WorkAnywhere.pro.",
        "url":
          "https://www.workanywhere.pro/tools/resume-keyword-extractor",
      },
      {
        "@type": "HowToStep",
        "position": 2,
        "name": "Paste your resume text",
        "text":
          "Paste your resume text or profile summary into the text area provided in the tool.",
      },
      {
        "@type": "HowToStep",
        "position": 3,
        "name": "Run the tool",
        "text":
          'Click the "Run tool" button to extract keywords from your resume.',
      },
      {
        "@type": "HowToStep",
        "position": 4,
        "name": "Review extracted keywords",
        "text":
          "Review the extracted keywords and use them to improve your resume and remote job applications.",
      },
    ],
    "tool": [
      {
        "@type": "SoftwareApplication",
        "name": "AI Resume Keyword Extractor",
        "applicationCategory": "WebApplication",
        "operatingSystem": "All",
        "url":
          "https://www.workanywhere.pro/tools/resume-keyword-extractor",
      },
    ],
  };
}
