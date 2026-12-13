/**
 * Extract readable diagnostics from Error instances or Supabase/PostgREST error objects.
 */
export function formatAdminError(err: unknown, fallback: string): string {
  if (err instanceof Error && err.message.trim()) {
    return err.message.trim();
  }

  if (typeof err === "object" && err !== null) {
    const obj = err as Record<string, unknown>;
    const code =
      typeof obj.code === "string" && obj.code.trim() ? obj.code.trim() : "";
    const msg =
      typeof obj.message === "string" && obj.message.trim()
        ? obj.message.trim()
        : "";
    const details =
      typeof obj.details === "string" && obj.details.trim()
        ? obj.details.trim()
        : "";
    const hint =
      typeof obj.hint === "string" && obj.hint.trim() ? obj.hint.trim() : "";

    if (msg) {
      const extra = [
        code ? `Code ${code}` : "",
        details,
        hint,
      ]
        .filter(Boolean)
        .join(" — ");
      return extra ? `${msg} (${extra})` : msg;
    }
  }

  if (typeof err === "string" && err.trim()) {
    return err.trim();
  }

  return fallback;
}
