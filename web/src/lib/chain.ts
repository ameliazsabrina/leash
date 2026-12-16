import { sha256 } from "@cosmjs/crypto";
import { toBech32, toUtf8 } from "@cosmjs/encoding";

export const chainId = process.env.NEXT_PUBLIC_GNO_CHAIN_ID || "onyx-1";
/** What a sign-in signature is for. Adena signs it with the page's origin, and the server requires this exact value. */
export const SIGN_IN_PURPOSE = "auth/SignIn";
export const realmPath = process.env.NEXT_PUBLIC_LEASH_REALM_PATH || "gno.land/r/nym-leash001/leash/v2";
export const gnowebBase = (process.env.NEXT_PUBLIC_GNOWEB_URL || "https://onyx.testnets.gno.land").trim().replace(/\/+$/, "");

export function packageAddress(pkgPath: string): string {
  return toBech32("g", sha256(toUtf8(`pkgPath:${pkgPath}`)).slice(0, 20));
}

export const realmAddress = packageAddress(realmPath);

export function gnowebAgentUrl(agent: string): string {
  return `${gnowebBase}${realmPath.replace(/^gno\.land/, "")}:agent/${agent}`;
}

export function gnowebAccountUrl(address: string): string {
  return `${gnowebBase}/u/${address}`;
}
