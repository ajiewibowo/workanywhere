import { generatePageConfig } from "@/lib/sandbox/programmatic/engine/coreEngine";
import { ProgrammaticRoleDevLayout } from "@/lib/sandbox/programmatic/components/ProgrammaticRoleDevLayout";

interface PageProps {
  params: Promise<{
    role: string;
  }>;
}

/**
 * Dev page untuk testing Programmatic Engine
 * Menampilkan config yang di-generate untuk role tertentu
 */
export default async function ProgrammaticRolePage({ params }: PageProps) {
  const { role } = await params;
  const config = generatePageConfig(role);

  if (!config) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-2xl font-bold mb-4">Role Not Supported Yet</h1>
          <p className="text-gray-600">
            The role &quot;{role}&quot; is not currently supported in the programmatic engine.
          </p>
        </div>
      </div>
    );
  }

  return <ProgrammaticRoleDevLayout config={config} />;
}

