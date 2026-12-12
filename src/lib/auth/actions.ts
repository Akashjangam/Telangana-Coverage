"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import {
  NEUTRAL_RESET_CONFIRMATION,
  PASSWORD_RULE_REGEX,
} from "@/lib/auth/password-validation";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import type { Profile, UserRole } from "@/types/database";

export interface AuthActionState {
  status: "idle" | "success" | "error";
  message: string;
}

const loginSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address."),
  password: z.string().min(1, "Password is required."),
});

const forgotPasswordSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address."),
});

const resetPasswordSchema = z
  .object({
    password: z
      .string()
      .min(8, "Password must be at least 8 characters long.")
      .max(128, "Password must be 128 characters or fewer.")
      .regex(
        PASSWORD_RULE_REGEX,
        "Password must include at least one letter and one number."
      ),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

async function recordLoginAudit(
  actorId: string,
  role: UserRole,
  email: string
): Promise<void> {
  try {
    const admin = createAdminClient();
    await admin.from("audit_logs").insert({
      actor_id: actorId,
      action: "auth.login",
      entity_type: "profile",
      entity_id: actorId,
      metadata: { role, email },
    });
  } catch {
    // Do not block sign-in if audit_logs or service key is unavailable
  }
}

export async function loginAction(
  formData: FormData,
  expectedRole: UserRole
): Promise<AuthActionState> {
  const parsed = loginSchema.safeParse({
    email: String(formData.get("email") ?? ""),
    password: String(formData.get("password") ?? ""),
  });

  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message;
    return {
      status: "error",
      message: firstIssue || "Please provide a valid email and password.",
    };
  }

  let signedInUserId: string | null = null;
  let signedInEmail = parsed.data.email;

  try {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.signInWithPassword({
      email: parsed.data.email,
      password: parsed.data.password,
    });

    if (error || !data.user) {
      return {
        status: "error",
        message: "Invalid email or password.",
      };
    }

    const { data: profileData, error: profileError } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", data.user.id)
      .maybeSingle();

    const profile = profileData as Profile | null;

    if (
      profileError ||
      !profile ||
      !profile.is_active ||
      profile.role !== expectedRole
    ) {
      await supabase.auth.signOut();
      return {
        status: "error",
        message:
          expectedRole === "owner"
            ? "Access denied. This portal is restricted to active editorial owners."
            : "Access denied. Your reporter account is inactive or not authorized for this portal.",
      };
    }

    signedInUserId = data.user.id;
    signedInEmail = profile.email;
  } catch {
    return {
      status: "error",
      message:
        "Authentication service is unavailable. Verify Supabase configuration in .env.local.",
    };
  }

  await recordLoginAudit(signedInUserId, expectedRole, signedInEmail);

  redirect(
    expectedRole === "owner" ? "/admin/dashboard" : "/reporter/dashboard"
  );
}

export async function ownerLoginFormAction(
  _prevState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  return loginAction(formData, "owner");
}

export async function reporterLoginFormAction(
  _prevState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  return loginAction(formData, "reporter");
}

export async function forgotPasswordAction(
  formData: FormData
): Promise<AuthActionState> {
  const parsed = forgotPasswordSchema.safeParse({
    email: String(formData.get("email") ?? ""),
  });

  if (!parsed.success) {
    return {
      status: "error",
      message:
        parsed.error.issues[0]?.message ||
        "Please enter a valid email address.",
    };
  }

  const siteUrl =
    process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ||
    "http://localhost:3000";

  try {
    const supabase = await createClient();
    await supabase.auth.resetPasswordForEmail(
      parsed.data.email.trim().toLowerCase(),
      {
        redirectTo: `${siteUrl}/auth/callback?next=/auth/reset-password`,
      }
    );
  } catch {
    // Swallow provider errors so email existence cannot be enumerated
  }

  return {
    status: "success",
    message: NEUTRAL_RESET_CONFIRMATION,
  };
}

export async function forgotPasswordFormAction(
  _prevState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  return forgotPasswordAction(formData);
}

export async function resetPasswordAction(
  formData: FormData
): Promise<AuthActionState> {
  const parsed = resetPasswordSchema.safeParse({
    password: String(formData.get("password") ?? ""),
    confirmPassword: String(formData.get("confirmPassword") ?? ""),
  });

  if (!parsed.success) {
    return {
      status: "error",
      message:
        parsed.error.issues[0]?.message ||
        "Please enter a strong password (minimum 8 characters).",
    };
  }

  let destination = "/reporter/dashboard";

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return {
        status: "error",
        message:
          "Your password reset session has expired. Please request a new reset link.",
      };
    }

    const { error } = await supabase.auth.updateUser({
      password: parsed.data.password,
    });

    if (error) {
      return {
        status: "error",
        message: error.message || "Unable to update password.",
      };
    }

    const { data: profileData } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();

    if (profileData?.role === "owner") {
      destination = "/admin/dashboard";
    } else if (profileData?.role === "reporter") {
      destination = "/reporter/dashboard";
    } else {
      destination = "/reporter/login";
    }
  } catch {
    return {
      status: "error",
      message: "Unable to connect to authentication service.",
    };
  }

  redirect(destination);
}

export async function resetPasswordFormAction(
  _prevState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  return resetPasswordAction(formData);
}

export async function logoutAction(
  redirectPath: "/admin/login" | "/reporter/login"
): Promise<never> {
  try {
    const supabase = await createClient();
    await supabase.auth.signOut();
  } catch {
    // Proceed to redirect even if session was already cleared
  }

  redirect(redirectPath);
}
