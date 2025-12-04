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
    href: "/jobs?q=engineering",
  },
  {
    id: "data-ai",
    title: "Data & AI",
    roles: [
      "Data Engineer",
      "Data Scientist",
      "Machine Learning Engineer",
    ],
    href: "/jobs?q=data",
  },
  {
    id: "cloud-devops",
    title: "Cloud & DevOps",
    roles: [
      "Cloud Engineer",
      "DevOps Engineer",
      "Site Reliability Engineer",
    ],
    href: "/jobs?q=cloud",
  },
  {
    id: "security",
    title: "Cybersecurity",
    roles: [
      "Security Engineer",
      "AppSec Engineer",
      "IAM Engineer",
    ],
    href: "/jobs?q=security",
  },
  {
    id: "product",
    title: "Product",
    roles: [
      "Product Manager",
      "Product Designer",
      "Technical Program Manager",
    ],
    href: "/jobs?q=product",
  },
  {
    id: "design",
    title: "Design",
    roles: [
      "UI/UX Designer",
      "Product Designer",
      "Visual Designer",
    ],
    href: "/jobs?q=design",
  },
  {
    id: "marketing",
    title: "Marketing",
    roles: [
      "Growth Marketer",
      "SEO Specialist",
      "Performance Marketer",
    ],
    href: "/jobs?q=marketing",
  },
  {
    id: "customer-success",
    title: "Customer Support",
    roles: [
      "Customer Support Specialist",
      "Customer Success Manager",
      "Technical Support Engineer",
    ],
    href: "/jobs?q=support",
  },
];
