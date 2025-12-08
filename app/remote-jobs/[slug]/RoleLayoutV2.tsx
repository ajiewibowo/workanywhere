// app/remote-jobs/[slug]/RoleLayoutV2.tsx

import type { PremiumSlots } from "@/lib/programmatic/slots/slot-mapper";
import HeroSectionPremium from "./components/HeroSectionPremium";
import SalarySnapshotPremium from "./components/SalarySnapshotPremium";
import KeySkillsPremium from "./components/KeySkillsPremium";
import ResponsibilitiesPremium from "./components/ResponsibilitiesPremium";
import RelatedRolesPremium from "./components/RelatedRolesPremium";
import QuickFactsPremium from "./components/QuickFactsPremium";
import MarketInsightsPremium from "./components/MarketInsightsPremium";
import JobTrendsPremium from "./components/JobTrendsPremium";

interface RoleLayoutV2Props {
  slug: string;
  slots: PremiumSlots;
  related: string[];
}

export default function RoleLayoutV2({ slug, slots, related }: RoleLayoutV2Props) {
  return (
    <div className="w-full max-w-screen-xl mx-auto px-4 py-10">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* MAIN CONTENT */}
        <div className="col-span-2 space-y-10">
          <HeroSectionPremium slug={slug} slots={slots} />
          <SalarySnapshotPremium slots={slots.salary} />
          <KeySkillsPremium skills={slots.keySkills} />
          <ResponsibilitiesPremium items={slots.responsibilities} />
          <RelatedRolesPremium related={related} />
        </div>

        {/* SIDEBAR */}
        <div className="col-span-1 space-y-8">
          <QuickFactsPremium slots={slots} />
          <MarketInsightsPremium slots={slots.marketInsights} marketSignals={slots.marketSignals} />
          <JobTrendsPremium slots={slots.jobTrends} />
        </div>
      </div>
    </div>
  );
}
