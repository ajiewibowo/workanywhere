export type RemoteJobsFaqItem = {
  question: string;
  answer: string;
};

export type RemoteJobsFaqCategoryConfig = {
  heading?: string; // Optional override for the <h2> text
  intro?: string; // Optional override for the intro paragraph
  items: RemoteJobsFaqItem[];
};

// Map from category slug to FAQ configuration
export const remoteJobsFaqConfig: Record<string, RemoteJobsFaqCategoryConfig> = {
  salesforce: {
    heading: "Salesforce Remote Jobs – Frequently Asked Questions",
    intro: "Answers to common questions about building a remote career in Salesforce administration, development, and operations.",
    items: [
      {
        question: "What Salesforce experience do I need for remote Salesforce roles?",
        answer:
          "Most remote Salesforce roles expect you to be comfortable with core Salesforce concepts like objects, fields, flows, and permissions. Admin roles focus on configuration and day-to-day operations, while developer roles require Apex, Lightning, and integrations. Job descriptions usually list which clouds and tools you should already know.",
      },
      {
        question: "Do I need Salesforce certifications for a remote Salesforce job?",
        answer:
          "Certifications such as Salesforce Administrator, Advanced Admin, Platform App Builder, or Platform Developer I can significantly strengthen your profile. Many companies treat certifications as a signal that you understand the platform fundamentals, but they still care most about real-world experience and your ability to solve business problems.",
      },
      {
        question: "How does working remotely affect Salesforce collaboration?",
        answer:
          "Remote Salesforce teams rely heavily on documentation, async communication, and clear change management. You will often work through tickets, sprint boards, and release pipelines instead of ad-hoc office conversations. Being disciplined with testing, sandboxes, and deployment processes is especially important in a distributed environment.",
      },
    ],
  },

  react: {
    heading: "React Remote Jobs – Frequently Asked Questions",
    intro: "Frequently asked questions about working in remote React developer roles.",
    items: [
      {
        question: "What skills do companies expect for remote React developer roles?",
        answer:
          "Beyond core React knowledge (components, hooks, state management), most companies expect solid JavaScript/TypeScript skills, familiarity with modern tooling (bundlers, testing libraries), and experience working with APIs. Many teams also use Next.js or similar frameworks, so experience with SSR and routing is a plus.",
      },
      {
        question: "How can I stand out when applying for remote React jobs?",
        answer:
          "A strong portfolio of live projects, GitHub repos, or contributions to existing codebases can help you stand out. Employers like to see that you can ship user-facing features, work within a design system, and communicate clearly in written form—especially when the team is distributed across time zones.",
      },
      {
        question: "Do remote React roles require full-time overlap in one time zone?",
        answer:
          "It depends on the company. Some teams require several hours of overlap with a specific time zone to support pairing and daily stand-ups, while others are mostly async. Most job descriptions on WorkAnywhere.pro include information about preferred time zones or regions so you can quickly check whether there is enough overlap with your schedule.",
      },
    ],
  },

  typescript: {
    heading: "TypeScript Remote Jobs – Frequently Asked Questions",
    intro: "Answers to common questions about remote roles that use TypeScript in modern web and backend stacks.",
    items: [
      {
        question: "Why do companies prefer TypeScript for remote teams?",
        answer:
          "TypeScript helps remote teams move faster with fewer regressions because types make it easier to understand code written by others. Strong typing improves IDE support, refactoring, and code review, which is especially valuable when many contributors are working asynchronously across time zones.",
      },
      {
        question: "What background is useful for remote TypeScript roles?",
        answer:
          "A solid foundation in JavaScript plus experience with at least one major framework (such as React, Next.js, or Node.js backends) is usually expected. Familiarity with typing patterns, generics, and working with third-party type definitions is helpful when collaborating on large codebases.",
      },
      {
        question: "How can I show that I am ready for a remote TypeScript position?",
        answer:
          "Having well-typed side projects, contributions to open-source TypeScript libraries, or experience introducing TypeScript to an existing JavaScript codebase can be compelling. In your applications, highlight examples where types helped your team catch bugs early or improve the developer experience.",
      },
    ],
  },

  javascript: {
    heading: "JavaScript Remote Jobs – Frequently Asked Questions",
    intro: "Common questions for candidates exploring remote JavaScript developer roles.",
    items: [
      {
        question: "What kinds of remote JavaScript roles exist?",
        answer:
          "Remote JavaScript roles range from frontend engineering to full-stack and Node.js backend positions. Some roles focus on product UI, while others work on internal tools, APIs, or platform infrastructure. The common thread is using JavaScript or TypeScript as a primary language across the stack.",
      },
      {
        question: "What should I focus on to get a remote JavaScript job?",
        answer:
          "Focus on fundamentals: the language itself, browser APIs, asynchronous patterns, and how JavaScript behaves in real applications. Pair that with at least one major framework (React, Vue, or similar) and a basic understanding of testing, performance, and accessibility.",
      },
      {
        question: "How important is testing for remote JavaScript roles?",
        answer:
          "Testing is especially important for distributed teams. Many companies expect experience with unit tests and possibly integration or end-to-end tests. Demonstrating that you can write maintainable, well-tested JavaScript helps build trust when your teammates might not share the same working hours.",
      },
    ],
  },

  "product-manager": {
    heading: "Product Manager Remote Jobs – Frequently Asked Questions",
    intro: "Guidance for product managers considering or already working in remote-first teams.",
    items: [
      {
        question: "What does a remote product manager do day to day?",
        answer:
          "Remote product managers still own discovery, prioritization, and delivery, but they rely more heavily on written communication and async rituals. You will spend time talking to customers, collaborating with design and engineering, writing clear specs, and keeping stakeholders aligned across time zones.",
      },
      {
        question: "What skills are critical for remote product management?",
        answer:
          "Strong communication, structured thinking, and the ability to make decisions with incomplete information are essential. Remote PMs also need to be comfortable facilitating async discussions, running lightweight experiments, and choosing the right level of process for a distributed team.",
      },
      {
        question: "Do remote PM roles require previous startup or remote experience?",
        answer:
          "Many companies value prior startup or remote experience, but it is not always mandatory. If you have experience leading cross-functional projects, shipping features with measurable impact, and working with distributed stakeholders, highlight those examples in your applications.",
      },
    ],
  },

  "customer-support": {
    heading: "Customer Support Remote Jobs – Frequently Asked Questions",
    intro: "FAQs for candidates interested in remote customer support or customer experience roles.",
    items: [
      {
        question: "What does a remote customer support role typically involve?",
        answer:
          "Remote customer support roles usually involve helping customers via chat, email, or video calls. You may troubleshoot issues, answer questions about the product, and escalate complex problems to other teams. Many companies also expect you to document recurring issues and suggest improvements to the product or help center.",
      },
      {
        question: "Do I need previous support experience to work in remote customer support?",
        answer:
          "Previous support experience is helpful but not always required. Strong written communication, empathy, and patience are critical. If you have experience helping users, teaching, or working in a service-oriented role, you can often translate those skills into a remote support position.",
      },
      {
        question: "How do time zones affect remote customer support roles?",
        answer:
          "Many support teams hire for specific shifts to provide coverage across time zones. Some roles focus on a single region, while others rotate or offer follow-the-sun coverage. Job descriptions on WorkAnywhere.pro typically specify the preferred time zone or working hours.",
      },
    ],
  },

  marketing: {
    heading: "Marketing Remote Jobs – Frequently Asked Questions",
    intro: "Frequently asked questions about building a remote career in marketing.",
    items: [
      {
        question: "What types of remote marketing roles are there?",
        answer:
          "Remote marketing roles span content, lifecycle, growth, performance, product marketing, and more. Some positions are highly analytical and experiment-focused, while others emphasize storytelling, positioning, and brand building.",
      },
      {
        question: "How can I demonstrate impact in a remote marketing role?",
        answer:
          "Highlight specific campaigns or experiments where you moved key metrics such as sign-ups, retention, or revenue. Be clear about what you owned, what you tested, and what you learned. Remote teams appreciate marketers who can communicate impact in a data-informed, succinct way.",
      },
      {
        question: "Do remote marketing roles require deep product or technical knowledge?",
        answer:
          "The level of technical depth varies by role. Growth and product marketing roles often require understanding how the product works and how it is implemented, while content or brand roles may focus more on messaging and storytelling. In all cases, curiosity about the product and users is a strong plus.",
      },
    ],
  },

  sales: {
    heading: "Remote Sales Jobs – Frequently Asked Questions",
    intro: "FAQ for account executives, SDRs, and sales leaders working in remote-first teams.",
    items: [
      {
        question: "How does remote sales differ from traditional in-office sales?",
        answer:
          "Remote sales relies more on digital channels—email, video calls, and async communication—rather than in-person meetings. You will still prospect, qualify, run demos, and close deals, but you'll need to be comfortable building relationships and trust entirely online.",
      },
      {
        question: "What tools do remote sales teams commonly use?",
        answer:
          "Most remote sales teams rely on CRM systems, outreach or sequencing tools, call recording, and revenue intelligence platforms. Familiarity with these tools, plus good note-taking and follow-up habits, helps you ramp quickly in a distributed environment.",
      },
      {
        question: "Can I succeed in remote sales without previous remote experience?",
        answer:
          "Yes. If you already have a track record of hitting quota and managing a healthy pipeline, those results translate well to remote roles. Emphasize how you organize your day, keep your CRM updated, and collaborate with marketing and success teams even when you are not in the same office.",
      },
    ],
  },

  "account-management": {
    heading: "Remote Account Management Jobs – Frequently Asked Questions",
    intro: "Questions and answers for candidates exploring remote account manager and customer success roles.",
    items: [
      {
        question: "What does a remote account manager do?",
        answer:
          "Remote account managers own relationships with existing customers, helping them get value from the product and identifying opportunities to expand usage. You will meet with customers over video, coordinate internally to solve problems, and keep stakeholders aligned on goals and outcomes.",
      },
      {
        question: "What skills are important for remote account management?",
        answer:
          "Strong relationship-building, clear communication, organization, and a consultative mindset are key. Remote account managers also need to be comfortable running structured calls, following up with written summaries, and collaborating with support, product, and sales teams.",
      },
      {
        question: "Do remote account managers have strict time zone requirements?",
        answer:
          "Time zone expectations depend on the customer base. Some roles focus on a specific region, while others handle a global book of business. Job listings usually mention preferred regions or working hours so you can apply for roles that fit your availability.",
      },
    ],
  },

  "customer-relationship-management": {
    heading: "Customer Relationship Management Remote Jobs – Frequently Asked Questions",
    intro: "FAQ for candidates working with CRM platforms and customer data in remote teams.",
    items: [
      {
        question: "What kinds of remote CRM roles are available?",
        answer:
          "Remote CRM roles can include operations, lifecycle marketing, marketing automation, and analytics. You may be responsible for managing customer data, building segments, automating campaigns, and reporting on engagement and retention.",
      },
      {
        question: "Do I need experience with a specific CRM tool for these roles?",
        answer:
          "Many roles ask for experience with a particular CRM or marketing automation platform, such as Salesforce, HubSpot, or similar systems. However, the underlying concepts—data hygiene, segmentation, and lifecycle flows—transfer across tools, so your skills may be portable even if the exact platform differs.",
      },
      {
        question: "How do remote CRM teams collaborate effectively?",
        answer:
          "Remote CRM teams rely on clear documentation, shared dashboards, and async updates on experiments and campaigns. Being able to explain complex data setups in simple language and keep stakeholders informed is critical when your collaborators are in different time zones.",
      },
    ],
  },
};

