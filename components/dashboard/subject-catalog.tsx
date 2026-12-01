"use client";

import { useActionState } from "react";
import {
  BookOpen,
  BrainCircuit,
  Calculator,
  Check,
  FlaskConical,
  LineChart,
  Microscope,
  Sigma,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { updateSubjectSelection } from "@/app/dashboard/subjects/actions";
import {
  SUBJECT_ACTION_INITIAL_STATE,
  type Subject,
} from "@/lib/subjects";

const subjectIcons: Record<string, { icon: LucideIcon; tone: string }> = {
  "4024": { icon: Sigma, tone: "bg-blue-50 text-blue-700" },
  "5054": { icon: BrainCircuit, tone: "bg-violet-50 text-violet-700" },
  "5070": { icon: FlaskConical, tone: "bg-emerald-50 text-emerald-700" },
  "5090": { icon: Microscope, tone: "bg-rose-50 text-rose-700" },
  "2210": { icon: Calculator, tone: "bg-amber-50 text-amber-700" },
  "2281": { icon: LineChart, tone: "bg-cyan-50 text-cyan-700" },
};

export function SubjectCatalog({
  subjects,
  selectedCodes,
  planTier,
  enabled,
}: {
  subjects: Subject[];
  selectedCodes: string[];
  planTier: "free" | "premium";
  enabled: boolean;
}) {
  const [state, formAction, pending] = useActionState(
    updateSubjectSelection,
    SUBJECT_ACTION_INITIAL_STATE,
  );
  const freePlanLimitReached = planTier === "free" && selectedCodes.length >= 2;

  return (
    <>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm font-semibold text-slate-700" aria-live="polite">
          {planTier === "free"
            ? `${selectedCodes.length} of 2 subjects selected on your free plan`
            : `${selectedCodes.length} subjects selected`}
        </p>
        {state.message && (
          <p
            role={state.status === "error" ? "alert" : "status"}
            className={`text-sm font-medium ${state.status === "error" ? "text-rose-700" : "text-emerald-700"}`}
          >
            {state.message}
          </p>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {subjects.map((subject) => {
          const { icon: Icon, tone } = subjectIcons[subject.code] ?? {
            icon: BookOpen,
            tone: "bg-blue-50 text-blue-700",
          };
          const selected = selectedCodes.includes(subject.code);
          const disabled = !enabled || pending || (!selected && freePlanLimitReached);

          return (
            <article
              key={subject.code}
              className={`rounded-2xl border bg-white p-5 transition sm:p-6 ${selected ? "border-blue-300 shadow-sm shadow-blue-950/5" : "border-slate-200 hover:border-blue-200 hover:shadow-lg hover:shadow-blue-950/5"}`}
            >
              <div className="flex items-start justify-between gap-4">
                <span className={`flex h-12 w-12 items-center justify-center rounded-2xl ${tone}`}><Icon size={22} /></span>
                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-600">{subject.code}</span>
              </div>
              <h2 className="mt-5 text-lg font-bold text-slate-950">{subject.name}</h2>
              <p className="mt-2 min-h-12 text-sm leading-6 text-slate-600">{subject.description}</p>
              <div className="mt-5 flex items-center justify-between gap-3 border-t border-slate-100 pt-4">
                <span className="flex items-center gap-2 text-xs font-semibold text-slate-500"><BookOpen size={15} /> Cambridge O-Level</span>
                <form action={formAction}>
                  <input type="hidden" name="subjectCode" value={subject.code} />
                  <input type="hidden" name="intent" value={selected ? "remove" : "add"} />
                  <button
                    type="submit"
                    disabled={disabled}
                    aria-label={`${selected ? "Remove" : "Add"} ${subject.name}${disabled && !selected ? "; free plan limit reached" : ""}`}
                    className={`inline-flex min-w-24 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition disabled:cursor-not-allowed disabled:opacity-50 ${selected ? "border border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100" : "bg-blue-600 text-white hover:bg-blue-700"}`}
                  >
                    {selected && <Check size={14} />}
                    {pending ? "Saving…" : selected ? "Selected" : "Add subject"}
                  </button>
                </form>
              </div>
            </article>
          );
        })}
      </div>
    </>
  );
}
