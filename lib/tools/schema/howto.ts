// lib/tools/schema/howto.ts
// JSON-LD builder for HowTo schema (v1)

export function remoteSavingsCalculatorHowToSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "HowTo",
    "name": "How to calculate your remote work savings",
    "description":
      "Use the Remote Savings Calculator by WorkAnywhere.pro to estimate how much money you can save by working remotely versus working onsite.",
    "step": [
      {
        "@type": "HowToStep",
        "position": 1,
        "name": "Enter your current monthly onsite costs",
        "text":
          "Input your total monthly expenses for working onsite, including commute, meals, parking, and other work-related costs.",
      },
      {
        "@type": "HowToStep",
        "position": 2,
        "name": "Enter your estimated remote monthly costs",
        "text":
          "Input your estimated monthly expenses if you work remotely from home or a coworking space.",
      },
      {
        "@type": "HowToStep",
        "position": 3,
        "name": "Select your currency",
        "text":
          "Choose your preferred currency (USD, EUR, IDR, etc.) for the calculation.",
      },
      {
        "@type": "HowToStep",
        "position": 4,
        "name": "Review your savings breakdown",
        "text":
          "See your monthly and yearly savings, time saved from commuting, and environmental impact reduction.",
      },
    ],
    "tool": [
      {
        "@type": "SoftwareApplication",
        "name": "Remote Savings Calculator",
        "applicationCategory": "FinanceApplication",
        "operatingSystem": "All",
        "url": "https://www.workanywhere.pro/tools/remote-savings-calculator",
      },
    ],
  };
}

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
