"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useRef } from "react";
import { LOGO_BARS, LOGO_LETTERS } from "./LeashLogo";

gsap.registerPlugin(useGSAP, ScrollTrigger);

/** Where shopper stands, in logo units: the four bars, then the top of each letter. */
const START = { x: 146, y: 255.5 };
const PERCHES = [
  { x: 196, y: 254 },
  { x: 284, y: 278.5 },
  { x: 349, y: 278.5 },
  { x: 417, y: 278.5 },
  { x: 461, y: 251.5 },
];
const END = PERCHES[PERCHES.length - 1];

const REEL = { x: 96, y: 242 };
const COLLAR = { x: -17, y: -19 };
const HOP = 22;
const DIP = 4;

/** The line from the reel to shopper's collar. It sags until shopper reaches the last letter. */
function ropePath(x: number, y: number, twang = 0) {
  const end = { x: x + COLLAR.x, y: y + COLLAR.y };
  const slack = gsap.utils.clamp(0, 1, (END.x - x) / (END.x - START.x));
  const sag = Math.min(44, (end.x - REEL.x) * 0.4) * slack + twang;
  return `M${REEL.x} ${REEL.y}Q${(REEL.x + end.x) / 2} ${(REEL.y + end.y) / 2 + sag} ${end.x} ${end.y}`;
}

/**
 * Reaching the footer sends shopper across the wordmark to the end of its leash.
 * The markup is the finished scene, so it reads without scripts or motion.
 */
