/**
 * Test ATS feed availability and return status
 * @param provider - ATS provider name (e.g., "ashby", "recruitee")
 * @param key - ATS key (subdomain, slug, or job_board_name)
 * @returns Status object with ok flag, jobCount, status, or error reason
 */
export async function testAtsFeed(
  provider: string,
  key: string
): Promise<{
  ok: boolean;
  jobCount?: number;
  status?: number;
  reason?: string;
}> {
  try {
    let url: string | null = null;

    if (provider === "ashby") {
      url = `https://api.ashbyhq.com/posting-api/job-board/${key}?includeCompensation=true`;
    } else if (provider === "recruitee") {
      url = `https://${key}.recruitee.com/api/offers/`;
    }

    if (!url) {
      return { ok: false, reason: "Unsupported provider" };
    }

    const res = await fetch(url, { headers: { Accept: "application/json" } });

    if (!res.ok) {
      return { ok: false, status: res.status };
    }

    const json = await res.json();
    const jobCount =
      provider === "ashby" ? json.jobs?.length : json.offers?.length;

    return { ok: true, jobCount };
  } catch (e) {
    return {
      ok: false,
      reason: e instanceof Error ? e.message : String(e),
    };
  }
}

