import { AdminShell } from "@/components/AdminShell";
import { FrozenStudentsWorkspace } from "@/features/frozen-students/components/FrozenStudentsWorkspace";

export default function FrozenStudentsPage() {
  return (
    <AdminShell title="Frozen Students">
      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        <FrozenStudentsWorkspace />
      </div>
    </AdminShell>
  );
}
