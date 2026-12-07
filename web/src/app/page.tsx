import { links, realmWebPath } from "@/lib/links";
import { Connect } from "./_landing/Connect";
import { ControlDemo } from "./_landing/ControlDemo";
import { Crt } from "./_landing/Crt";
import { Footer } from "./_landing/Footer";
import { Hero } from "./_landing/Hero";
import { HowItWorks } from "./_landing/HowItWorks";
import { Nav } from "./_landing/Nav";
import { Pricing } from "./_landing/Pricing";
import { ReadIt } from "./_landing/ReadIt";
import { Roadmap } from "./_landing/Roadmap";
import { SmoothScroll } from "./_landing/SmoothScroll";
import { Why } from "./_landing/Why";

export default function Home() {
  // Until NEXT_PUBLIC_GNOWEB_URL is set, the vault links point at the realm source.
  const vault = links.gnowebRealm
    ? { href: links.gnowebRealm, label: "Read the vault on gnoweb" }
    : { href: links.realmSource, label: "Read the vault realm" };

  return (
    <>
      <Nav github={links.github} />
      <main className="flex-1">
        <Hero vault={vault} realmPath={realmWebPath} />
        <Why />
        <HowItWorks />
        <ControlDemo realm={realmWebPath} />
        <ReadIt
          realmPath={realmWebPath}
          live={{ href: vault.href, label: links.gnowebRealm ? "Open the live realm" : "Read the realm source" }}
        />
        <Connect />
        <Roadmap />
        <Pricing />
      </main>
      <Footer
        chainId={links.chainId}
        links={[
          { label: "GitHub", href: links.github },
          { label: links.gnowebRealm ? "gnoweb" : "Realm source", href: vault.href },
          { label: "Docs", href: links.docs },
        ]}
      />
      <SmoothScroll />
      <Crt />
    </>
  );
}
