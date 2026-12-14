"use client";

import { Loader2 } from "lucide-react";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { cn } from "@/lib/utils/cn";

interface SubmitButtonProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "type"> {
  pendingLabel?: ReactNode;
  children: ReactNode;
}

/**
 * Reusable `<button type="submit">` powered by React's `useFormStatus()`
 * to give immediate disabled + spinner feedback and prevent double submits.
 */
export function SubmitButton({
  pendingLabel,
  children,
  disabled,
  className,
  ...rest
}: SubmitButtonProps) {
  const { pending } = useFormStatus();
  const isDisabled = Boolean(disabled || pending);

  return (
    <button
      type="submit"
      disabled={isDisabled}
      aria-busy={pending || undefined}
      className={cn(
        "inline-flex items-center justify-center gap-1.5 disabled:cursor-not-allowed disabled:opacity-60",
        className
      )}
      {...rest}
    >
      {pending && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
      <span>{pending && pendingLabel ? pendingLabel : children}</span>
    </button>
  );
}
