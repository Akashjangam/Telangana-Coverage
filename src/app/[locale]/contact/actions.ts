"use server";

import { headers } from "next/headers";
import { z } from "zod";
import { isValidLocale, type Locale } from "@/i18n/config";
import { createAdminClient, isServiceRoleConfigured } from "@/lib/supabase/admin";
import { createPublicClient } from "@/lib/supabase/public";
import { checkRateLimit, getClientIpFromHeaders } from "@/lib/utils/rate-limit";

export interface FeedbackActionState {
  status: "idle" | "success" | "error";
  message: string;
  fieldErrors?: Partial<
    Record<"name" | "email" | "phone" | "subject" | "message" | "district_id", string>
  >;
}

const feedbackSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters.").max(120),
  email: z
    .string()
    .trim()
    .email("Please enter a valid email address.")
    .max(180)
    .optional()
    .or(z.literal("")),
  phone: z
    .string()
    .trim()
    .max(20, "Phone number is too long.")
    .optional()
    .or(z.literal("")),
  subject: z
    .string()
    .trim()
    .min(3, "Subject must be at least 3 characters.")
    .max(200),
  message: z
    .string()
    .trim()
    .min(10, "Message must be at least 10 characters.")
    .max(3000),
  district_id: z
    .string()
    .trim()
    .uuid("Invalid district selection.")
    .optional()
    .or(z.literal("")),
});

function getFeedbackWriteClient() {
  if (isServiceRoleConfigured()) {
    try {
      return createAdminClient();
    } catch {
      // Fall back to public anon client
    }
  }
  return createPublicClient();
}

export async function submitFeedback(
  _prevState: FeedbackActionState,
  formData: FormData
): Promise<FeedbackActionState> {
  let isTelugu = true;

  try {
    const rawLocale = String(formData.get("locale") ?? "te");
    const locale: Locale = isValidLocale(rawLocale) ? rawLocale : "te";
    isTelugu = locale === "te";

    const requestHeaders = await headers();
    const clientIp = getClientIpFromHeaders(requestHeaders);
    const rate = checkRateLimit({
      key: `contact-feedback:${clientIp}`,
      limit: 5,
      windowMs: 10 * 60_000,
    });

    if (!rate.allowed) {
      return {
        status: "error",
        message: isTelugu
          ? `మీరు చాలా త్వరగా ఎక్కువ సందేశాలు పంపారు. దయచేసి ${rate.retryAfterSeconds} సెకన్ల తర్వాత మళ్లీ ప్రయత్నించండి.`
          : `Too many feedback submissions. Please wait ${rate.retryAfterSeconds} seconds before trying again.`,
      };
    }

    const parsed = feedbackSchema.safeParse({
      name: String(formData.get("name") ?? ""),
      email: String(formData.get("email") ?? ""),
      phone: String(formData.get("phone") ?? ""),
      subject: String(formData.get("subject") ?? ""),
      message: String(formData.get("message") ?? ""),
      district_id: String(formData.get("district_id") ?? ""),
    });

    if (!parsed.success) {
      const flattened = parsed.error.flatten().fieldErrors;
      return {
        status: "error",
        message: isTelugu
          ? "దయచేసి ఫారమ్‌లో ఉన్న లోపాలను సరిదిద్దండి."
          : "Please review the highlighted fields and try again.",
        fieldErrors: {
          name: flattened.name?.[0],
          email: flattened.email?.[0],
          phone: flattened.phone?.[0],
          subject: flattened.subject?.[0],
          message: flattened.message?.[0],
          district_id: flattened.district_id?.[0],
        },
      };
    }

    const supabase = getFeedbackWriteClient();
    const { error } = await supabase.from("feedback").insert({
      name: parsed.data.name,
      email: parsed.data.email || null,
      phone: parsed.data.phone || null,
      subject: parsed.data.subject,
      message: parsed.data.message,
      district_id: parsed.data.district_id || null,
      is_resolved: false,
    });

    if (error) {
      console.error("[contact/submitFeedback] Insert error:", error.message);
      return {
        status: "error",
        message: isTelugu
          ? "ప్రస్తుతం మీ సందేశాన్ని పంపలేకపోయాము. దయచేసి కొద్దిసేపటి తర్వాత ప్రయత్నించండి."
          : "Unable to submit feedback right now. Please try again shortly.",
      };
    }

    return {
      status: "success",
      message: isTelugu
        ? "మీ అభిప్రాయం / వార్తా సమాచారం విజయవంతంగా అందింది. ధన్యవాదాలు!"
        : "Thank you! Your feedback has been submitted to our editorial desk.",
    };
  } catch (err) {
    console.error("[contact/submitFeedback] Unexpected error:", err);
    return {
      status: "error",
      message: isTelugu
        ? "సర్వర్ లోపం ఏర్పడింది. దయచేసి మళ్లీ ప్రయత్నించండి."
        : "A server error occurred while sending your feedback.",
    };
  }
}

export const submitContactMessageAction = submitFeedback;
