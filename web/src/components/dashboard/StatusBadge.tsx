import { Badge } from "@/components/ui/badge";
import type { AgentStatus } from "@/server/db/collections";

const STATUS: Record<AgentStatus, { label: string; variant: "secondary" | "outline" | "destructive" | "default" }> = {
  created: { label: "no allowance yet", variant: "outline" },
  active: { label: "active", variant: "secondary" },
  paused: { label: "paused", variant: "outline" },
  revoked: { label: "revoked", variant: "destructive" },
};

const FLAG: Record<string, string> = {
  low_gas: "low gas",
  no_clients: "no clients",
};

export function StatusBadge({ status }: { status: AgentStatus }) {
  const s = STATUS[status];
  return <Badge variant={s.variant}>{s.label}</Badge>;
}

export function Flags({ flags }: { flags: string[] }) {
  return (
    <>
      {flags.map((f) => (
        <Badge key={f} variant="outline" className="border-dashed">
          {FLAG[f] ?? f}
        </Badge>
      ))}
    </>
  );
}
