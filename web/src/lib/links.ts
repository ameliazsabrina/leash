// Public links for the landing page. The realm path comes from env, so the namespace rename only touches .env.
const GITHUB = "https://github.com/ameliazsabrina/leash";

const realmPath = process.env.NEXT_PUBLIC_LEASH_REALM_PATH || "gno.land/r/nym-leash001/leash/v2";
const gnowebBase = (process.env.NEXT_PUBLIC_GNOWEB_URL ?? "").trim().replace(/\/+$/, "");

/** Realm path as gnoweb shows it, e.g. `/r/nym-leash001/leash/v2`. */
export const realmWebPath = realmPath.replace(/^gno\.land/, "");

export const links = {
  github: GITHUB,
  docs: `${GITHUB}/tree/main/docs`,
  realmSource: `${GITHUB}/tree/main/contracts/r/leash/v2`,
  /** Null until NEXT_PUBLIC_GNOWEB_URL is set; callers fall back to the source on GitHub. */
  gnowebRealm: gnowebBase ? `${gnowebBase}${realmWebPath}` : null,
  chainId: process.env.NEXT_PUBLIC_GNO_CHAIN_ID || "onyx-1",
};
