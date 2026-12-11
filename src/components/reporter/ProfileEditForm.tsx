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
      className="space-y-4 rounded-lg border border-tc-border bg-tc-white p-6"
    >
      <h2 className="text-base font-bold text-tc-black">
        Update Reporter Details
      </h2>

      {state.status !== "idle" && state.message && (
        <div
          role="status"
          className={
            state.status === "success"
              ? "rounded-md border border-tc-success/40 bg-tc-success/10 px-3.5 py-2.5 text-sm font-medium text-tc-success"
              : "rounded-md border border-tc-red/40 bg-tc-red/10 px-3.5 py-2.5 text-sm font-medium text-tc-red"
          }
        >
          {state.message}
        </div>
      )}

      <div>
        <label
          htmlFor="profile-fullname"
          className="block text-sm font-semibold text-tc-black"
        >
          Full Name *
        </label>
        <input
          id="profile-fullname"
          name="full_name"
          type="text"
          required
          defaultValue={initialFullName}
          className="mt-1 w-full rounded-md border border-tc-border px-3 py-2 text-sm text-tc-black focus:border-tc-red focus:outline-none"
        />
      </div>

      <div>
        <label
          htmlFor="profile-phone"
          className="block text-sm font-semibold text-tc-black"
        >
          Phone Number
        </label>
        <input
          id="profile-phone"
          name="phone"
          type="tel"
          defaultValue={initialPhone}
          placeholder="+91 98XXXXXXXX"
          className="mt-1 w-full rounded-md border border-tc-border px-3 py-2 text-sm text-tc-black focus:border-tc-red focus:outline-none"
        />
      </div>

      <div>
        <label
          htmlFor="profile-bio"
          className="block text-sm font-semibold text-tc-black"
        >
          Reporter Bio
        </label>
        <textarea
          id="profile-bio"
          name="bio"
          rows={4}
          defaultValue={initialBio}
          placeholder="District beat, journalism experience, and areas of coverage..."
          className="mt-1 w-full rounded-md border border-tc-border px-3 py-2 text-sm text-tc-black focus:border-tc-red focus:outline-none"
        />
      </div>

      <button
        type="submit"
        disabled={isPending}
        className="rounded-md bg-tc-red px-5 py-2 text-sm font-semibold text-tc-white transition-colors hover:bg-tc-red-dark disabled:opacity-60"
      >
        {isPending ? "Saving..." : "Save Profile"}
      </button>
    </form>
  );
}
