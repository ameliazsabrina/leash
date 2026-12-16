import { PaymentDrop } from "./PaymentDrop";
import { SectionHead } from "./Window";

export function HowItWorks() {
  return (
    <section id="how" aria-labelledby="how-title" className="on-dark scroll-mt-14">
      <div className="mx-auto w-full max-w-[76rem] px-5 py-16 sm:px-8 md:py-24">
        <SectionHead dark id="how-title" title="Every payment runs" mark="inside the limit you set." />
        <PaymentDrop />
      </div>
    </section>
  );
}
