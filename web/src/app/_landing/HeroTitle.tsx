"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { SplitText } from "gsap/SplitText";
import { useImperativeHandle, useRef, type Ref } from "react";

gsap.registerPlugin(useGSAP, SplitText);

export type HeroTitleHandle = { strain: () => void };

/** Only the highlight moves: its letters hop in once, hop under the pointer, and strain when the leash goes taut. */
export function HeroTitle({ ref }: { ref?: Ref<HeroTitleHandle> }) {
  const title = useRef<HTMLHeadingElement>(null);
  const strain = useRef<() => void>(() => {});

  useImperativeHandle(ref, () => ({ strain: () => strain.current() }), []);

  useGSAP(
    (_context, contextSafe) => {
      const h1 = title.current!;
      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const mark = h1.querySelector<HTMLElement>("[data-mark]")!;
        // The h1 carries the aria-label, so the split letters need none.
        const split = SplitText.create(mark, { type: "words,chars", charsClass: "char", aria: "none" });

        // Letters start visible, so the headline is readable before any script runs.
        const intro = gsap.timeline();
        intro
          .to(split.chars, {
            keyframes: [
              { yPercent: -38, rotation: (i: number) => (i % 2 ? 9 : -9), duration: 0.16, ease: "power2.out" },
              { yPercent: 0, rotation: 0, duration: 0.5, ease: "bounce.out" },
            ],
            stagger: 0.028,
          })
          .fromTo(
            mark,
            { rotation: -3, scale: 1.06 },
            { rotation: 0, scale: 1, duration: 0.8, ease: "elastic.out(1, 0.35)", immediateRender: false },
            "-=0.5",
          );

        strain.current = contextSafe!(() => {
          intro.progress(1);
          gsap
            .timeline({ defaults: { overwrite: "auto" } })
            .to(mark, { scaleX: 1.07, skewX: -7, duration: 0.12, ease: "power3.out" })
            .to(split.chars, { x: (i: number) => i * 0.8, duration: 0.12, ease: "power3.out" }, 0)
            .to(mark, { scaleX: 1, skewX: 0, duration: 0.9, ease: "elastic.out(1, 0.3)" }, 0.3)
            .to(split.chars, { x: 0, duration: 0.7, ease: "elastic.out(1, 0.4)", stagger: { each: 0.015, from: "end" } }, 0.3);
        });

        const hop = contextSafe!((e: PointerEvent) => {
          const char = (e.target as Element).closest(".char");
          if (!char || intro.isActive() || gsap.isTweening(char)) return;
          gsap
            .timeline()
            .to(char, { yPercent: -30, rotation: gsap.utils.random(-14, 14), duration: 0.14, ease: "power2.out" })
            .to(char, { yPercent: 0, rotation: 0, duration: 0.5, ease: "bounce.out" });
        });
        mark.addEventListener("pointerover", hop);

        return () => {
          mark.removeEventListener("pointerover", hop);
          strain.current = () => {};
          split.revert();
        };
      });

      return () => mm.revert();
    },
    { scope: title },
  );

  return (
    <h1
      ref={title}
      aria-label="Give your agent a budget it can't exceed."
      className="text-balance text-[clamp(1.75rem,9vw,2.25rem)] font-bold leading-[1.18] sm:text-[clamp(2.25rem,5vw,3.5rem)] sm:leading-[1.18] tracking-[-0.04em]"
    >
      Give your agent a budget{" "}
      <span data-mark className="inline-block origin-left bg-yellow px-[0.18em] text-ink">
        it can&apos;t exceed.
      </span>
    </h1>
  );
}
