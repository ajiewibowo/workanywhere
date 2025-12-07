// Helper function to get sample role page content for QA

export async function getRolePageSample(): Promise<{
  slug: string;
  content: string;
} | null> {
  // Return a sample role page content for testing
  return {
    slug: "remote-software-engineer",
    content: `# Remote Software Engineer

A remote software engineer designs, develops, and maintains software applications from anywhere in the world. They work with programming languages, frameworks, and tools to build scalable solutions.

## Key Responsibilities

- Write clean, maintainable code
- Collaborate with cross-functional teams
- Debug and fix issues
- Review code from peers
- Deploy applications to production

## Required Skills

- Proficiency in programming languages (JavaScript, Python, Java, etc.)
- Understanding of software development lifecycle
- Experience with version control systems
- Strong problem-solving abilities
- Good communication skills

## Benefits of Remote Work

Remote software engineers enjoy flexibility, work-life balance, and the ability to work from anywhere. Many companies offer competitive salaries and benefits for remote positions.`,
  };
}

