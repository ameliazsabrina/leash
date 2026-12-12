import type { TxState } from "@/components/dashboard/use-tx";

export function TxNote({ state, done }: { state: Pick<TxState, "error" | "hash">; done?: string }) {
  return (
    <p role="status" aria-live="polite" className="min-h-6 text-xs">
      {state.error && <span className="rounded border border-ink bg-red px-2 py-0.5">{state.error}</span>}
      {state.hash && (
        <span className="rounded border border-ink bg-yellow px-2 py-0.5">
          {done ?? "Done"} · tx {state.hash.slice(0, 10)}…
        </span>
      )}
    </p>
  );
}
