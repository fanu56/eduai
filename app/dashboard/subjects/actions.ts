"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { SubjectActionState } from "@/lib/subjects";

const allowedSubjectCodes = new Set(["4024", "5054", "5070", "5090", "2210", "2281"]);

export async function updateSubjectSelection(
  _previousState: SubjectActionState,
  formData: FormData,
): Promise<SubjectActionState> {
  const subjectCode = formData.get("subjectCode");
  const intent = formData.get("intent");

  if (typeof subjectCode !== "string" || !allowedSubjectCodes.has(subjectCode)) {
    return { status: "error", message: "Choose a subject from the catalog." };
  }

  if (intent !== "add" && intent !== "remove") {
    return { status: "error", message: "That subject action is not available." };
  }

  const supabase = await createClient();
  const { data: claimsData, error: claimsError } = await supabase.auth.getClaims();
  const userId = claimsData?.claims?.sub;

  if (claimsError || typeof userId !== "string") {
    return { status: "error", message: "Your session has expired. Sign in again to update your subjects." };
  }

  if (intent === "add") {
    const { error } = await supabase.from("student_subjects").insert({
      user_id: userId,
      subject_code: subjectCode,
    });

    if (error) {
      if (error.code === "23505") {
        return { status: "error", message: "That subject is already in your study plan." };
      }
      if (error.code === "23514") {
        return { status: "error", message: "Your free plan includes up to two subjects. Remove one before adding another." };
      }
      return { status: "error", message: "We couldn’t save that subject. Please try again." };
    }
  } else {
    const { error } = await supabase
      .from("student_subjects")
      .delete()
      .eq("user_id", userId)
      .eq("subject_code", subjectCode);

    if (error) {
      return { status: "error", message: "We couldn’t remove that subject. Please try again." };
    }
  }

  revalidatePath("/dashboard/subjects");
  revalidatePath("/dashboard");

  return {
    status: "success",
    message: intent === "add" ? "Subject added to your study plan." : "Subject removed from your study plan.",
  };
}
