import Link from "next/link";
import { cn } from "@/lib/utils/cn";

interface SectionHeaderProps {
  title: string;
  href?: string;
  viewAllLabel?: string;
  className?: string;
}

export function SectionHeader({
  title,
  href,
  viewAllLabel,
  className,
}: SectionHeaderProps) {
  return (
    <div
      className={cn(
        "flex items-center justify-between border-b-2 border-tc-red pb-1.5",
        className
      )}
    >
      <div className="flex items-center gap-2">
        <span
          aria-hidden="true"
          className="inline-block h-5 w-1 rounded-xs bg-tc-red"
        />
        <h2 className="text-base font-extrabold tracking-tight text-tc-black sm:text-lg">
          {title}
        </h2>
      </div>

      {href && viewAllLabel && (
        <Link
          href={href}
          className="shrink-0 text-xs font-bold text-tc-red transition-colors hover:text-tc-red-dark hover:underline"
        >
          {viewAllLabel}
        </Link>
      )}
    </div>
  );
}
