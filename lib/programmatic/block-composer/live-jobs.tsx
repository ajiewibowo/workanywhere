import Link from "next/link";
import { ProgrammaticRoleConfig, ProgrammaticJobItem } from "../types";
import { Card, CardContent, CardHeader, CardTitle } from "@/app/components/ui/card";
import { Button } from "@/app/components/ui/button";

interface LiveJobsBlockProps {
  role: ProgrammaticRoleConfig;
  jobs: ProgrammaticJobItem[];
}

export function LiveJobsBlock({ role, jobs }: LiveJobsBlockProps) {
  if (jobs.length === 0) {
    return null;
  }

  return (
    <section className="mb-8">
      <h2 className="text-2xl font-semibold mb-6">
        Featured remote {role.label} jobs
      </h2>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {jobs.map((job) => (
          <Card key={job.id} className="flex flex-col">
            <CardHeader>
              <CardTitle className="text-lg">{job.title}</CardTitle>
              <p className="text-sm text-muted-foreground font-medium">
                {job.company}
              </p>
            </CardHeader>
            <CardContent className="flex-1 flex flex-col">
              <div className="space-y-2 mb-4">
                <p className="text-sm text-muted-foreground">
                  📍 {job.location}
                </p>
                {job.salary && (
                  <p className="text-sm text-muted-foreground">
                    💰 {job.salary}
                  </p>
                )}
                {job.isRemote && (
                  <p className="text-sm text-green-600 dark:text-green-400">
                    ✓ Remote
                  </p>
                )}
              </div>
              <Link href={job.url} className="mt-auto">
                <Button className="w-full">View Job</Button>
              </Link>
            </CardContent>
          </Card>
        ))}
      </div>
    </section>
  );
}

