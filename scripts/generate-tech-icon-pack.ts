import fs from 'fs';
import path from 'path';

interface MissingTech {
  raw: string;
  suggestedId: string;
  label: string;
  count: number;
}

// Load top missing tech from JSON file
function loadTopMissingTech(limit: number): MissingTech[] {
  const jsonPath = path.join(process.cwd(), 'tmp', 'missing-tech-icons.json');
  const data = JSON.parse(fs.readFileSync(jsonPath, 'utf-8'));
  return data.missingByFrequency.slice(0, limit);
}

// Generate SVG content based on tech spec
function generateSvgContent(spec: MissingTech): string {
  const id = spec.suggestedId;
  const label = spec.label;

  // SVG header
  const header = `<svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">`;
  const footer = `</svg>`;

  let content = '';

  // Collaboration & Project Management
  if (id === 'slack') {
    content = `
  <!-- Chat bubbles representing collaboration -->
  <rect x="8" y="14" width="16" height="12" rx="3" fill="#E01E5A"/>
  <rect x="24" y="22" width="16" height="12" rx="3" fill="#36C5F0"/>
  <circle cx="14" cy="30" r="2" fill="#ECB22E"/>
  <circle cx="32" cy="16" r="2" fill="#2EB67D"/>`;
  } else if (id === 'jira') {
    content = `
  <!-- Ticket/card shape -->
  <path d="M24 8l12 12-12 12-12-12 12-12z" fill="#0052CC"/>
  <rect x="20" y="20" width="8" height="8" rx="1" fill="#2684FF"/>`;
  } else if (id === 'asana') {
    content = `
  <!-- Three dots forming triangle -->
  <circle cx="24" cy="14" r="5" fill="#F06A6A"/>
  <circle cx="16" cy="28" r="5" fill="#FFB946"/>
  <circle cx="32" cy="28" r="5" fill="#7EE2B8"/>`;
  } else if (id === 'notion') {
    content = `
  <!-- Document with fold -->
  <path d="M14 8h16l4 4v24H14V8z" fill="#000000"/>
  <path d="M30 8v4h4l-4-4z" fill="#FFFFFF" opacity="0.3"/>
  <path d="M18 18h16M18 24h16M18 30h10" stroke="#FFFFFF" stroke-width="2"/>`;
  } else if (id === 'confluence') {
    content = `
  <!-- Pages stacked -->
  <rect x="10" y="16" width="20" height="24" rx="2" fill="#0052CC"/>
  <rect x="18" y="8" width="20" height="24" rx="2" fill="#2684FF"/>
  <path d="M22 18h10M22 24h10M22 30h6" stroke="white" stroke-width="1.5"/>`;
  } else if (id === 'linear') {
    content = `
  <!-- Linear progression icon -->
  <circle cx="12" cy="24" r="4" fill="#5E6AD2"/>
  <circle cx="24" cy="18" r="4" fill="#7E8AE8"/>
  <circle cx="36" cy="24" r="4" fill="#A0ABF5"/>
  <path d="M15 23l6-4M27 19l6 4" stroke="#5E6AD2" stroke-width="2"/>`;
  } else if (id === 'clickup') {
    content = `
  <!-- Checkmark in rounded shape -->
  <rect x="8" y="8" width="32" height="32" rx="8" fill="#7B68EE"/>
  <path d="M16 24l6 6 10-12" stroke="white" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`;
  } else if (id === 'airtable') {
    content = `
  <!-- Grid/table with color -->
  <rect x="8" y="12" width="32" height="24" rx="2" fill="#FCB400"/>
  <path d="M8 18h32M8 24h32M8 30h32M18 12v24M28 12v24" stroke="#000000" stroke-width="1.5" opacity="0.2"/>`;
  }

  // Office & Productivity
  else if (id === 'excel' || id === 'microsoft-excel') {
    content = `
  <!-- Spreadsheet grid -->
  <rect x="10" y="12" width="28" height="24" rx="2" fill="#217346"/>
  <path d="M10 18h28M10 24h28M10 30h28M18 12v24M26 12v24M34 12v24" stroke="white" stroke-width="1.5"/>`;
  } else if (id === 'google-sheets') {
    content = `
  <!-- Sheet with Google colors -->
  <rect x="10" y="12" width="28" height="24" rx="2" fill="#0F9D58"/>
  <path d="M10 18h28M10 24h28M10 30h28M18 12v24M26 12v24" stroke="white" stroke-width="1.5"/>`;
  } else if (id === 'powerpoint') {
    content = `
  <!-- Presentation slide -->
  <rect x="10" y="10" width="28" height="24" rx="2" fill="#D24726"/>
  <rect x="14" y="14" width="8" height="6" fill="white" opacity="0.9"/>
  <rect x="14" y="22" width="20" height="2" fill="white" opacity="0.7"/>
  <rect x="14" y="26" width="20" height="2" fill="white" opacity="0.7"/>`;
  } else if (id === 'microsoft-word') {
    content = `
  <!-- Document icon -->
  <path d="M14 8h16l4 4v28H14V8z" fill="#2B579A"/>
  <path d="M30 8v4h4l-4-4z" fill="#FFFFFF" opacity="0.3"/>
  <path d="M18 20h16M18 26h16M18 32h10" stroke="white" stroke-width="2"/>`;
  } else if (id === 'google-workspace' || id === 'google-suite') {
    content = `
  <!-- Google G -->
  <circle cx="24" cy="24" r="14" fill="#4285F4"/>
  <path d="M24 14v10h10a10 10 0 01-20 0 10 10 0 0120 0z" fill="white"/>
  <rect x="24" y="24" width="10" height="4" fill="#EA4335"/>`;
  } else if (id === 'microsoft-office' || id === 'microsoft-office-suite') {
    content = `
  <!-- Office logo squares -->
  <rect x="10" y="10" width="12" height="12" fill="#D24726"/>
  <rect x="26" y="10" width="12" height="12" fill="#217346"/>
  <rect x="10" y="26" width="12" height="12" fill="#2B579A"/>
  <rect x="26" y="26" width="12" height="12" fill="#FCB400"/>`;
  } else if (id === 'google-slides') {
    content = `
  <!-- Slide deck -->
  <rect x="10" y="12" width="28" height="24" rx="2" fill="#FBBC04"/>
  <rect x="14" y="16" width="10" height="7" fill="white" opacity="0.9"/>
  <rect x="14" y="25" width="20" height="2" fill="white" opacity="0.7"/>
  <rect x="14" y="29" width="14" height="2" fill="white" opacity="0.7"/>`;
  } else if (id === 'sharepoint') {
    content = `
  <!-- Share/network nodes -->
  <circle cx="24" cy="12" r="4" fill="#0078D4"/>
  <circle cx="12" cy="30" r="4" fill="#0078D4"/>
  <circle cx="36" cy="30" r="4" fill="#0078D4"/>
  <path d="M22 15l-8 12M26 15l8 12" stroke="#0078D4" stroke-width="2"/>`;
  } else if (id === 'canva') {
    content = `
  <!-- Design palette -->
  <circle cx="24" cy="24" r="14" fill="#00C4CC"/>
  <path d="M18 18l12 12M30 18l-12 12" stroke="white" stroke-width="3" stroke-linecap="round"/>`;
  }

  // DevOps & Cloud
  else if (id === 'github-actions') {
    content = `
  <!-- Automation/workflow -->
  <circle cx="14" cy="14" r="4" fill="#2088FF"/>
  <circle cx="34" cy="14" r="4" fill="#2088FF"/>
  <circle cx="24" cy="34" r="4" fill="#2088FF"/>
  <path d="M17 16l4 4M31 16l-4 4M22 32l-6-12M26 32l6-12" stroke="#2088FF" stroke-width="2"/>`;
  } else if (id === 'ci-cd') {
    content = `
  <!-- Infinity loop for CI/CD -->
  <path d="M14 24c0-5 4-9 9-9s9 4 9 9-4 9-9 9-9-4-9-9z" stroke="#10B981" stroke-width="3" fill="none"/>
  <path d="M34 24c0 5-4 9-9 9" stroke="#10B981" stroke-width="3" fill="none"/>
  <circle cx="14" cy="24" r="3" fill="#10B981"/>
  <circle cx="34" cy="24" r="3" fill="#10B981"/>`;
  } else if (id === 'argocd') {
    content = `
  <!-- GitOps arrows -->
  <circle cx="24" cy="24" r="12" fill="#EF7B4D"/>
  <path d="M24 16v16M16 24h16" stroke="white" stroke-width="2"/>
  <path d="M24 16l-4 4M24 16l4 4M16 24l4-4M16 24l4 4" stroke="white" stroke-width="2"/>`;
  } else if (id === 'terraform') {
    content = `
  <!-- T shape infrastructure -->
  <path d="M12 12l8 4v16l-8-4V12z" fill="#5C4EE5"/>
  <path d="M24 16l8 4v16l-8-4V16z" fill="#7B42BC"/>
  <path d="M24 8l8 4v8l-8-4V8z" fill="#4040B2"/>`;
  } else if (id === 'helm') {
    content = `
  <!-- Ship helm wheel -->
  <circle cx="24" cy="24" r="12" stroke="#0F1689" stroke-width="2" fill="none"/>
  <circle cx="24" cy="24" r="3" fill="#0F1689"/>
  <path d="M24 12v24M12 24h24M17 17l14 14M31 17L17 31" stroke="#0F1689" stroke-width="2"/>`;
  } else if (id === 'cloudformation') {
    content = `
  <!-- Cloud with layers -->
  <path d="M36 28c0-2-1-3-3-3-1-4-4-7-8-7-3 0-6 2-7 5-3 0-5 2-5 5s2 5 5 5h16c2 0 4-2 4-5z" fill="#FF9900"/>
  <path d="M18 24h12M18 28h12M18 32h8" stroke="#232F3E" stroke-width="1.5"/>`;
  } else if (id === 'pulumi') {
    content = `
  <!-- Stacked layers -->
  <rect x="12" y="20" width="24" height="4" rx="2" fill="#8A3391"/>
  <rect x="12" y="26" width="24" height="4" rx="2" fill="#F26E7E"/>
  <rect x="12" y="32" width="24" height="4" rx="2" fill="#F7BF2A"/>`;
  } else if (id === 'gitlab-ci-cd') {
    content = `
  <!-- Pipeline -->
  <path d="M24 8l-8 12h16L24 8z" fill="#FC6D26"/>
  <path d="M16 20l-4 8 12 12 12-12-4-8H16z" fill="#E24329"/>`;
  } else if (id === 'vercel') {
    content = `
  <!-- Triangle -->
  <path d="M24 10l18 28H6L24 10z" fill="#000000"/>`;
  }

  // Data & Observability
  else if (id === 'grafana') {
    content = `
  <!-- Dashboard with graph -->
  <rect x="8" y="12" width="32" height="24" rx="2" fill="#F46800"/>
  <path d="M12 28l4-6 4 3 4-8 4 4 4-6" stroke="white" stroke-width="2" fill="none" stroke-linejoin="round"/>
  <circle cx="12" cy="28" r="1.5" fill="white"/>
  <circle cx="32" cy="15" r="1.5" fill="white"/>`;
  } else if (id === 'prometheus') {
    content = `
  <!-- Flame/fire icon -->
  <path d="M24 8c-2 4-4 8-4 12 0 4 2 8 4 10 2-2 4-6 4-10 0-4-2-8-4-12z" fill="#E6522C"/>
  <circle cx="24" cy="28" r="8" fill="#F58E3C"/>
  <path d="M24 20c-2 0-3 2-3 4s1 4 3 4 3-2 3-4-1-4-3-4z" fill="#FFFFFF"/>`;
  } else if (id === 'datadog') {
    content = `
  <!-- Dog head minimal -->
  <circle cx="24" cy="24" r="14" fill="#632CA6"/>
  <circle cx="19" cy="22" r="2" fill="white"/>
  <circle cx="29" cy="22" r="2" fill="white"/>
  <path d="M18 30c0-3 2-5 6-5s6 2 6 5" stroke="white" stroke-width="2" fill="none"/>
  <path d="M14 16l-3-6M34 16l3-6" stroke="#632CA6" stroke-width="3" stroke-linecap="round"/>`;
  } else if (id === 'sentry') {
    content = `
  <!-- Abstract eye/monitoring -->
  <circle cx="24" cy="24" r="14" fill="#362D59"/>
  <ellipse cx="24" cy="24" rx="10" ry="6" fill="#FB4226"/>
  <circle cx="24" cy="24" r="4" fill="white"/>`;
  } else if (id === 'new-relic') {
    content = `
  <!-- Monitoring waves -->
  <path d="M8 24l6-8 6 4 6-8 6 4 6-8" stroke="#00AC69" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M8 32l6-6 6 3 6-6 6 3 6-6" stroke="#1CE783" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
  } else if (id === 'opentelemetry') {
    content = `
  <!-- Telemetry signal -->
  <circle cx="24" cy="24" r="4" fill="#F5A800"/>
  <circle cx="24" cy="24" r="10" stroke="#F5A800" stroke-width="2" fill="none"/>
  <circle cx="24" cy="24" r="16" stroke="#F5A800" stroke-width="1.5" fill="none" opacity="0.5"/>`;
  } else if (id === 'clickhouse') {
    content = `
  <!-- Database with lightning -->
  <rect x="10" y="14" width="28" height="20" rx="2" fill="#FFCC00"/>
  <path d="M24 18l-4 8h3v6l4-8h-3v-6z" fill="#FF3939"/>`;
  } else if (id === 'elk-stack') {
    content = `
  <!-- Stacked logs -->
  <rect x="10" y="12" width="28" height="4" rx="1" fill="#00BFB3"/>
  <rect x="10" y="18" width="28" height="4" rx="1" fill="#F04E98"/>
  <rect x="10" y="24" width="28" height="4" rx="1" fill="#FEC514"/>
  <rect x="10" y="30" width="28" height="4" rx="1" fill="#00BFB3"/>`;
  } else if (id === 'oracle') {
    content = `
  <!-- Database cylinder -->
  <ellipse cx="24" cy="16" rx="12" ry="5" fill="#C74634"/>
  <rect x="12" y="16" width="24" height="16" fill="#C74634"/>
  <ellipse cx="24" cy="32" rx="12" ry="5" fill="#E57255"/>`;
  } else if (id === 'hadoop') {
    content = `
  <!-- Elephant minimal -->
  <circle cx="20" cy="20" r="8" fill="#FFDC00"/>
  <circle cx="32" cy="24" r="6" fill="#FFDC00"/>
  <rect x="14" y="26" width="4" height="10" fill="#FFDC00"/>
  <rect x="22" y="28" width="4" height="8" fill="#FFDC00"/>`;
  }

  // Programming Languages
  else if (id === 'java') {
    content = `
  <!-- Coffee cup -->
  <path d="M14 18h16v12c0 4-4 6-8 6s-8-2-8-6V18z" fill="#5382A1"/>
  <path d="M30 22h4c2 0 3 1 3 3s-1 3-3 3h-4" stroke="#E76F00" stroke-width="2" fill="none"/>
  <path d="M18 14c0-2 4-4 6-2" stroke="#5382A1" stroke-width="2" fill="none" stroke-linecap="round"/>`;
  } else if (id === 'ruby') {
    content = `
  <!-- Ruby gem -->
  <path d="M24 8l12 10-12 22L12 18l12-10z" fill="#CC342D"/>
  <path d="M24 8l12 10-12 6L12 18l12-10z" fill="#E25140"/>
  <path d="M12 18l12 16V24L12 18z" fill="#9B221F"/>
  <path d="M36 18l-12 16V24l12-6z" fill="#D93B2F"/>`;
  } else if (id === 'php') {
    content = `
  <!-- PHP elephant -->
  <ellipse cx="24" cy="24" rx="16" ry="10" fill="#777BB4"/>
  <circle cx="18" cy="22" r="2" fill="white"/>
  <circle cx="30" cy="22" r="2" fill="white"/>
  <ellipse cx="24" cy="28" rx="4" ry="2" fill="white" opacity="0.5"/>`;
  } else if (id === 'c' || id === 'c-sharp') {
    content = `
  <!-- C# -->
  <rect x="8" y="8" width="32" height="32" rx="4" fill="#68217A"/>
  <path d="M18 16c-4 0-6 3-6 8s2 8 6 8" stroke="white" stroke-width="3" fill="none"/>
  <path d="M26 20h8M26 24h8M28 18v8M32 18v8" stroke="white" stroke-width="2"/>`;
  } else if (id === 'c-plus-plus') {
    content = `
  <!-- C++ -->
  <rect x="8" y="8" width="32" height="32" rx="4" fill="#00599C"/>
  <path d="M16 16c-4 0-6 3-6 8s2 8 6 8" stroke="white" stroke-width="3" fill="none"/>
  <path d="M26 20h6M26 24h6M28 18v8M30 18v8M34 20h6M34 24h6M36 18v8M38 18v8" stroke="white" stroke-width="1.5"/>`;
  } else if (id === 'kotlin') {
    content = `
  <!-- K shape -->
  <path d="M8 8h8v32h-8V8z" fill="#7F52FF"/>
  <path d="M16 8l24 24H28L16 20V8z" fill="#F88909"/>
  <path d="M16 40h12l12-12-12-12-12 24z" fill="#7F52FF"/>`;
  } else if (id === 'swift') {
    content = `
  <!-- Swift bird -->
  <path d="M36 12c-4 4-12 8-16 10 4-4 8-8 8-12-6 2-14 10-18 16 0 0 8-4 12-4-8 4-14 10-14 10s8-2 14-2c-6 4-10 8-10 8s16-4 24-12c4-4 6-10 0-14z" fill="#F05138"/>`;
  } else if (id === 'scala') {
    content = `
  <!-- Scala stairs -->
  <rect x="10" y="28" width="8" height="8" fill="#DC322F"/>
  <rect x="18" y="20" width="8" height="16" fill="#DC322F"/>
  <rect x="26" y="12" width="8" height="24" fill="#DC322F"/>`;
  } else if (id === 'bash') {
    content = `
  <!-- Terminal prompt -->
  <rect x="8" y="12" width="32" height="24" rx="2" fill="#293138"/>
  <path d="M14 20l4 4-4 4" stroke="#4EAA25" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
  <rect x="22" y="26" width="10" height="2" fill="#4EAA25"/>`;
  } else if (id === 'powershell') {
    content = `
  <!-- PowerShell > symbol -->
  <rect x="8" y="12" width="32" height="24" rx="2" fill="#012456"/>
  <path d="M14 20l6 4-6 4M22 28h8" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round"/>`;
  } else if (id === 'r') {
    content = `
  <!-- R statistical -->
  <circle cx="24" cy="24" r="14" fill="#276DC3"/>
  <path d="M16 32V16h6c3 0 5 2 5 4s-2 4-5 4l6 8M16 24h6" stroke="white" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>`;
  }

  // Web & Frameworks
  else if (id === 'django') {
    content = `
  <!-- Django D -->
  <rect x="10" y="12" width="6" height="24" rx="3" fill="#092E20"/>
  <path d="M20 12c6 0 10 4 10 12s-4 12-10 12" stroke="#092E20" stroke-width="6" fill="none"/>`;
  } else if (id === 'flask') {
    content = `
  <!-- Flask/beaker -->
  <path d="M18 10h12v8l6 14c1 2 0 4-2 4H14c-2 0-3-2-2-4l6-14v-8z" fill="#000000"/>
  <circle cx="24" cy="26" r="3" fill="#FFFFFF" opacity="0.3"/>`;
  } else if (id === 'fastapi') {
    content = `
  <!-- Lightning bolt (fast) -->
  <path d="M26 8l-10 16h8l-2 16 10-18h-8l2-14z" fill="#009688"/>`;
  } else if (id === 'angular') {
    content = `
  <!-- Angular A shield -->
  <path d="M24 6l16 6-2 18-14 8-14-8-2-18 16-6z" fill="#DD0031"/>
  <path d="M24 6v32l14-8 2-18-16-6z" fill="#C3002F"/>
  <path d="M24 16l-6 14h3l1-3h4l1 3h3l-6-14z" fill="white"/>`;
  } else if (id === 'react-native') {
    content = `
  <!-- React atom with phone -->
  <rect x="16" y="10" width="16" height="28" rx="2" stroke="#61DAFB" stroke-width="2" fill="none"/>
  <circle cx="24" cy="24" r="3" fill="#61DAFB"/>
  <ellipse cx="24" cy="24" rx="10" ry="4" stroke="#61DAFB" stroke-width="1.5" fill="none" transform="rotate(60 24 24)"/>
  <ellipse cx="24" cy="24" rx="10" ry="4" stroke="#61DAFB" stroke-width="1.5" fill="none" transform="rotate(-60 24 24)"/>`;
  } else if (id === 'graphql') {
    content = `
  <!-- GraphQL hexagon -->
  <path d="M24 8l12 7v14l-12 7-12-7V15l12-7z" stroke="#E10098" stroke-width="2" fill="none"/>
  <circle cx="24" cy="8" r="2" fill="#E10098"/>
  <circle cx="36" cy="15" r="2" fill="#E10098"/>
  <circle cx="36" cy="29" r="2" fill="#E10098"/>
  <circle cx="24" cy="36" r="2" fill="#E10098"/>
  <circle cx="12" cy="29" r="2" fill="#E10098"/>
  <circle cx="12" cy="15" r="2" fill="#E10098"/>`;
  } else if (id === 'redux') {
    content = `
  <!-- Redux circles -->
  <circle cx="24" cy="24" r="4" fill="#764ABC"/>
  <circle cx="14" cy="18" r="5" stroke="#764ABC" stroke-width="2" fill="none"/>
  <circle cx="34" cy="18" r="5" stroke="#764ABC" stroke-width="2" fill="none"/>
  <circle cx="24" cy="34" r="5" stroke="#764ABC" stroke-width="2" fill="none"/>`;
  } else if (id === 'vite') {
    content = `
  <!-- Lightning V -->
  <path d="M28 8l-16 28h4l12-24-8-4z" fill="#646CFF"/>
  <path d="M20 8l16 28h-4L20 12l8-4z" fill="#41D1FF"/>`;
  } else if (id === 'html') {
    content = `
  <!-- HTML5 shield -->
  <path d="M10 8l2 32 12 4 12-4 2-32H10z" fill="#E34F26"/>
  <path d="M24 18v16M18 24l6-4 6 4-6 4-6-4z" stroke="white" stroke-width="2" stroke-linejoin="round"/>`;
  } else if (id === 'css') {
    content = `
  <!-- CSS3 shield -->
  <path d="M10 8l2 32 12 4 12-4 2-32H10z" fill="#1572B6"/>
  <rect x="18" y="18" width="12" height="3" fill="white"/>
  <rect x="18" y="24" width="12" height="3" fill="white"/>
  <rect x="18" y="30" width="12" height="3" fill="white"/>`;
  } else if (id === 'wordpress') {
    content = `
  <!-- WordPress W -->
  <circle cx="24" cy="24" r="14" fill="#21759B"/>
  <path d="M14 16l2 16 3-10 3 10 2-16M20 22l4 8 4-8" stroke="white" stroke-width="2" fill="none" stroke-linejoin="round"/>`;
  } else if (id === 'webflow') {
    content = `
  <!-- Flow/wave -->
  <path d="M8 20c4-4 8-4 12 0s8 4 12 0v8c-4 4-8 4-12 0s-8-4-12 0v-8z" fill="#4353FF"/>`;
  } else if (id === 'shopify') {
    content = `
  <!-- Shopping bag -->
  <path d="M16 14c0-4 4-6 8-6s8 2 8 6" stroke="#95BF47" stroke-width="2" fill="none"/>
  <rect x="12" y="14" width="24" height="22" rx="2" fill="#95BF47"/>
  <circle cx="24" cy="26" r="2" fill="white"/>`;
  }

  // Communication & Meetings
  else if (id === 'zoom') {
    content = `
  <!-- Camera/video -->
  <rect x="8" y="16" width="24" height="16" rx="2" fill="#2D8CFF"/>
  <path d="M32 20l8-4v16l-8-4v-8z" fill="#2D8CFF"/>
  <circle cx="18" cy="24" r="2" fill="white"/>
  <circle cx="26" cy="24" r="2" fill="white"/>`;
  } else if (id === 'google-meet') {
    content = `
  <!-- Meet camera -->
  <rect x="10" y="16" width="22" height="16" rx="2" fill="#00832D"/>
  <path d="M32 20l6-4v16l-6-4v-8z" fill="#0066DA"/>
  <circle cx="18" cy="24" r="2" fill="white"/>
  <circle cx="24" cy="24" r="2" fill="white"/>`;
  } else if (id === 'loom') {
    content = `
  <!-- Record button -->
  <circle cx="24" cy="24" r="14" fill="#625DF5"/>
  <circle cx="24" cy="24" r="8" fill="white"/>
  <circle cx="24" cy="24" r="5" fill="#625DF5"/>`;
  }

  // CRM & Sales
  else if (id === 'netsuite') {
    content = `
  <!-- Suite/layers -->
  <rect x="10" y="12" width="28" height="6" rx="1" fill="#1F8DDC"/>
  <rect x="10" y="20" width="28" height="6" rx="1" fill="#309FDA"/>
  <rect x="10" y="28" width="28" height="6" rx="1" fill="#50B5E8"/>`;
  } else if (id === 'outreach') {
    content = `
  <!-- Outreach arrow -->
  <circle cx="12" cy="24" r="4" fill="#5F3FBF"/>
  <path d="M16 24h16M28 18l8 6-8 6" stroke="#5F3FBF" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`;
  } else if (id === 'gong') {
    content = `
  <!-- Sound wave -->
  <rect x="10" y="20" width="3" height="8" rx="1.5" fill="#FF6E40"/>
  <rect x="16" y="14" width="3" height="20" rx="1.5" fill="#FF6E40"/>
  <rect x="22" y="18" width="3" height="12" rx="1.5" fill="#FF6E40"/>
  <rect x="28" y="12" width="3" height="24" rx="1.5" fill="#FF6E40"/>
  <rect x="34" y="16" width="3" height="16" rx="1.5" fill="#FF6E40"/>`;
  } else if (id === 'intercom') {
    content = `
  <!-- Chat bubble -->
  <rect x="8" y="12" width="28" height="20" rx="3" fill="#1F8DED"/>
  <circle cx="18" cy="22" r="2" fill="white"/>
  <circle cx="24" cy="22" r="2" fill="white"/>
  <circle cx="30" cy="22" r="2" fill="white"/>
  <path d="M12 32l4-4h20" fill="#1F8DED"/>`;
  } else if (id === 'gainsight') {
    content = `
  <!-- Success chart up -->
  <path d="M8 32l6-8 6 4 6-10 6 2 6-8" stroke="#6E2B9F" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M38 12v8h-8" stroke="#6E2B9F" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`;
  }

  // Marketing & Analytics
  else if (id === 'google-ads') {
    content = `
  <!-- Google Ads triangle -->
  <path d="M24 10l14 24H10l14-24z" fill="#4285F4"/>
  <circle cx="18" cy="28" r="6" fill="#FBBC04"/>
  <circle cx="30" cy="28" r="6" fill="#34A853"/>`;
  } else if (id === 'ga4') {
    content = `
  <!-- Analytics chart -->
  <rect x="10" y="26" width="6" height="12" fill="#F9AB00"/>
  <rect x="18" y="20" width="6" height="18" fill="#E37400"/>
  <rect x="26" y="14" width="6" height="24" fill="#E37400"/>
  <rect x="34" y="8" width="6" height="30" fill="#F9AB00"/>`;
  } else if (id === 'looker-studio') {
    content = `
  <!-- Dashboard -->
  <rect x="8" y="12" width="32" height="24" rx="2" fill="#4285F4"/>
  <rect x="12" y="16" width="12" height="8" fill="white" opacity="0.3"/>
  <rect x="26" y="16" width="10" height="4" fill="white" opacity="0.3"/>
  <rect x="26" y="22" width="10" height="4" fill="white" opacity="0.3"/>
  <rect x="12" y="26" width="24" height="6" fill="white" opacity="0.3"/>`;
  } else if (id === 'ahrefs') {
    content = `
  <!-- Link chain -->
  <path d="M16 18c-4 0-6 2-6 6s2 6 6 6h4" stroke="#FF7A59" stroke-width="3" fill="none" stroke-linecap="round"/>
  <path d="M32 30c4 0 6-2 6-6s-2-6-6-6h-4" stroke="#FF7A59" stroke-width="3" fill="none" stroke-linecap="round"/>
  <path d="M18 24h12" stroke="#FF7A59" stroke-width="3" stroke-linecap="round"/>`;
  } else if (id === 'google-search-console') {
    content = `
  <!-- Search magnifier -->
  <circle cx="20" cy="20" r="10" stroke="#4285F4" stroke-width="3" fill="none"/>
  <path d="M28 28l8 8" stroke="#4285F4" stroke-width="3" stroke-linecap="round"/>
  <path d="M16 20h8M20 16v8" stroke="#4285F4" stroke-width="2"/>`;
  }

  // AI & LLM
  else if (id === 'chatgpt' || id === 'openai') {
    content = `
  <!-- ChatGPT circular -->
  <circle cx="24" cy="24" r="14" fill="#10A37F"/>
  <path d="M16 20l8 4-8 4M24 16v16" stroke="white" stroke-width="2" stroke-linecap="round"/>`;
  } else if (id === 'claude') {
    content = `
  <!-- Claude \ -->
  <circle cx="24" cy="24" r="14" fill="#D97757"/>
  <path d="M18 14l12 20" stroke="white" stroke-width="3" stroke-linecap="round"/>`;
  } else if (id === 'midjourney') {
    content = `
  <!-- Abstract art/image -->
  <rect x="10" y="10" width="28" height="28" rx="4" fill="#000000"/>
  <circle cx="18" cy="18" r="4" fill="#FFFFFF"/>
  <circle cx="30" cy="30" r="6" fill="#888888"/>
  <rect x="26" y="14" width="8" height="8" fill="#FFFFFF"/>`;
  } else if (id === 'langchain') {
    content = `
  <!-- Chain links -->
  <circle cx="16" cy="20" r="6" stroke="#3B82F6" stroke-width="2" fill="none"/>
  <circle cx="32" cy="28" r="6" stroke="#3B82F6" stroke-width="2" fill="none"/>
  <path d="M20 22l8 4" stroke="#3B82F6" stroke-width="2"/>`;
  } else if (id === 'llms') {
    content = `
  <!-- Brain/neural -->
  <circle cx="24" cy="24" r="12" fill="#8B5CF6"/>
  <circle cx="18" cy="20" r="2" fill="#A78BFA"/>
  <circle cx="30" cy="20" r="2" fill="#A78BFA"/>
  <circle cx="24" cy="28" r="2" fill="#A78BFA"/>
  <circle cx="18" cy="28" r="2" fill="#C4B5FD"/>
  <circle cx="30" cy="28" r="2" fill="#C4B5FD"/>`;
  }

  // Automation & Integration
  else if (id === 'zapier') {
    content = `
  <!-- Lightning bolt -->
  <path d="M28 8H16l-4 14h8l-8 18 20-18h-8l4-14z" fill="#FF4A00"/>`;
  } else if (id === 'retool') {
    content = `
  <!-- Tool/wrench -->
  <path d="M16 32l8-8 8 8-8 8-8-8z" fill="#3D3D3D"/>
  <rect x="22" y="8" width="4" height="16" fill="#3D3D3D"/>
  <circle cx="24" cy="10" r="4" fill="#FF6B35"/>`;
  }

  // Auth & Security
  else if (id === 'okta') {
    content = `
  <!-- Security badge -->
  <path d="M24 8l12 6v12c0 8-12 12-12 12S12 34 12 26V14l12-6z" fill="#007DC1"/>
  <circle cx="24" cy="24" r="6" fill="white"/>`;
  }

  // Messaging & Queue
  else if (id === 'rabbitmq') {
    content = `
  <!-- Queue boxes -->
  <rect x="8" y="18" width="8" height="8" fill="#FF6600"/>
  <rect x="18" y="18" width="8" height="8" fill="#FF6600"/>
  <rect x="28" y="18" width="8" height="8" fill="#FF6600"/>
  <path d="M6 24h4M14 24h4M24 24h4M34 24h4" stroke="#FF6600" stroke-width="2"/>`;
  } else if (id === 'grpc') {
    content = `
  <!-- RPC arrows -->
  <rect x="8" y="20" width="10" height="8" rx="2" fill="#244C5A"/>
  <rect x="30" y="20" width="10" height="8" rx="2" fill="#244C5A"/>
  <path d="M18 22h8M18 26h8" stroke="#5DC4E4" stroke-width="2"/>
  <path d="M22 22l4-2M22 26l4 2" stroke="#5DC4E4" stroke-width="2"/>`;
  }

  // Development Tools
  else if (id === 'postman') {
    content = `
  <!-- API rocket -->
  <path d="M24 8l-4 12h8l-4-12z" fill="#FF6C37"/>
  <rect x="20" y="20" width="8" height="16" fill="#FF6C37"/>
  <path d="M16 36l8 4 8-4" fill="#FF6C37"/>`;
  } else if (id === 'cursor') {
    content = `
  <!-- Cursor arrow -->
  <path d="M12 10l8 28-4-10-10-4 6-14z" fill="#000000"/>
  <path d="M20 28l8 8" stroke="#000000" stroke-width="2"/>`;
  } else if (id === 'apollo') {
    content = `
  <!-- Apollo rocket -->
  <path d="M24 8l-6 12h12l-6-12z" fill="#311C87"/>
  <rect x="20" y="20" width="8" height="12" fill="#311C87"/>
  <path d="M18 32l6 6 6-6" fill="#311C87"/>`;
  }

  // Social & Platforms
  else if (id === 'linkedin' || id === 'linkedin-sales-navigator') {
    content = `
  <!-- LinkedIn in -->
  <rect x="8" y="8" width="32" height="32" rx="4" fill="#0A66C2"/>
  <rect x="15" y="18" width="3" height="14" fill="white"/>
  <circle cx="16.5" cy="14" r="2" fill="white"/>
  <path d="M22 22v10h3v-6c0-2 1-3 3-3s3 1 3 3v6h3v-7c0-3-2-5-5-5-2 0-3 1-4 2v-2h-3z" fill="white"/>`;
  } else if (id === 'clay') {
    content = `
  <!-- Clay block -->
  <rect x="10" y="10" width="28" height="28" rx="6" fill="#FF6B6B"/>
  <circle cx="24" cy="24" r="8" fill="white" opacity="0.3"/>`;
  } else if (id === 'after-effects') {
    content = `
  <!-- AE -->
  <rect x="8" y="8" width="32" height="32" rx="4" fill="#00005B"/>
  <path d="M16 30l2-6h4l2 6M17.5 26h3" stroke="#9999FF" stroke-width="2" stroke-linecap="round"/>
  <path d="M28 24h4c2 0 3 1 3 3s-1 3-3 3h-4v-6zM28 30v4" stroke="#9999FF" stroke-width="2" stroke-linecap="round"/>`;
  } else if (id === 'pyspark') {
    content = `
  <!-- Spark + Python -->
  <path d="M24 8l-4 8 4 4-4 8 4 4-4 8" stroke="#E25A1C" stroke-width="2" fill="none"/>
  <circle cx="16" cy="20" r="3" fill="#3776AB"/>
  <circle cx="32" cy="28" r="3" fill="#FFC331"/>`;
  } else if (id === 'net') {
    content = `
  <!-- .NET -->
  <circle cx="24" cy="24" r="14" fill="#512BD4"/>
  <circle cx="16" cy="22" r="2" fill="white"/>
  <path d="M22 28V18l6 10V18" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M30 24h4M30 28h4M30 20h4" stroke="white" stroke-width="2" stroke-linecap="round"/>`;
  } else if (id === 'linux') {
    content = `
  <!-- Penguin silhouette -->
  <ellipse cx="24" cy="28" rx="10" ry="12" fill="#000000"/>
  <circle cx="20" cy="26" r="2" fill="white"/>
  <circle cx="28" cy="26" r="2" fill="white"/>
  <path d="M24 30c-2 0-3 1-3 2h6c0-1-1-2-3-2z" fill="#FFA500"/>`;
  } else if (id === 'nosql') {
    content = `
  <!-- Database with X -->
  <ellipse cx="24" cy="16" rx="12" ry="5" fill="#4DB33D"/>
  <rect x="12" y="16" width="24" height="16" fill="#4DB33D"/>
  <ellipse cx="24" cy="32" rx="12" ry="5" fill="#5FCC51"/>
  <path d="M18 24l12 12M30 24L18 36" stroke="white" stroke-width="2"/>`;
  }

  // Generic/fallback for remaining techs
  else {
    // Generate a simple, unique icon based on suggestedId hash
    const hash = id.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
    const hue = hash % 360;
    const color1 = `hsl(${hue}, 70%, 50%)`;
    const color2 = `hsl(${(hue + 60) % 360}, 70%, 60%)`;

    // Choose shape based on hash
    const shapeType = hash % 4;

    if (shapeType === 0) {
      // Hexagon
      content = `
  <path d="M24 10l10 6v12l-10 6-10-6V16l10-6z" fill="${color1}"/>
  <circle cx="24" cy="24" r="6" fill="${color2}"/>`;
    } else if (shapeType === 1) {
      // Concentric circles
      content = `
  <circle cx="24" cy="24" r="14" fill="${color1}"/>
  <circle cx="24" cy="24" r="9" fill="${color2}"/>
  <circle cx="24" cy="24" r="4" fill="white"/>`;
    } else if (shapeType === 2) {
      // Diamond
      content = `
  <path d="M24 8l14 16-14 16L10 24 24 8z" fill="${color1}"/>
  <path d="M24 14l8 10-8 10-8-10 8-10z" fill="${color2}"/>`;
    } else {
      // Rounded rectangle with accent
      content = `
  <rect x="10" y="10" width="28" height="28" rx="6" fill="${color1}"/>
  <rect x="14" y="14" width="20" height="20" rx="4" fill="${color2}" opacity="0.6"/>
  <circle cx="24" cy="24" r="4" fill="white"/>`;
    }
  }

  return `${header}${content}\n${footer}\n`;
}

