// lib/programmatic/slots/generator.ts

// Helper to get a safe display name for the role
function getRoleName(role: any): string {
    if (role.roleName) return role.roleName;
    if (role.title) return role.title;
    if (role.slug) {
      return role.slug
        .split("-")
        .map((part: string) => part.charAt(0).toUpperCase() + part.slice(1))
        .join(" ");
    }
    return "This role";
  }
  
  export function generateFaq(role: any, metrics: any = {}) {
    const roleName = getRoleName(role);
    const {
      topSkills = [],
      salaryLow,
      salaryHigh,
      trendLabel,
    } = metrics || {};
  
    const safeTrend = trendLabel || "Stable";
  
    return [
      {
        q: `What does a ${roleName} do?`,
        a: `${roleName}s are responsible for delivering high-quality technical outcomes within modern product and engineering teams, keeping systems reliable and aligned with business goals.`,
      },
      {
        q: `What skills are required for a ${roleName}?`,
        a:
          topSkills.length > 0
            ? `Common skills include ${topSkills.slice(0, 3).join(", ")} along with strong problem-solving and communication abilities.`
            : `Core skills typically include solid technical fundamentals, problem-solving, and clear communication.`,
      },
      {
        q: `Is the ${roleName} role in demand in ${new Date().getFullYear()}?`,
        a: `Current market data suggests this role is "${safeTrend}", reflecting ongoing hiring activity across remote-first companies.`,
      },
      {
        q: `What salary range can a remote ${roleName} expect?`,
        a:
          typeof salaryLow === "number" && typeof salaryHigh === "number"
            ? `Typical compensation ranges from $${salaryLow.toLocaleString()} to $${salaryHigh.toLocaleString()} depending on experience, seniority, and location.`
            : `Salaries vary widely based on seniority, company stage, and region, but experienced remote ${roleName}s are generally well-compensated.`,
      },
    ];
  }
  
  export function generateMarketSignals(metrics: any = {}) {
    const {
      activeRoles,
      jobsLast30d,
      trendLabel,
      topSkills = [],
    } = metrics || {};
  
    const safeActive =
      typeof activeRoles === "number" ? activeRoles : "Many";
    const safeJobs =
      typeof jobsLast30d === "number" ? jobsLast30d : "Multiple";
    const safeTrend = trendLabel || "Stable";
  
    const skillsLine =
      topSkills.length > 0
        ? `Companies frequently look for skills such as ${topSkills
            .slice(0, 3)
            .join(", ")}.`
        : `Skill requirements vary by company and tech stack.`;
  
    return [
      `${safeActive} active remote openings globally.`,
      `${safeJobs} new listings published in the last 30 days.`,
      `Market trend: ${safeTrend}.`,
      skillsLine,
    ];
  }
  
  export function generateSkillInsights(metrics: any = {}) {
    const { topSkills = [], dominantTech = [], seniority } = metrics || {};
  
    const coreSkills =
      topSkills.length > 0
        ? topSkills.slice(0, 5).join(", ")
        : "problem-solving, communication, and solid technical fundamentals";
  
    const techList =
      dominantTech.length > 0
        ? dominantTech.slice(0, 5).join(", ")
        : "modern engineering tools and platforms";
  
    const safeSeniority = seniority || "mid-level";
  
    return [
      `Core skills: ${coreSkills}.`,
      `Common technologies: ${techList}.`,
      `Typical seniority level: ${safeSeniority}.`,
    ];
  }
  
  export function generateLongForm(role: any, metrics: any = {}) {
    const roleName = getRoleName(role);
    const {
      remoteStatus,
      trendLabel,
      dominantTech = [],
      seniority,
    } = metrics || {};
  
    const safeRemote = (remoteStatus || "remote").toString().toLowerCase();
    const techList =
      dominantTech && dominantTech.length
        ? dominantTech.slice(0, 3).join(", ")
        : "modern engineering tools and platforms";
    const safeTrend = (trendLabel || "stable").toString().toLowerCase();
    const safeSeniority = (seniority || "mid-level").toString().toLowerCase();
  
    return (
      `The ${roleName} role plays a critical part in remote-first product teams. ` +
      `Professionals in this position often work in ${safeRemote} environments ` +
      `and rely on technologies such as ${techList}. ` +
      `Hiring activity for this role remains ${safeTrend}, particularly for ` +
      `candidates operating around a ${safeSeniority} level.`
    );
  }
  
  export function generatePathways(role: any, metrics: any = {}) {
    const roleName = getRoleName(role);
    const { topSkills = [], dominantTech = [] } = metrics || {};
  
    const primarySkill =
      topSkills.length > 0 ? topSkills[0] : "their core skills";
    const techPrimary =
      dominantTech.length > 0 ? dominantTech[0] : "their chosen stack";
  
    return [
      {
        title: `Senior ${roleName}`,
        description: `A natural next step after mastering core skills like ${primarySkill} and consistently delivering impact on complex projects.`,
      },
      {
        title: `${techPrimary} Specialist`,
        description: `Focus on deep technical expertise in areas such as ${dominantTech
          .slice(0, 2)
          .join(", ") || "modern backend, frontend, or cloud tooling"}.`,
      },
      {
        title: `Engineering Lead / Manager`,
        description: `For ${roleName} professionals who enjoy mentoring others, shaping technical direction, and working closely with cross-functional teams.`,
      },
    ];
  }
  