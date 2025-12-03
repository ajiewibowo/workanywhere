import Link from "next/link";
import { CAREER_CLUSTERS } from "../data/career-clusters";

/**
 * Career Cluster Navigation Block
 * Shows 6-8 career clusters with sample roles
 * Server component - helps users explore career paths
 */
export function CareerClusterNavigation() {
  return (
    <section className="space-y-6 pt-20 border-t border-wa-subtle">
      <h2 className="text-2xl font-semibold text-wa-primary">
        Explore Career Clusters
      </h2>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {CAREER_CLUSTERS.map((cluster) => (
          <Link
            key={cluster.id}
            href={cluster.href}
            className="block group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 rounded-2xl"
          >
            <div className="rounded-2xl border border-wa-subtle p-4 sm:p-6 h-full hover:shadow-md transition-all duration-200 shadow-sm
                          bg-wa-surface-1 hover:bg-wa-surface-2 hover:border-wa-strong">
              <h3 className="font-semibold text-base mb-3 text-wa-primary group-hover:text-primary transition-colors">
                {cluster.title}
              </h3>
              <ul className="space-y-1.5">
                {cluster.roles.map((role, index) => (
                  <li
                    key={index}
                    className="text-xs text-wa-muted"
                  >
                    {role}
                  </li>
                ))}
              </ul>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
