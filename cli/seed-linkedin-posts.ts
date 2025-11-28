// cli/seed-linkedin-posts.ts
// Seeder script to create initial LinkedIn posts in social_post_queue
// Usage: tsx cli/seed-linkedin-posts.ts

import * as dotenv from "dotenv";
dotenv.config({ path: ".env.local" });

import { queueSocialPost } from "@/lib/social/queue";

// TODO: Add more seed posts as needed
const SEED_LINKEDIN_POSTS: string[] = [
  `Remote work is not just about working from home.

It's about unlocking **global talent**, reducing overhead, and building teams that aren't limited by geography.

This is why WA.pro focuses on curating **legit, fully remote jobs**, not hybrid roles disguised as "remote-friendly."

Remote work is a strategic advantage — and companies who understand this will win the next decade.`,

  `Hiring remotely does NOT mean lowering the bar.

In fact, the best remote teams force you to level up your systems:

• Clear and well-defined role expectations
• Solid onboarding processes
• Strong documentation culture
• Asynchronous communication by default

We observe this across hundreds of remote-first companies listed on WA.pro.

Remote success is not about tools — it's about **clarity, structure, and intentional leadership**.`,

  `The best remote companies share one thing in common: they treat async communication as a core competency.

Not just "nice to have" — but a fundamental skill.

When done right:
✓ Fewer meetings, more deep work
✓ Better documentation
✓ Global collaboration across time zones
✓ Less burnout from constant Slack pings

This is the future of work, and WA.pro is here to connect you with companies who get it.`,

  `Remote work isn't a perk. It's a business model.

Companies that go remote-first gain:
→ Access to global talent pools
→ Lower overhead costs
→ Higher employee satisfaction
→ Better work-life integration

The question isn't "should we go remote?" anymore.

It's "how do we do remote right?"

WA.pro curates companies that answer this question daily.`,

  `Job boards are broken.

Most "remote" listings are:
❌ Hybrid disguised as remote
❌ US-only despite saying "global"
❌ Outdated or already filled
❌ Flooded with low-quality spam

WA.pro exists to fix this.

We manually curate real remote jobs from companies that actually respect remote work.

No fluff. No bait-and-switch. Just legit opportunities.`,

  `Remote work gives you freedom.

But freedom without structure = chaos.

The best remote workers master:
• Time management across time zones
• Self-directed productivity
• Over-communication
• Setting boundaries

Companies on WA.pro understand this and hire accordingly.

Remote isn't for everyone — but for those who thrive in it, it's life-changing.`,

  `The remote work revolution isn't coming.

It's already here.

WA.pro tracks thousands of remote-first companies hiring globally.

From startups to Fortune 500s, the shift is undeniable.

The only question: are you ready to work from anywhere?`,

  `Why do so many "remote" job posts require you to be in a specific location?

Because they're not actually remote.

At WA.pro, we filter out the noise and only show:
✓ True remote positions
✓ Clear salary ranges (when available)
✓ Real global opportunities

Remote work should mean freedom, not fine print.`,

  `Remote-first companies don't just allow remote work.

They're built for it from the ground up:

• Documentation over meetings
• Async-first communication
• Output over hours logged
• Trust over surveillance

These are the companies you'll find on WA.pro.`,

  `The biggest lie about remote work?

"You need to be always available."

No. You need to be **reliably available** within agreed hours.

Remote work is about autonomy, not being tethered to Slack 24/7.

Great remote companies respect this. We feature them on WA.pro.`,

  `Remote work is not a trend.

It's a fundamental shift in how we think about employment.

Companies that resist it will lose top talent.
Companies that embrace it will thrive.

WA.pro is here to connect the two.`,

  `Stop applying to jobs that "prefer" you to be in the office.

Find companies that are remote-first by design.

That's what WA.pro is built for.`,

  `Remote work myths we need to kill:

Myth: Remote workers are less productive
Reality: Studies show they're often MORE productive

Myth: You can't build culture remotely
Reality: Intentional culture > ping-pong tables

Myth: Remote = isolated
Reality: Global teams = richer collaboration

WA.pro connects you with companies that understand this.`,

  `The remote job market is heating up.

More companies are hiring globally than ever before.

But the competition is fierce.

Your edge? Knowing where to look.

WA.pro curates the best remote opportunities so you don't waste time on dead ends.`,

  `Remote work isn't just for developers anymore.

We're seeing remote roles in:
• Marketing
• Customer success
• Design
• Operations
• Legal
• Finance

The remote-first future is cross-functional.

WA.pro tracks them all.`,

  `If a company says "remote" but lists a required office location, run.

That's not remote. That's relocation with extra steps.

WA.pro filters out the noise so you only see real remote opportunities.`,

  `The best remote teams don't just work remotely.

They think remotely:
• Write things down
• Default to public channels
• Respect time zones
• Measure output, not hours

These are the teams worth joining.

Find them on WA.pro.`,

  `Remote work is the great equalizer.

It doesn't matter where you live.
It doesn't matter what your commute is.

What matters: your skills, your output, your impact.

WA.pro exists to connect talented people with companies who value that.`,

  `A reminder:

Remote work is not:
❌ Working from your couch in pajamas (though you can)
❌ Being unavailable
❌ Sacrificing productivity

It IS:
✅ Freedom to work where you're most effective
✅ Trust and accountability
✅ Access to global opportunities

Find your next remote role on WA.pro.`,

  `Remote-first companies are winning the talent war.

Why?

Because they hire the best person for the job — regardless of location.

If you're limiting yourself to a 30-mile radius, you're competing with a tiny pool.

Go global. Work remote.

Start your search on WA.pro.`,
];

async function main() {
  console.log("[seed_linkedin] Seeding LinkedIn posts...");

  const now = new Date();

  for (let i = 0; i < SEED_LINKEDIN_POSTS.length; i++) {
    const content = SEED_LINKEDIN_POSTS[i];

    // Schedule one post per day starting from today
    const scheduledFor = new Date(now);
    scheduledFor.setDate(now.getDate() + i);
    scheduledFor.setHours(10, 0, 0, 0); // 10:00 AM each day

    await queueSocialPost({
      platform: "linkedin",
      content,
      scheduledFor,
    });
  }

  console.log(
    `[seed_linkedin] Done seeding ${SEED_LINKEDIN_POSTS.length} posts.`
  );
}

if (require.main === module) {
  main()
    .then(() => {
      console.log("[seed_linkedin] Finished");
      process.exit(0);
    })
    .catch((err) => {
      console.error("[seed_linkedin] Error", err);
      process.exit(1);
    });
}
