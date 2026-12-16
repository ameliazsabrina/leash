"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useRef } from "react";

gsap.registerPlugin(useGSAP, ScrollTrigger);

const ROWS = [
  {
    q: "Who enforces the limit",
    key: "The service holding the key",
    leash: "The vault realm on Gno.land",
  },
  {
    q: "If the server is broken into",
    key: "Everything the key can reach is exposed",
    leash: "Only the allowance left and gas GNOT are exposed",
  },
  {
    q: "Revoking an agent",
    key: "Through that service",
    leash: "From Adena, without our server",
  },
  {
    q: "Getting your funds back",
    key: "Move them out of the agent's wallet",
    leash: "Withdraw with Adena, without us",
  },
  {
    q: "Who can check the limit",
    key: "Whoever runs the service",
    leash: "Anyone, on a public gnoweb page",
  },
];

/** Reel centre from the slab's top, and where the leash stops above its bottom edge, in px. */
const REEL_Y = 34;
const END_GAP = 30;

/** On a phone each question sits above its two answers. The ARIA roles keep it a table once display changes. */
export function Comparison() {
  const root = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const slab = root.current!.querySelector<HTMLElement>("[data-slab]")!;
      const rope = slab.querySelector("[data-rope]")!;
      // Elements, not selectors: `draw` also runs outside this scope, and Connect has a [data-clip] too.
      const clip = slab.querySelector("[data-clip]")!;
      const reel = slab.querySelector("[data-reel]")!;
      const leash = { out: 0 };

      const draw = () => {
        const length = (slab.clientHeight - REEL_Y - END_GAP) * leash.out;
        // Slack while it pays out, none once it is all out.
        const sway = 14 * Math.sin(Math.PI * leash.out);
        rope.setAttribute(
          "d",
          `M0 0C${sway} ${length / 3} ${-sway} ${(length * 2) / 3} 0 ${length}`,
        );
        gsap.set(clip, { y: length });
        gsap.set(reel, { rotation: leash.out * 300 });
      };

      const mm = gsap.matchMedia();
      mm.add(
        {
          wide: "(min-width: 768px)",
          phone: "(max-width: 767px)",
          still: "(prefers-reduced-motion: reduce)",
        },
        (context) => {
          const { wide, still } = context.conditions!;
          if (still) {
            leash.out = 1;
            draw();
            const resize = new ResizeObserver(draw);
            resize.observe(slab);
            return () => resize.disconnect();
          }
          if (wide) {
            gsap.fromTo(
              leash,
              { out: 0 },
              {
                out: 1,
                ease: "none",
                onUpdate: draw,
                scrollTrigger: {
                  trigger: slab,
                  start: "top 80%",
                  end: "bottom 80%",
                  scrub: 0.6,
                  onRefresh: draw,
                },
              },
            );
            return;
          }
          gsap.utils.toArray<HTMLElement>("[data-answer]").forEach((answer) => {
            gsap.from(answer, {
              x: -14,
              duration: 0.5,
              ease: "back.out(2)",
              scrollTrigger: { trigger: answer, start: "top 85%", once: true },
            });
          });
        },
      );
      return () => mm.revert();
    },
    { scope: root },
  );

  return (
    <div ref={root} className="relative mt-10">
      <div
        data-slab
        aria-hidden="true"
        className="card absolute inset-y-0 right-0 hidden w-[42%] bg-yellow md:block"
      >
        <svg
          className="absolute right-10.5 top-8.5 size-px overflow-visible"
          fill="none"
        >
          <path
            data-rope
            stroke="var(--color-ink)"
            strokeWidth="4"
            strokeLinecap="round"
          />
          <circle
            data-clip
            r="6"
            fill="var(--color-paper)"
            stroke="var(--color-ink)"
            strokeWidth="4"
          />
        </svg>
        <Reel />
      </div>
      <table
        role="table"
        className="relative block w-full text-left md:table md:table-fixed"
      >
        <thead role="rowgroup" className="block md:table-header-group">
          <tr role="row" className="grid grid-cols-2 gap-x-3 md:table-row">
            <th
              role="columnheader"
              scope="col"
              className="sr-only md:not-sr-only md:w-[25%]"
            >
              <span className="sr-only">Question</span>
            </th>
            <th
              role="columnheader"
              scope="col"
              className="pb-3 align-middle text-sm font-semibold text-ink/70 md:w-[33%] md:py-4 md:text-base"
            >
              A Funded Agent Key
            </th>
            <th
              role="columnheader"
              scope="col"
              className="pb-3 align-middle md:px-6 md:py-4"
            >
              <span className="font-heading text-sm font-bold md:text-xl">
                With Leash
              </span>
            </th>
          </tr>
        </thead>
        <tbody role="rowgroup" className="block md:table-row-group">
          {ROWS.map((r) => (
            <tr
              key={r.q}
              role="row"
              className="grid grid-cols-2 gap-x-3 border-t border-ink/25 py-4 md:table-row md:py-0"
            >
              <th
                role="rowheader"
                scope="row"
                className="col-span-2 pb-2 align-middle text-sm font-semibold md:py-4 md:pr-6"
              >
                {r.q}
              </th>
              <td
                role="cell"
                className="py-2 align-middle text-sm text-ink/70 md:py-4 md:pr-8 md:text-base"
              >
                {r.key}
              </td>
              <td
                role="cell"
                data-answer
                className="rounded-md border-[1.5px] border-ink bg-yellow px-3 py-2 align-middle text-sm font-bold leading-snug md:rounded-none md:border-0 md:bg-transparent md:pl-6 md:pr-16 md:py-4 md:text-base"
              >
                {r.leash}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** The reel from the hero's vault. */
function Reel() {
  return (
    <svg
      data-reel
      viewBox="0 0 72 72"
      className="absolute right-6 top-4 size-9"
      fill="none"
      stroke="var(--color-ink)"
      strokeWidth="5"
      aria-hidden="true"
    >
      <circle cx="36" cy="36" r="31" fill="var(--color-paper)" />
      <path d="M36 5v62M9 20.5l54 31M9 51.5l54-31" />
      <circle cx="36" cy="36" r="10" fill="var(--color-ink)" />
    </svg>
  );
}
