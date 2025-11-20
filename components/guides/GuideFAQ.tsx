import { type GuideFrontmatter } from "@/lib/guides/getGuide";

interface GuideFAQProps {
  frontmatter: GuideFrontmatter;
  content: string;
}

export function GuideFAQ({ frontmatter, content }: GuideFAQProps) {
  // Extract FAQ questions from content (looking for H2/H3 headings that might be questions)
  // This is a simple implementation - you can enhance it to parse actual FAQ sections
  const faqQuestions = extractFAQQuestions(content);

  if (faqQuestions.length === 0) {
    return null;
  }

  const baseUrl = "https://www.workanywhere.pro";
  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqQuestions.map((q) => ({
      "@type": "Question",
      name: q.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: q.answer,
      },
    })),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />
    </>
  );
}

function extractFAQQuestions(content: string): Array<{ question: string; answer: string }> {
  // Simple FAQ extraction - looks for patterns like "## Question?" followed by content
  // This is a basic implementation - enhance based on your MDX structure
  const questions: Array<{ question: string; answer: string }> = [];
  
  // Look for headings that end with "?" which are likely FAQ questions
  const faqPattern = /^##\s+(.+?\?)\s*\n([\s\S]*?)(?=^##|$)/gm;
  let match;

  while ((match = faqPattern.exec(content)) !== null) {
    const question = match[1].trim();
    const answer = match[2].trim().substring(0, 500); // Limit answer length
    
    if (answer) {
      questions.push({ question, answer });
    }
  }

  return questions.slice(0, 10); // Limit to 10 FAQs
}

