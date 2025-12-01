"use client";

import { useState, useTransition } from "react";
import { Button } from "@/app/components/ui/button";
import { recomputeCentroidAction } from "./actions";
import type { ProgrammaticRoleSlug } from "@/lib/programmatic/types";

interface RoleMetadata {
  slug: ProgrammaticRoleSlug;
  label: string;
  exists: boolean;
  updated_at?: string;
}

interface CentroidListClientProps {
  initialRoles: RoleMetadata[];
}

export function CentroidListClient({ initialRoles }: CentroidListClientProps) {
  const [roles, setRoles] = useState<RoleMetadata[]>(initialRoles);
  const [isPending, startTransition] = useTransition();
  const [recomputingRole, setRecomputingRole] = useState<string | null>(null);

  const handleRecompute = (roleSlug: ProgrammaticRoleSlug) => {
    setRecomputingRole(roleSlug);
    startTransition(async () => {
      try {
        const result = await recomputeCentroidAction(roleSlug);
        
        // Update the role in the list
        setRoles((prev) =>
          prev.map((role) =>
            role.slug === roleSlug
              ? {
                  ...role,
                  exists: result.success,
                  updated_at: result.updated_at,
                }
              : role
          )
        );

        if (result.success) {
          // Optionally show success message
          console.log(
            `[CentroidListClient] Successfully recomputed centroid for ${roleSlug} (mode: ${result.mode ?? "unknown"})`
          );
        } else {
          console.error(`[CentroidListClient] Failed to recompute centroid for ${roleSlug}:`, result.error);
        }
      } catch (error) {
        console.error(`[CentroidListClient] Error recomputing centroid for ${roleSlug}:`, error);
      } finally {
        setRecomputingRole(null);
      }
    });
  };

  const formatDate = (dateString?: string) => {
    if (!dateString) return "Never";
    try {
      return new Date(dateString).toLocaleString();
    } catch {
      return dateString;
    }
  };

  return (
    <div className="space-y-4">
      {roles.map((role) => (
        <div
          key={role.slug}
          className="flex items-center justify-between p-4 border rounded-lg"
        >
          <div className="flex-1">
            <div className="flex items-center gap-3">
              <h3 className="font-semibold">{role.label}</h3>
              <span
                className={`text-xs px-2 py-1 rounded ${
                  role.exists
                    ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
                    : "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200"
                }`}
              >
                {role.exists ? "✓ Exists" : "✗ Missing"}
              </span>
            </div>
            <p className="text-sm text-muted-foreground mt-1">
              Updated: {formatDate(role.updated_at)}
            </p>
          </div>
          <Button
            onClick={() => handleRecompute(role.slug)}
            disabled={isPending || recomputingRole === role.slug}
            size="sm"
            variant="outline"
          >
            {recomputingRole === role.slug ? "Computing..." : "Recompute"}
          </Button>
        </div>
      ))}
    </div>
  );
}

