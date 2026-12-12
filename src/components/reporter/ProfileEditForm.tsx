"use client";

import { useActionState } from "react";
import {
  updateReporterProfileFormAction,
  type ProfileUpdateState,
} from "@/lib/reporter/actions";

interface ProfileEditFormProps {
  initialFullName: string;
  initialPhone: string;
  initialBio: string;
}

const INITIAL_STATE: ProfileUpdateState = {
  status: "idle",
  message: "",
};

export function ProfileEditForm({
  initialFullName,
  initialPhone,
  initialBio,
}: ProfileEditFormProps) {
  const [state, formAction, isPending] = useActionState(
    updateReporterProfileFormAction,
    INITIAL_STATE
  );

  return (
    <form
      action={formAction}
      className="space-y-5 rounded border border-zinc-200 bg-white p-5 sm:p-6"
    >
      <div className="border-b border-zinc-200 pb-3">
        <h2 className="border-l-4 border-[#C8102E] pl-3 text-sm font-bold uppercase tracking-wide text-[#121212]">
          Update Reporter Details
        </h2>
      </div>

      {state.status !== "idle" && state.message && (
        <div
          role="status"
          className={
            state.status === "success"
              ? "rounded border border-emerald-300 bg-emerald-50 px-3.5 py-2.5 text-sm font-medium text-emerald-800"
              : "rounded border border-[#C8102E]/40 bg-[#C8102E]/10 px-3.5 py-2.5 text-sm font-medium text-[#C8102E]"
          }
        >
          {state.message}
        </div>
      )}

      <div>
        <label
          htmlFor="profile-fullname"
          className="block text-xs font-bold uppercase tracking-wider text-[#121212]"
        >
          Full Name *
        </label>
        <input
          id="profile-fullname"
          name="full_name"
          type="text"
          required
          defaultValue={initialFullName}
          className="mt-1.5 w-full rounded border border-zinc-200 bg-white px-3.5 py-2 text-sm text-[#121212] transition-colors focus:border-[#C8102E] focus:outline-none focus:ring-2 focus:ring-[#C8102E]/20"
        />
      </div>

      <div>
        <label
          htmlFor="profile-phone"
          className="block text-xs font-bold uppercase tracking-wider text-[#121212]"
        >
          Phone Number
        </label>
        <input
          id="profile-phone"
          name="phone"
          type="tel"
          defaultValue={initialPhone}
          placeholder="+91 98XXXXXXXX"
          className="mt-1.5 w-full rounded border border-zinc-200 bg-white px-3.5 py-2 text-sm text-[#121212] transition-colors focus:border-[#C8102E] focus:outline-none focus:ring-2 focus:ring-[#C8102E]/20"
        />
      </div>

      <div>
        <label
          htmlFor="profile-bio"
          className="block text-xs font-bold uppercase tracking-wider text-[#121212]"
        >
          Reporter Bio
        </label>
        <textarea
          id="profile-bio"
          name="bio"
          rows={4}
          defaultValue={initialBio}
          placeholder="District beat, journalism experience, and areas of coverage..."
          className="mt-1.5 w-full rounded border border-zinc-200 bg-white px-3.5 py-2 text-sm text-[#121212] transition-colors focus:border-[#C8102E] focus:outline-none focus:ring-2 focus:ring-[#C8102E]/20"
        />
      </div>

      <button
        type="submit"
        disabled={isPending}
        className="rounded bg-[#C8102E] px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#9E0B22] disabled:opacity-60"
      >
        {isPending ? "Saving..." : "Save Profile"}
      </button>
    </form>
  );
}
