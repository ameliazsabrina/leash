import { Comparison } from "./Comparison";
import { SectionHead } from "./Window";

export function Why() {
  return (
    <section id="why" aria-labelledby="why-title" className="scroll-mt-14">
      <div className="mx-auto w-full max-w-[76rem] px-5 py-16 sm:px-8 lg:py-[clamp(3rem,8vh,6rem)]">
        <SectionHead
          compact
          id="why-title"
          title="A limit our server"
          mark="can't lift."
          lead="Leash puts the limit in the realm, not on our server. Our server signs for your agents, and the realm still checks every payment it sends."
        />
        <Comparison />
      </div>
    </section>
  );
}
