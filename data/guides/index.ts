// Import all guide JSON files
import bestRemoteJobBoards from "./best-remote-job-boards.json";
import whatIsARemoteJobBoard from "./what-is-a-remote-job-board.json";
import howRemoteJobBoardsWork from "./how-remote-job-boards-work.json";
import aiPoweredJobBoards from "./ai-powered-job-boards.json";
import remoteJobBoardComparison from "./remote-job-board-comparison.json";
import howToFindRemoteJobs from "./how-to-find-remote-jobs.json";
import remoteJobSearchTips from "./remote-job-search-tips.json";
import howToLandYourFirstRemoteJob from "./how-to-land-your-first-remote-job.json";
import howToAvoidRemoteJobScams from "./how-to-avoid-remote-job-scams.json";
import bestTimeToApplyForRemoteJobs from "./best-time-to-apply-for-remote-jobs.json";
import remoteSoftwareEngineerJobs from "./remote-software-engineer-jobs.json";
import remoteProductDesignerJobs from "./remote-product-designer-jobs.json";
import remoteMarketingJobs from "./remote-marketing-jobs.json";
import remoteCustomerSupportJobs from "./remote-customer-support-jobs.json";
import remoteDataAnalystJobs from "./remote-data-analyst-jobs.json";
import topCompaniesHiringRemotely from "./top-companies-hiring-remotely.json";
import fullyRemoteCompanies from "./fully-remote-companies.json";
import companiesHiringRemotelyForBeginners from "./companies-hiring-remotely-for-beginners.json";
import remoteWorkBenefits from "./remote-work-benefits.json";
import remoteWorkVsOffice from "./remote-work-vs-office.json";

// Type definitions
export interface GuideSection {
  heading: string;
  content: string;
}

export interface GuidePage {
  slug: string;
  title: string;
  description: string;
  sections: GuideSection[];
  related: string[];
}

// Ordered array of all guides
export const allGuides: GuidePage[] = [
  bestRemoteJobBoards,
  whatIsARemoteJobBoard,
  howRemoteJobBoardsWork,
  aiPoweredJobBoards,
  remoteJobBoardComparison,
  howToFindRemoteJobs,
  remoteJobSearchTips,
  howToLandYourFirstRemoteJob,
  howToAvoidRemoteJobScams,
  bestTimeToApplyForRemoteJobs,
  remoteSoftwareEngineerJobs,
  remoteProductDesignerJobs,
  remoteMarketingJobs,
  remoteCustomerSupportJobs,
  remoteDataAnalystJobs,
  topCompaniesHiringRemotely,
  fullyRemoteCompanies,
  companiesHiringRemotelyForBeginners,
  remoteWorkBenefits,
  remoteWorkVsOffice,
];

// Map of guides by slug for quick lookup
export const guidesBySlug: Record<string, GuidePage> = allGuides.reduce(
  (acc, guide) => {
    acc[guide.slug] = guide;
    return acc;
  },
  {} as Record<string, GuidePage>
);
