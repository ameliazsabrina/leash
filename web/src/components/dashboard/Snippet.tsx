import { CopyButton } from "@/components/dashboard/Address";

export function Snippet({ code, label }: { code: string; label: string }) {
  return (
    <div className="flex items-start gap-2 rounded-md border-[1.5px] border-ink bg-paper">
      <pre className="min-w-0 flex-1 overflow-x-auto px-3 py-2.5 text-xs leading-relaxed">
        <code>{code}</code>
      </pre>
      <CopyButton value={code} label={`Copy ${label}`} />
    </div>
  );
}