export function FooterLeash({ className }: { className?: string }) {
  const root = useRef<SVGSVGElement>(null);

  useGSAP(
    (_context, contextSafe) => {
      const svg = root.current!;
      const one = (part: string) => svg.querySelector<SVGGraphicsElement>(`[data-part="${part}"]`)!;
      const all = (part: string) => gsap.utils.toArray<SVGGraphicsElement>(`[data-part="${part}"]`, svg);

      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const shopper = one("shopper");
        const lean = one("lean");
        const body = one("body");
        const reel = one("reel");
        const line = one("line");
        const eyes = all("eye");
        const letters = all("letter");
        const glyphs = all("glyph");
        const ropes = [one("outline"), line];

        // `tug` and `twang` belong to the snap, so it never fights the walk over `x` and `y`.
        const pose = { ...START, tug: 0, twang: 0 };

        const draw = () => {
          const x = pose.x + pose.tug;
          shopper.setAttribute("transform", `translate(${x} ${pose.y})`);
          reel.setAttribute("transform", `translate(${REEL.x} ${REEL.y}) rotate(${(x - START.x) * 2.4})`);
          const d = ropePath(x, pose.y, pose.twang);
          ropes.forEach((r) => r.setAttribute("d", d));
        };

        gsap.set(body, { transformOrigin: "50% 100%" });
        gsap.set(lean, { transformOrigin: "50% 100%" });
        gsap.set(eyes, { transformOrigin: "50% 50%" });
        gsap.set(glyphs, { fillOpacity: 0, strokeOpacity: 1 });

        const snap = gsap
          .timeline({ paused: true, onUpdate: draw })
          .set(line, { stroke: "var(--color-red)" }, 0)
          .to(eyes, { scaleY: 0.25, duration: 0.15 }, 0)
          .fromTo(pose, { tug: 0 }, { tug: 8, duration: 0.3, ease: "power2.out" }, 0)
          .fromTo(lean, { rotation: 0 }, { rotation: 12, duration: 0.3, ease: "power2.out" }, 0)
          .fromTo(pose, { twang: 0 }, { twang: 9, duration: 0.15, ease: "sine.out" }, 0.15)
          .to(pose, { twang: 0, duration: 1.5, ease: "elastic.out(1, 0.2)" }, 0.3)
          .to(pose, { tug: 0, duration: 1.4, ease: "elastic.out(1, 0.6)" }, 0.55)
          .to(lean, { rotation: 0, duration: 1.4, ease: "elastic.out(1, 0.6)" }, 0.55)
          // The last letter holds shopper up, so it stays put.
          .to(
            glyphs.slice(0, -1),
            {
              keyframes: [
                { y: -9, duration: 0.3, ease: "sine.out" },
                { y: 0, duration: 0.7, ease: "back.out(1.6)" },
              ],
              stagger: { each: 0.12, from: "end" },
            },
            0.3,
          )
          .to(line, { stroke: "var(--color-paper)", duration: 0.4 }, 1.1)
          .to(eyes, { scaleY: 1, duration: 0.25 }, 1.2);

        const walk = gsap.timeline({
          paused: true,
          defaults: { ease: "sine.inOut" },
          onUpdate: draw,
          onComplete: () => snap.restart(),
        });
        let from = START;
        PERCHES.forEach((to, i) => {
          const at = i * 1.5;
          const peak = Math.min(from.y, to.y) - HOP;
          walk
            .to(pose, { x: to.x, duration: 1, ease: "sine.inOut" }, at)
            .to(pose, { y: peak, duration: 0.5, ease: "sine.out" }, at)
            .to(pose, { y: to.y, duration: 0.5, ease: "sine.in" }, at + 0.5)
            .to(body, { scaleY: 1.07, scaleX: 0.95, duration: 0.4 }, at)
            .to(body, { scaleY: 0.88, scaleX: 1.07, duration: 0.3 }, at + 0.85)
            .to(body, { scaleY: 1, scaleX: 1, duration: 0.35 }, at + 1.15)
            .to(letters[i], { y: DIP, duration: 0.2, ease: "sine.out" }, at + 1)
            .to(pose, { y: to.y + DIP, duration: 0.2, ease: "sine.out" }, at + 1)
            .to(letters[i], { y: 0, duration: 0.3, ease: "sine.inOut" }, at + 1.2)
            .to(pose, { y: to.y, duration: 0.3, ease: "sine.inOut" }, at + 1.2)
            .to(glyphs[i], { fillOpacity: 1, strokeOpacity: 0, duration: 0.4 }, at + 0.9);
          from = to;
        });

        const look = contextSafe!((x: number) => {
          gsap.to(eyes, { x, duration: 0.35, ease: "sine.inOut" });
        });

        ScrollTrigger.create({
          trigger: svg,
          start: "top 85%",
          onEnter: () => {
            look(0);
            walk.timeScale(1).play();
          },
          onLeaveBack: () => {
            look(-3);
            walk.timeScale(2).reverse();
          },
        });
        draw();

        const hop = contextSafe!((e: PointerEvent) => {
          const glyph = (e.target as Element).closest('[data-part="glyph"]');
          if (!glyph || glyph === glyphs[glyphs.length - 1]) return;
          if (snap.isActive() || gsap.isTweening(glyph)) return;
          gsap
            .timeline()
            .to(glyph, { y: -9, duration: 0.25, ease: "sine.out" })
            .to(glyph, { y: 0, duration: 0.7, ease: "back.out(1.6)" });
        });
        svg.addEventListener("pointerover", hop);
        return () => svg.removeEventListener("pointerover", hop);
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  const rope = ropePath(END.x, END.y);

  return (
    <svg ref={root} viewBox="78 188 435 158" className={className} fill="currentColor" aria-hidden="true">
      <path d={LOGO_BARS} />
      {LOGO_LETTERS.map((d) => (
        <g key={d} data-part="letter">
          <path data-part="glyph" d={d} stroke="currentColor" strokeOpacity="0" strokeWidth="1.5" />
        </g>
      ))}

      <g fill="none" strokeLinecap="round">
        <path data-part="outline" d={rope} stroke="var(--color-ink)" strokeWidth="6.5" />
        <path data-part="line" d={rope} stroke="var(--color-paper)" strokeWidth="3" />
      </g>

      <g data-part="reel" transform={`translate(${REEL.x} ${REEL.y})`} stroke="var(--color-ink)" strokeWidth="2">
        <circle r="13" fill="var(--color-paper)" />
        <path d="M0-13V13M-11.3-6.5l22.6 13M-11.3 6.5l22.6-13" />
        <circle r="4" fill="var(--color-ink)" />
      </g>

      <g data-part="shopper" transform={`translate(${END.x} ${END.y})`}>
        <g data-part="lean">
          <g data-part="body" fill="var(--color-white)">
            <rect x="-7" y="-9" width="5" height="9" rx="1" />
            <rect x="2" y="-9" width="5" height="9" rx="1" />
            <rect x="-17" y="-33" width="34" height="27" rx="4" stroke="var(--color-ink)" strokeWidth="1.5" />
            <rect data-part="eye" x="-7" y="-25" width="4.5" height="9" fill="var(--color-ink)" />
            <rect data-part="eye" x="4" y="-25" width="4.5" height="9" fill="var(--color-ink)" />
          </g>
        </g>
      </g>
    </svg>
  );
}
