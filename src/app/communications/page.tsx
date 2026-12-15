import { AdminShell } from "@/components/AdminShell";
import { CommunicationsWorkspace } from "@/features/communications/components/CommunicationsWorkspace";

export default function CommunicationsPage() {
  return (
    <AdminShell title="Notices & Events">
      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        <CommunicationsWorkspace />
      </div>
    </AdminShell>
  );
}
