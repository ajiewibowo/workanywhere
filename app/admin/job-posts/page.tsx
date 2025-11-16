import { getSupabaseAdmin } from "@/lib/supabase-client"
import { JobPostsTable } from "./job-posts-table"
import { isAdmin } from "@/lib/auth/isAdmin";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic"

interface PendingJobPost {
  id: string
  stripe_session_id: string | null
  stripe_payment_status: string
  company_name: string
  job_title: string
  tags: string | null
  job_description: string | null
  apply_url: string
  company_email: string
  highlight: boolean
  receive_by_email: boolean
  amount: number
  created_at: string
}

export default async function JobPostsPage() {
  if (!(await isAdmin())) redirect("/admin/login");

  const supabase = getSupabaseAdmin()

  const { data: jobPosts, error } = await supabase
    .from("pending_job_posts")
    .select("*")
    .order("created_at", { ascending: false })

  if (error) {
    console.error("Error fetching job posts:", error)
  }

  const posts: PendingJobPost[] = jobPosts || []

  return (
    <main className="max-w-7xl mx-auto px-4 py-10 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-foreground mb-2">
          Job Posts Dashboard
        </h1>
        <p className="text-sm text-muted-foreground">
          View all job posting submissions and their payment status.
        </p>
      </div>

      {/* Stats */}
      {posts.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="rounded-lg border border-border bg-card p-4">
            <p className="text-sm text-muted-foreground mb-1">Total Posts</p>
            <p className="text-2xl font-bold text-foreground">{posts.length}</p>
          </div>
          <div className="rounded-lg border border-border bg-card p-4">
            <p className="text-sm text-muted-foreground mb-1">Paid</p>
            <p className="text-2xl font-bold text-emerald-500">
              {posts.filter((p) => p.stripe_payment_status === "paid").length}
            </p>
          </div>
          <div className="rounded-lg border border-border bg-card p-4">
            <p className="text-sm text-muted-foreground mb-1">Unpaid</p>
            <p className="text-2xl font-bold text-muted-foreground">
              {posts.filter((p) => p.stripe_payment_status === "unpaid").length}
            </p>
          </div>
        </div>
      )}

      {/* Table */}
      {posts.length === 0 ? (
        <div className="rounded-lg border border-border bg-card p-8 text-center">
          <p className="text-muted-foreground">No job posts found.</p>
        </div>
      ) : (
        <JobPostsTable posts={posts} />
      )}
    </main>
  )
}

