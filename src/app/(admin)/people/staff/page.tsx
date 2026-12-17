import { redirect } from "next/navigation";

export default function DuplicateStaffRedirectPage() {
  redirect("/staff-accounts");
}