// Ensure icon file exists, create if missing
async function ensureIconFile(spec: MissingTech): Promise<boolean> {
  const outputPath = path.join(process.cwd(), 'public', 'icons', 'tech', `${spec.suggestedId}.svg`);

  // Check if file already exists
  if (fs.existsSync(outputPath)) {
    console.log(`[skip] ${spec.suggestedId}.svg already exists`);
    return false;
  }

  // Generate SVG content
  const svg = generateSvgContent(spec);

  // Write file
  fs.writeFileSync(outputPath, svg, 'utf-8');
  console.log(`[write] ${spec.suggestedId}.svg – ${spec.label} (${spec.count} occurrences)`);
  return true;
}

// Main function
async function main() {
  console.log('🎨 WA.pro Tech Icon Pack v1 Generator');
  console.log('=====================================\n');

  // Load top 100 missing techs
  const techs = loadTopMissingTech(100);
  console.log(`📋 Loaded ${techs.length} tech icons to generate\n`);

  // Ensure output directory exists
  const outputDir = path.join(process.cwd(), 'public', 'icons', 'tech');
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
    console.log(`📁 Created output directory: ${outputDir}\n`);
  }

  // Generate icons
  let created = 0;
  let skipped = 0;

  for (const tech of techs) {
    const wasCreated = await ensureIconFile(tech);
    if (wasCreated) {
      created++;
    } else {
      skipped++;
    }
  }

  // Summary
  console.log('\n=====================================');
  console.log('✅ Icon generation complete!');
  console.log(`📊 Summary: ${created} created, ${skipped} skipped (already exist)`);
  console.log(`📁 Output directory: ${outputDir}`);
}

// Run
main().catch(console.error);
