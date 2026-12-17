import { redirect } from "next/navigation";

export default function DuplicateRolesRedirectPage() {
  redirect("/staff-accounts");
}
