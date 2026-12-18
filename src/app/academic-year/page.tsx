import { redirect } from "next/navigation";

export default function LegacyAcademicYearRedirect() {
  redirect("/academic/years");
}
