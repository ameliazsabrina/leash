// Public links for the landing page. The realm path comes from env, so the namespace rename only touches .env.
const realmPath = process.env.NEXT_PUBLIC_LEASH_REALM_PATH || "gno.land/r/nym-leash001/leash/v2";
const gnowebBase = (process.env.NEXT_PUBLIC_GNOWEB_URL || "https://onyx.testnets.gno.land").trim().replace(/\/+$/, "");

/** Realm path as gnoweb shows it, e.g. `/r/nym-leash001/leash/v2`. */
export const realmWebPath = realmPath.replace(/^gno\.land/, "");

export const links = {
  gnowebRealm: `${gnowebBase}${realmWebPath}`,
  /** Owner sign-in with Adena (M5). */
  signIn: "/sign-in",
  chainId: process.env.NEXT_PUBLIC_GNO_CHAIN_ID || "onyx-1",
};
