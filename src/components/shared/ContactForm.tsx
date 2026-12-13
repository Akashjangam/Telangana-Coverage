"use client";

import { useActionState } from "react";
import {
  submitFeedback,
  type FeedbackActionState,
} from "@/app/[locale]/contact/actions";
import type { Locale } from "@/i18n/config";
import type { District } from "@/types/database";

interface ContactFormProps {
  locale: Locale;
  districts: District[];
}

const INITIAL_STATE: FeedbackActionState = {
  status: "idle",
  message: "",
};

export function ContactForm({ locale, districts }: ContactFormProps) {
  const [state, formAction, isPending] = useActionState(
    submitFeedback,
    INITIAL_STATE
  );
  const isTelugu = locale === "te";
  const safeDistricts = Array.isArray(districts)
    ? districts.filter(
        (district): district is District =>
          Boolean(district) &&
          typeof district.id === "string" &&
          district.id.trim().length > 0
      )
    : [];

  return (
    <form
      action={formAction}
      className="space-y-4 rounded-lg border border-tc-border bg-tc-white p-6 shadow-xs"
    >
      <input type="hidden" name="locale" value={locale} />

      {state.status !== "idle" && (
        <div
          role="status"
          className={
            state.status === "success"
              ? "rounded border border-tc-success/40 bg-tc-success/10 px-4 py-3 text-sm font-medium text-tc-success"
              : "rounded border border-tc-red/40 bg-tc-red/10 px-4 py-3 text-sm font-medium text-tc-red"
          }
        >
          {state.message}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="feedback-name"
            className="block text-sm font-semibold text-tc-black"
          >
            {isTelugu ? "మీ పేరు *" : "Your Name *"}
          </label>
          <input
            id="feedback-name"
            name="name"
            type="text"
            required
            className="mt-1 w-full rounded border border-tc-border px-3 py-2 text-sm text-tc-black focus:border-tc-red focus:outline-none"
          />
          {state.fieldErrors?.name && (
            <p className="mt-1 text-xs text-tc-red">{state.fieldErrors.name}</p>
          )}
        </div>

        <div>
          <label
            htmlFor="feedback-email"
            className="block text-sm font-semibold text-tc-black"
          >
            {isTelugu ? "ఈమెయిల్" : "Email (optional)"}
          </label>
          <input
            id="feedback-email"
            name="email"
            type="email"
            className="mt-1 w-full rounded border border-tc-border px-3 py-2 text-sm text-tc-black focus:border-tc-red focus:outline-none"
          />
          {state.fieldErrors?.email && (
            <p className="mt-1 text-xs text-tc-red">
              {state.fieldErrors.email}
            </p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="feedback-phone"
            className="block text-sm font-semibold text-tc-black"
          >
            {isTelugu ? "ఫోన్ నంబర్" : "Phone (optional)"}
          </label>
          <input
            id="feedback-phone"
            name="phone"
            type="tel"
            className="mt-1 w-full rounded border border-tc-border px-3 py-2 text-sm text-tc-black focus:border-tc-red focus:outline-none"
          />
          {state.fieldErrors?.phone && (
            <p className="mt-1 text-xs text-tc-red">
              {state.fieldErrors.phone}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="feedback-district"
            className="block text-sm font-semibold text-tc-black"
          >
            {isTelugu ? "జిల్లా" : "District (optional)"}
          </label>
          <select
            id="feedback-district"
            name="district_id"
            defaultValue=""
            className="mt-1 w-full rounded border border-tc-border bg-tc-white px-3 py-2 text-sm text-tc-black focus:border-tc-red focus:outline-none"
          >
            <option value="" className="bg-white text-[#121212]">
              {isTelugu ? "-- జిల్లా ఎంచుకోండి --" : "-- Select District --"}
            </option>
            {safeDistricts.map((district) => (
              <option
                key={district.id}
                value={district.id}
                className="bg-white text-[#121212]"
              >
                {isTelugu ? district.name_te : district.name_en}
              </option>
            ))}
          </select>
          {state.fieldErrors?.district_id && (
            <p className="mt-1 text-xs text-tc-red">
              {state.fieldErrors.district_id}
            </p>
          )}
        </div>
      </div>

      <div>
        <label
          htmlFor="feedback-subject"
          className="block text-sm font-semibold text-tc-black"
        >
          {isTelugu ? "విషయం *" : "Subject *"}
        </label>
        <input
          id="feedback-subject"
          name="subject"
          type="text"
          required
          className="mt-1 w-full rounded border border-tc-border px-3 py-2 text-sm text-tc-black focus:border-tc-red focus:outline-none"
        />
        {state.fieldErrors?.subject && (
          <p className="mt-1 text-xs text-tc-red">
            {state.fieldErrors.subject}
          </p>
        )}
      </div>

      <div>
        <label
          htmlFor="feedback-message"
          className="block text-sm font-semibold text-tc-black"
        >
          {isTelugu ? "సందేశం *" : "Message *"}
        </label>
        <textarea
          id="feedback-message"
          name="message"
          rows={5}
          required
          className="mt-1 w-full rounded border border-tc-border px-3 py-2 text-sm text-tc-black focus:border-tc-red focus:outline-none"
        />
        {state.fieldErrors?.message && (
          <p className="mt-1 text-xs text-tc-red">
            {state.fieldErrors.message}
          </p>
        )}
      </div>

      <button
        type="submit"
        disabled={isPending}
        className="rounded bg-tc-red px-6 py-2.5 text-sm font-semibold text-tc-white transition-colors hover:bg-tc-red-dark disabled:opacity-60"
      >
        {isPending
          ? isTelugu
            ? "పంపబడుతోంది..."
            : "Submitting..."
          : isTelugu
            ? "సందేశం పంపండి"
            : "Submit Feedback"}
      </button>
    </form>
  );
}
