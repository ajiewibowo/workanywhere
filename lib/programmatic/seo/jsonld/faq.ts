export function buildFaq(role: string) {
  return {
    "@type": "FAQPage",
    "mainEntity": [
      {
        "@type": "Question",
        "name": `What does a ${role} do?`,
        "acceptedAnswer": {
          "@type": "Answer",
          "text": `A ${role} works on software development and remote collaboration depending on the specific responsibilities.`
        }
      },
      {
        "@type": "Question",
        "name": `Is ${role} suitable for remote work?`,
        "acceptedAnswer": {
          "@type": "Answer",
          "text": `Yes, ${role} roles are commonly performed remotely and are in high demand globally.`
        }
      },
      {
        "@type": "Question",
        "name": `What skills are required for a ${role}?`,
        "acceptedAnswer": {
          "@type": "Answer",
          "text": `Core skills usually include APIs, databases, cloud infrastructure, and problem-solving abilities.`
        }
      }
    ]
  };
}
