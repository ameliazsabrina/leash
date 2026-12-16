import gsap from "gsap";

const OPEN = 80;
/** Seconds the signed slip takes to fall from the server to the merchant. */
const FALL = 0.8;

/** Builds the paused payment-drop timeline. Slips animate back to where the markup rests them. */
export function createDropTimeline(root: HTMLElement) {
  const all = (selector: string) => gsap.utils.toArray<HTMLElement>(selector, root);
  const one = (selector: string) => root.querySelector<HTMLElement>(selector)!;

  const agent = one("[data-agent]");
  const eyes = all("[data-eye]");
  const steps = all("[data-step]");
  const rules = all("[data-rule]");
  const shut = all("[data-shut]");
  const spent = one("[data-spent]");
  const receipt = one("[data-receipt]");
  const refusal = one("[data-refusal]");
  const floors = all("[data-floor]");
  const gates = floors.filter((f) => f.dataset.gate);
  const server = floors[0];
  const limit = floors[floors.length - 1];
  const dryPaid = one("[data-slip='dry-paid']");
  const dryRefused = one("[data-slip='dry-refused']");
  const signed = one("[data-slip='signed']");

  const bottom = (el: HTMLElement) => el.getBoundingClientRect().bottom;
  const toAgent = bottom(agent) - bottom(limit);
  const stops = floors.map((f) => bottom(f) - bottom(limit));
  const signedFromServer = bottom(server) - bottom(signed.parentElement!);

  const flaps = (floor: HTMLElement) => [...floor.querySelectorAll<HTMLElement>("[data-flap]")];
  const swing = (i: number) => (i % 2 ? -OPEN : OPEN);

  gsap.set(steps, { autoAlpha: 0 });
  gsap.set(rules, { autoAlpha: 0, x: -8 });
  gsap.set(gates.flatMap(flaps), { rotation: swing });
  gsap.set(shut, { autoAlpha: 0 });
  gsap.set(spent, { textContent: 4 });
  gsap.set([receipt, refusal], { autoAlpha: 0, scale: 0.8 });
  gsap.set([dryPaid, dryRefused], { autoAlpha: 0, y: toAgent });
  gsap.set(signed, { autoAlpha: 0, y: signedFromServer });

  const tl = gsap.timeline({ paused: true, defaults: { ease: "power2.out" } });

  const reach = (step: number) => tl.to(steps[step], { autoAlpha: 1, duration: 0.25 });

  const open = (floor: HTMLElement, at: string | number) =>
    tl
      .to(flaps(floor), { rotation: swing, duration: 0.14 }, at)
      .to(flaps(floor), { rotation: 0, duration: 0.3, ease: "back.out(1.6)" }, ">0.12");

  const ask = (slip: HTMLElement) =>
    tl
      .set(slip, { autoAlpha: 1 })
      .to(eyes, { y: 4, duration: 0.15 }, "<")
      .to(agent, { scaleY: 0.94, duration: 0.12, yoyo: true, repeat: 1 }, "<")
      .to(slip, { y: stops[0], duration: 0.4, ease: "bounce.out" }, "<0.1")
      .to(eyes, { y: 0, duration: 0.2 }, ">");

  // Rests on each floor for a beat, so every check reads as its own decision.
  const dryRun = (slip: HTMLElement) => {
    for (let i = 0; i < floors.length - 1; i++) {
      const label = `${slip.dataset.slip}-${i}`;
      tl.addLabel(label, i ? "+=0.1" : "+=0.35");
      open(floors[i], label);
      tl.to(slip, { y: stops[i + 1], duration: 0.26, ease: "power2.in" }, `${label}+=0.06`);
    }
  };

  reach(0);
  rules.forEach((rule, i) => {
    tl.to(rule, { autoAlpha: 1, x: 0, duration: 0.25 }, i ? "<0.16" : "<0.1");
    tl.to(flaps(gates[i]), { rotation: 0, duration: 0.35, ease: "back.out(1.6)" }, "<");
  });

  reach(1);
  ask(dryPaid);
  dryRun(dryPaid);
  tl.to(dryPaid, { autoAlpha: 0, duration: 0.2 }, "+=0.15");
  tl.set(signed, { autoAlpha: 1 });
  tl.fromTo(
    signed,
    { scale: 1.12 },
    { scale: 1, duration: 0.3, ease: "back.out(2)", immediateRender: false },
    "<",
  );

  reach(2);
  tl.addLabel("pay");
  floors.forEach((floor, i) => {
    // power1.in covers t² of the drop, so the square root gives when the slip clears this floor.
    const cleared = FALL * Math.sqrt((stops[i] - stops[0] + signed.offsetHeight) / -signedFromServer);
    tl.to(flaps(floor), { rotation: swing, duration: 0.14 }, `pay+=${i * 0.05}`);
    tl.to(flaps(floor), { rotation: 0, duration: 0.3, ease: "back.out(1.6)" }, `pay+=${0.1 + Math.min(cleared, FALL)}`);
  });
  tl.to(signed, { y: 0, duration: FALL, ease: "power1.in" }, "pay+=0.1")
    .to(receipt, { autoAlpha: 1, scale: 1, duration: 0.3, ease: "back.out(2)" })
    .to(spent, { textContent: 7, duration: 0.4, ease: "none", snap: { textContent: 1 } }, "<");

  tl.addLabel("second", "+=0.5");
  ask(dryRefused);
  dryRun(dryRefused);
  tl.to(shut, { autoAlpha: 1, duration: 0.1 }, "<0.26")
    .to(dryRefused, { y: -7, duration: 0.1, yoyo: true, repeat: 1 }, "<")
    .to(refusal, { autoAlpha: 1, scale: 1, duration: 0.3, ease: "back.out(2)" }, "<")
    .to(eyes, { scaleY: 0.2, duration: 0.09, yoyo: true, repeat: 3 }, "<");

  return tl;
}
