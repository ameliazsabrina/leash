import "server-only";
import { z } from "zod";
import { MongoServerError, ObjectId } from "mongodb";
import type { McpServer } from "@modelcontextprotocol/server";
import { isGnoAddress } from "@/server/chain/address";
import { buildSpendTx, signSpend, type Fee } from "@/server/chain/agent-signer";
import {
  broadcastSync,
  errorText,
  getAllowance,
  getGasBalance,
  provider,
  txHash,
  waitForTx,
} from "@/server/chain/client";
import { parseRefusal } from "@/server/chain/errors";
import { findToken, fromBase, toBase } from "@/server/chain/tokens";
import { collections, type ActivityDoc } from "@/server/db/collections";
import { agentPageUrl, agentTokens, isoFromUnix, jsonResult, txUrl, type ToolContext } from "@/server/mcp/context";
import { STREAK_MINUTES, STREAK_REFUSALS, idempotencyKey, pauseOnRefusalStreak, takeLock } from "@/server/mcp/guards";
import { refusal, type Refusal } from "@/server/mcp/refusals";
import { allowanceView } from "@/server/mcp/tools/get-allowance";

const SIMULATE_GAS = 20_000_000n;
const CONFIRM_TIMEOUT_MS = 20_000;

async function feeFor(gasWanted: bigint): Promise<Fee> {
  const price = await (await provider()).getGasPrice();
  const num = BigInt(Math.ceil((price?.amount ?? 1) * 1.2 * 1000));
  const den = BigInt((price?.gas ?? 1000) * 1000);
  const fee = (gasWanted * num + den - 1n) / den;
  return { gasWanted, gasFee: `${fee}ugnot` };
}

function feeAmount(fee: Fee): bigint {
  return BigInt(fee.gasFee.replace(/ugnot$/, ""));
}

export function registerTransfer(server: McpServer, ctx: ToolContext) {
  server.registerTool(
    "transfer",
    {
      title: "Transfer",
      description:
        "Pays `amount` of `token` to `to` from the owner's vault, within this agent's on-chain allowance. Check get_allowance's spendable_now first. A refusal is a normal result with a code and hint; read it, don't retry blindly. If status is \"unknown\", call get_transaction_status and never resend.",
      inputSchema: z.object({
        token: z.string().describe('Token symbol or key from list_tokens, e.g. "GNOT".'),
        to: z.string().describe("Recipient g1... address."),
        amount: z.string().describe('Decimal amount in token units, e.g. "3.5".'),
        memo: z.string().max(100).optional().describe("Short reason, shown to the owner."),
        idempotency_key: z
          .string()
          .min(1)
          .max(64)
          .optional()
          .describe("Unique per payment. Reusing it returns the first result instead of paying again."),
      }),
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: true },
    },
    async (input) => jsonResult(await transfer(ctx, input)),
  );
}

interface TransferInput {
  token: string;
  to: string;
  amount: string;
  memo?: string;
  idempotency_key?: string;
}

type TransferResult = Record<string, unknown>;

function refused(r: Refusal): TransferResult {
  return { status: "refused", refusal: r };
}

