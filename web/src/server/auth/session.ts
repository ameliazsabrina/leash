import "server-only";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE, SESSION_TTL_SEC, decodeSession, encodeSession } from "@/server/auth/session-token";

export async function currentOwner(): Promise<string | null> {
  const value = (await cookies()).get(SESSION_COOKIE)?.value;
  await io();
  return decodeSession(value)?.address ?? null;
}

export async function requireOwner(next = "/dashboard"): Promise<string> {
  const owner = await currentOwner();
  if (!owner) redirect(`/sign-in?next=${encodeURIComponent(next)}`);
  return owner;
}

export async function setSession(address: string): Promise<void> {
  (await cookies()).set(SESSION_COOKIE, encodeSession(address), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_TTL_SEC,
  });
}

export async function clearSession(): Promise<void> {
  (await cookies()).delete(SESSION_COOKIE);
}

export function safeNext(next: string | null | undefined, fallback = "/dashboard"): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return fallback;
  return next;
}
