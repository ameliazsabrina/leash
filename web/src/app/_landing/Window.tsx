import type { ReactNode } from "react";

/** A card with a small header row: title on the left, optional note on the right. */
export function Window({
  title,
  aside,
  featured = false,
  className = "",
  children,
}: {
  title: ReactNode;
  aside?: ReactNode;
  featured?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={`card overflow-hidden ${featured ? "bg-yellow" : ""} ${className}`}>
      <div className="label flex items-center justify-between gap-4 border-b-[1.5px] border-ink px-4 py-2.5">
        <span className="truncate">{title}</span>
        {aside && <span className="shrink-0 font-normal text-ink/60">{aside}</span>}
      </div>
      {children}
    </div>
  );
}

/** `paid` in yellow; a refusal shows its realm error code in red. */
export function Status({ code }: { code: string }) {
  const paid = code === "paid";
  return (
    <span
      className={`inline-flex w-fit items-center rounded border border-ink px-2 py-0.5 text-xs font-semibold text-ink ${
        paid ? "bg-yellow" : "bg-red"
      }`}
    >
      {paid ? "✓ paid" : code}
    </span>
  );
}

/** Eyebrow, heading with a highlighted tail, and an optional lead paragraph. */
export function SectionHead({
  id,
  eyebrow,
  title,
  mark,
  lead,
  dark = false,
}: {
  id?: string;
  eyebrow: string;
  title: string;
  mark: string;
  lead?: ReactNode;
  dark?: boolean;
}) {
  return (
    <div className="max-w-2xl">
      <p className={`text-[0.8125rem] ${dark ? "text-paper/60" : "text-ink/60"}`}># {eyebrow}</p>
      <h2 id={id} className="title mt-3">
        {title}{" "}
        <span
          className={`box-decoration-clone px-[0.22em] ${dark ? "bg-yellow text-ink" : "bg-ink text-paper"}`}
        >
          {mark}
        </span>
      </h2>
      {lead && <p className="mt-6 text-sm leading-relaxed md:text-base">{lead}</p>}
    </div>
  );
}
