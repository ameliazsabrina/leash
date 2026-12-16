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
  return (
    // Geist Mono sets every glyph at one width; pull the landing text together.
    <div className="contents tracking-[-0.03em]">
      <Nav signIn={links.signIn} />
      <main className="flex-1">
        <Hero realmPath={realmWebPath} />
        <Why />
        <HowItWorks />
        <ControlDemo realm={realmWebPath} />
        <ReadIt realmPath={realmWebPath} />
        <Connect />
        <Roadmap />
        <Pricing />
      </main>
      <Footer
        chainId={links.chainId}
        links={[{ label: "Sign in", href: links.signIn }]}
      />
      <SmoothScroll />
      <Crt />
    </div>
  );
}
