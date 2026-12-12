"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { AdenaError } from "@/lib/adena";

export interface TxState {
  busy: boolean;
  error: string | null;
  hash: string | null;
}

export function useTx() {
  const router = useRouter();
  const [state, setState] = useState<TxState>({ busy: false, error: null, hash: null });
  const [refreshing, startTransition] = useTransition();

  async function run(fn: () => Promise<string>): Promise<string | null> {
    setState({ busy: true, error: null, hash: null });
    try {
      const hash = await fn();
      setState({ busy: false, error: null, hash });
      startTransition(() => router.refresh());
      return hash;
    } catch (e) {
      const msg = e instanceof AdenaError ? e.message : e instanceof Error ? e.message : "The transaction failed.";
      setState({ busy: false, error: msg, hash: null });
      return null;
    }
  }

  return { ...state, busy: state.busy || refreshing, run };
}
