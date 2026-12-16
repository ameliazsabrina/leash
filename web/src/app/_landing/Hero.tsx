"use client";

import { useRef } from "react";
import { HeroTitle, type HeroTitleHandle } from "./HeroTitle";
import { LeashStage } from "./LeashStage";

export function Hero() {
  const title = useRef<HeroTitleHandle>(null);

  return (
    <section id="top" className="on-dark overflow-x-clip">
      <div className="mx-auto flex w-full max-w-[76rem] flex-col gap-9 px-5 pb-16 pt-6 sm:px-8 md:gap-8 md:pb-24">
        <LeashStage onTaut={() => title.current?.strain()} />

        <div className="mx-auto flex max-w-3xl flex-col items-center text-center">
          <HeroTitle ref={title} />
          <p className="mt-5 max-w-xl text-pretty text-sm font-medium leading-relaxed md:text-base">
            Paste one MCP URL into Claude, Cursor or Codex. Your agent pays from
            your vault and never holds your keys.
          </p>
          <a
            href="#connect"
            className="btn mt-7 h-14 bg-yellow px-7 text-base text-ink max-sm:w-full"
          >
            Connect Your Agent
          </a>
        </div>
      </div>
    </section>
  );
}
