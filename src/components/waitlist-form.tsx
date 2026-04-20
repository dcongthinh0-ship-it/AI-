"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

import {
  type WaitlistFieldErrors,
  validateWaitlistInput,
} from "@/lib/waitlist";

type FormState = {
  name: string;
  email: string;
  company: string;
  useCase: string;
};

const INITIAL_FORM_STATE: FormState = {
  name: "",
  email: "",
  company: "",
  useCase: "",
};

type SubmissionState = {
  tone: "neutral" | "success" | "error";
  message: string;
};

export function WaitlistForm() {
  const router = useRouter();
  const [formState, setFormState] = useState<FormState>(INITIAL_FORM_STATE);
  const [fieldErrors, setFieldErrors] = useState<WaitlistFieldErrors>({});
  const [submissionState, setSubmissionState] = useState<SubmissionState>({
    tone: "neutral",
    message:
      "Tell us the workflow problem you would want this product to solve first. We will use it to shape the beta queue.",
  });
  const [isPending, startTransition] = useTransition();

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const validation = validateWaitlistInput(formState);
    if (!validation.isValid || !validation.data) {
      setFieldErrors(validation.errors);
      setSubmissionState({
        tone: "error",
        message: "Please fix the highlighted fields and try again.",
      });
      return;
    }

    setFieldErrors({});
    setSubmissionState({
      tone: "neutral",
      message: "Submitting your request...",
    });

    try {
      const response = await fetch("/api/waitlist", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...validation.data,
          use_case: validation.data.useCase,
        }),
      });

      const result = (await response.json()) as {
        error?: string;
        fieldErrors?: WaitlistFieldErrors;
        message?: string;
        data?: {
          position?: number;
        };
      };

      if (!response.ok) {
        setFieldErrors(result.fieldErrors ?? {});
        setSubmissionState({
          tone: "error",
          message: result.error ?? "We could not save your request. Please try again.",
        });
        return;
      }

      setFormState(INITIAL_FORM_STATE);
      setSubmissionState({
        tone: "success",
        message:
          result.message ??
          `You're in. Current beta queue position: ${result.data?.position ?? "pending"}.`,
      });
      startTransition(() => {
        router.refresh();
      });
    } catch (error) {
      console.error("Waitlist submission failed", error);
      setSubmissionState({
        tone: "error",
        message: "Network error. Please try again in a minute.",
      });
    }
  }

  function updateField<K extends keyof FormState>(field: K, value: FormState[K]) {
    setFormState((current) => ({
      ...current,
      [field]: value,
    }));

    setFieldErrors((current) => ({
      ...current,
      [field]: undefined,
    }));
  }

  const feedbackToneClass =
    submissionState.tone === "success"
      ? "border-[color:var(--accent)] bg-[color:var(--accent-soft)]/60 text-[color:var(--foreground)]"
      : submissionState.tone === "error"
        ? "border-red-300 bg-red-50 text-red-700"
        : "border-[color:var(--border)] bg-white/70 text-[color:var(--muted)]";

  return (
    <form className="space-y-5" onSubmit={handleSubmit} noValidate>
      <div className="space-y-2">
        <label className="text-sm font-medium text-[color:var(--foreground)]" htmlFor="name">
          Name
        </label>
        <input
          id="name"
          value={formState.name}
          onChange={(event) => updateField("name", event.target.value)}
          className="w-full rounded-2xl border border-[color:var(--border)] bg-white px-4 py-3 text-sm text-[color:var(--foreground)] outline-none transition focus:border-[color:var(--accent)] focus:ring-2 focus:ring-[color:var(--accent-soft)]"
          placeholder="Jordan Lee"
        />
        {fieldErrors.name ? (
          <p className="text-sm text-red-600">{fieldErrors.name}</p>
        ) : null}
      </div>

      <div className="space-y-2">
        <label className="text-sm font-medium text-[color:var(--foreground)]" htmlFor="email">
          Email
        </label>
        <input
          id="email"
          type="email"
          value={formState.email}
          onChange={(event) => updateField("email", event.target.value)}
          className="w-full rounded-2xl border border-[color:var(--border)] bg-white px-4 py-3 text-sm text-[color:var(--foreground)] outline-none transition focus:border-[color:var(--accent)] focus:ring-2 focus:ring-[color:var(--accent-soft)]"
          placeholder="jordan@company.com"
        />
        {fieldErrors.email ? (
          <p className="text-sm text-red-600">{fieldErrors.email}</p>
        ) : null}
      </div>

      <div className="space-y-2">
        <label className="text-sm font-medium text-[color:var(--foreground)]" htmlFor="company">
          Company
        </label>
        <input
          id="company"
          value={formState.company}
          onChange={(event) => updateField("company", event.target.value)}
          className="w-full rounded-2xl border border-[color:var(--border)] bg-white px-4 py-3 text-sm text-[color:var(--foreground)] outline-none transition focus:border-[color:var(--accent)] focus:ring-2 focus:ring-[color:var(--accent-soft)]"
          placeholder="Northline Studio"
        />
        {fieldErrors.company ? (
          <p className="text-sm text-red-600">{fieldErrors.company}</p>
        ) : null}
      </div>

      <div className="space-y-2">
        <label className="text-sm font-medium text-[color:var(--foreground)]" htmlFor="useCase">
          What would you want RelayOps to handle first?
        </label>
        <textarea
          id="useCase"
          value={formState.useCase}
          onChange={(event) => updateField("useCase", event.target.value)}
          className="min-h-32 w-full rounded-2xl border border-[color:var(--border)] bg-white px-4 py-3 text-sm text-[color:var(--foreground)] outline-none transition focus:border-[color:var(--accent)] focus:ring-2 focus:ring-[color:var(--accent-soft)]"
          placeholder="Example: I want one place to review inbound leads, replies, and follow-up tasks without using a full CRM."
        />
        {fieldErrors.useCase ? (
          <p className="text-sm text-red-600">{fieldErrors.useCase}</p>
        ) : null}
      </div>

      <button
        type="submit"
        disabled={isPending}
        className="flex w-full items-center justify-center rounded-full bg-[color:var(--foreground)] px-5 py-3 text-sm font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isPending ? "Saving request..." : "Join Beta Waitlist"}
      </button>

      <div className={`rounded-2xl border px-4 py-3 text-sm ${feedbackToneClass}`}>
        {submissionState.message}
      </div>
    </form>
  );
}
