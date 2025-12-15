export interface CareerCluster {
  id: string;
  title: string;
  roles: string[];
  href: string;
}

export const CAREER_CLUSTERS: CareerCluster[] = [
  {
    id: "engineering",
    title: "Engineering",
    roles: [
      "Software Engineer",
      "Backend Developer",
      "Frontend Developer",
    ],
    href: "/remote-jobs/engineering",
  },
  {
    id: "data-ai",
    title: "Data & AI",
    roles: [
      "Data Engineer",
      "Data Scientist",
      "Machine Learning Engineer",
    ],
    href: "/remote-jobs/data",
  },
  {
    id: "cloud-devops",
    title: "Cloud & DevOps",
    roles: [
      "Cloud Engineer",
      "DevOps Engineer",
      "Site Reliability Engineer",
    ],
    href: "/remote-jobs/cloud",
  },
  {
    id: "security",
    title: "Cybersecurity",
    roles: [
      "Security Engineer",
      "AppSec Engineer",
      "IAM Engineer",
    ],
    href: "/remote-jobs/security",
  },
  {
    id: "product",
    title: "Product",
    roles: [
      "Product Manager",
      "Product Designer",
      "Technical Program Manager",
    ],
    href: "/remote-jobs/product",
  },
  {
    id: "design",
    title: "Design",
    roles: [
      "UI/UX Designer",
      "Product Designer",
      "Visual Designer",
    ],
    href: "/remote-jobs/design",
  },
  {
    id: "marketing",
    title: "Marketing",
    roles: [
      "Growth Marketer",
      "SEO Specialist",
      "Performance Marketer",
    ],
    href: "/remote-jobs/marketing",
  },
  {
    id: "customer-success",
    title: "Customer Support",
    roles: [
      "Customer Support Specialist",
      "Customer Success Manager",
      "Technical Support Engineer",
    ],
    href: "/remote-jobs/support",
  },
];