async function transfer(ctx: ToolContext, input: TransferInput): Promise<TransferResult> {
  const { agent } = ctx;

  const t = findToken(input.token);
  if (!t || !agentTokens(ctx).includes(t)) return refused(refusal("INVALID_INPUT", { detail: `Unknown token "${input.token}". See list_tokens.` }));
  if (!isGnoAddress(input.to)) return refused(refusal("INVALID_INPUT", { detail: `"${input.to}" is not a valid g1... address.` }));
  const amountBase = toBase(input.amount, t.decimals);
  if (amountBase === null) {
    return refused(refusal("INVALID_INPUT", { detail: `Amount must be a positive decimal with at most ${t.decimals} decimals.` }));
  }
  const memo = input.memo ?? "";

  if (agent.status === "paused") {
    const detail =
      agent.pausedReason === "refusal_streak"
        ? `Leash paused this agent after ${STREAK_REFUSALS} refused payments in ${STREAK_MINUTES} minutes.`
        : "The owner paused this agent.";
    return refused(refusal("AGENT_PAUSED", { detail }));
  }

  const key = idempotencyKey(input.idempotency_key, { token: t.key, to: input.to, amountBase, memo });
  const { activity } = await collections();
  const earlier = await activity.findOne({ agentId: agent._id, idempotencyKey: key });
  if (earlier) return replay(earlier);

  const release = await takeLock(agent._id);
  if (!release) return refused(refusal("IN_FLIGHT"));

  const now = new Date();
  const rowId = new ObjectId();
  try {
    try {
      await activity.insertOne({
        _id: rowId,
        agentId: agent._id,
        tool: "transfer",
        idempotencyKey: key,
        args: { token: t.symbol, to: input.to, amount: fromBase(amountBase, t.decimals), amountBase: amountBase.toString(), memo },
        result: "pending",
        createdAt: now,
        updatedAt: now,
      });
    } catch (e) {
      if (e instanceof MongoServerError && e.code === 11000) {
        const row = await activity.findOne({ agentId: agent._id, idempotencyKey: key });
        if (row) return replay(row);
      }
      throw e;
    }

    const finish = async (result: TransferResult, set: Partial<ActivityDoc>) => {
      await activity.updateOne({ _id: rowId }, { $set: { ...set, response: result, updatedAt: new Date() } });
      if (set.result === "refused") await pauseOnRefusalStreak(agent);
      return result;
    };
    const refuse = (r: Refusal) => finish(refused(r), { result: "refused", errorCode: r.code });

    const args = { tokenKey: t.key, to: input.to, amount: amountBase, memo, deadline: 0 };
    const gas = await getGasBalance(agent.agentAddress);
    const simFee = await feeFor(SIMULATE_GAS);
    let gasUsed: bigint;
    try {
      const simTx = await signSpend(buildSpendTx(agent.agentAddress, args, simFee), agent.agentAddress, agent.key, agent.agentAddress);
      const sim = await (await provider()).simulateTx(simTx);
      gasUsed = BigInt(sim.gas_used);
    } catch (e) {
      const text = errorText(e);
      const r = parseRefusal(text);
      if (r) return refuse(await realmRefusal(ctx, t.key, r.code));
      if (/UnknownAddress|account is not initialized|InsufficientFunds|InsufficientFee/i.test(text)) return refuse(refusal("LOW_GAS"));
      throw e;
    }

    const fee = await feeFor((gasUsed * 14n) / 10n + 100_000n);
    if (gas < feeAmount(fee)) return refuse(refusal("LOW_GAS"));
    const tx = await signSpend(buildSpendTx(agent.agentAddress, args, fee), agent.agentAddress, agent.key, agent.agentAddress);
    const hash = txHash(tx);
    await activity.updateOne({ _id: rowId }, { $set: { txHash: hash, updatedAt: new Date() } });

    try {
      await broadcastSync(tx);
    } catch (e) {
      const text = errorText(e);
      const r = parseRefusal(text);
      if (r) return refuse(await realmRefusal(ctx, t.key, r.code));
      if (/fetch failed|timeout|ECONN|socket/i.test(text)) return finish(unknownResult(ctx, hash), { result: "unknown" });
      return finish({ status: "failed", error: text.slice(0, 300) }, { result: "failed", error: text.slice(0, 300) });
    }
    const landed = await waitForTx(hash, CONFIRM_TIMEOUT_MS);
    if (landed.status === "not_found") return finish(unknownResult(ctx, hash), { result: "unknown" });
    if (landed.status === "failed") {
      const r = parseRefusal(landed.error);
      if (r) return finish({ ...refused(await realmRefusal(ctx, t.key, r.code)), tx_hash: hash }, { result: "refused", errorCode: r.code, height: landed.height });
      return finish({ status: "failed", tx_hash: hash, error: landed.error.slice(0, 300) }, { result: "failed", error: landed.error.slice(0, 300), height: landed.height });
    }

    const after = await allowanceView(ctx, t).catch(() => null);
    return finish(
      {
        status: "confirmed",
        tx_hash: hash,
        height: landed.height,
        amount: fromBase(amountBase, t.decimals),
        amount_base: amountBase.toString(),
        token: t.symbol,
        to: input.to,
        remaining: after?.remaining,
        window_ends_at: after?.window_ends_at,
        links: { tx: txUrl(hash), agent_page: agentPageUrl(agent.agentAddress) },
      },
      { result: "confirmed", height: landed.height, gasUsed: landed.gasUsed },
    );
  } finally {
    await release();
  }
}

async function realmRefusal(ctx: ToolContext, tokenKey: string, code: Refusal["code"]): Promise<Refusal> {
  if (code === "ErrOverLimit") {
    const a = await getAllowance(ctx.agent.agentAddress, tokenKey).catch(() => null);
    const end = a ? isoFromUnix(a.windowEnd) : undefined;
    return refusal(code, end ? { retryAfter: new Date(end) } : {});
  }
  return refusal(code);
}

function unknownResult(ctx: ToolContext, hash: string): TransferResult {
  return {
    status: "unknown",
    tx_hash: hash,
    hint: "The payment was sent but not seen in a block yet. Call get_transaction_status with this tx_hash. Do not send it again.",
    links: { tx: txUrl(hash), agent_page: agentPageUrl(ctx.agent.agentAddress) },
  };
}

function replay(row: ActivityDoc): TransferResult {
  if (row.response) return { ...row.response, replayed: true };
  return {
    status: row.txHash ? "unknown" : "pending",
    tx_hash: row.txHash,
    replayed: true,
    hint: "This payment is already being processed. Call get_transaction_status; do not send it again.",
  };
}
