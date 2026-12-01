import { BookOpen, Database } from "lucide-react";
import { DashboardPageHeader } from "@/components/dashboard/page-header";
import { SubjectCatalog } from "@/components/dashboard/subject-catalog";
import { createClient } from "@/lib/supabase/server";
import { DEFAULT_SUBJECTS } from "@/lib/subjects";

function isMissingTable(error: { code?: string } | null) {
  return error?.code === "42P01" || error?.code === "PGRST205";
}

export default async function SubjectsPage() {
  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  const userId = claimsData?.claims?.sub;

  const [catalogResult, selectionResult, profileResult] = await Promise.all([
    supabase.from("subjects").select("code, name, description").eq("is_active", true).order("name"),
    typeof userId === "string"
      ? supabase.from("student_subjects").select("subject_code").eq("user_id", userId)
      : Promise.resolve({ data: null, error: { code: "AUTH" } }),
    typeof userId === "string"
      ? supabase.from("student_profiles").select("plan_tier").eq("user_id", userId).maybeSingle()
      : Promise.resolve({ data: null, error: { code: "AUTH" } }),
  ]);

  const errors = [catalogResult.error, selectionResult.error, profileResult.error];
  const migrationMissing = errors.some(isMissingTable);
  const hasReadError = errors.some(Boolean);
  const subjects = catalogResult.data?.length ? catalogResult.data : DEFAULT_SUBJECTS;
  const selectedCodes = selectionResult.data?.map(({ subject_code }) => subject_code) ?? [];
  const planTier = profileResult.data?.plan_tier === "premium" ? "premium" : "free";

  return (
    <>
      <DashboardPageHeader eyebrow="My subjects" title="Choose your O-Level subjects" description="Select the Cambridge O-Level subjects you want in your study plan. Your choices are saved to your account." />

      <div className="mb-6 flex gap-3 rounded-2xl border border-blue-100 bg-blue-50/70 p-4 sm:p-5">
        <span className="mt-0.5 text-blue-700"><BookOpen size={19} /></span>
        <p className="text-sm leading-6 text-blue-950"><span className="font-bold">Free plan:</span> choose up to two subjects. You can remove a subject any time to make room for another.</p>
      </div>

      {migrationMissing && (
        <div role="status" className="mb-6 flex gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-950 sm:p-5">
          <Database className="mt-0.5 shrink-0 text-amber-700" size={19} />
          <p><span className="font-bold">Database setup is needed.</span> The catalog is shown for browsing, but selections are disabled until the migration in <code className="rounded bg-amber-100 px-1">supabase/migrations/202611290001_student_subjects.sql</code> is applied to the EduAI Supabase project.</p>
        </div>
      )}

      {!migrationMissing && hasReadError && (
        <p role="alert" className="mb-6 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          We couldn’t load your saved subjects. Please refresh the page or try again later.
        </p>
      )}

      <SubjectCatalog
        subjects={subjects}
        selectedCodes={selectedCodes}
        planTier={planTier}
        enabled={!hasReadError && typeof userId === "string"}
      />
    </>
  );
}
