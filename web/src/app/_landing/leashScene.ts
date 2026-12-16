import gsap from "gsap";
import { check, MERCHANT, type Settings } from "./spendCheck";

/** Sample daily allowances, and what one click pays. A third payment always goes over. */
export const TOKENS = {
  GNOT: { limit: 10, pay: 4 },
  lshUSD: { limit: 20, pay: 8 },
};
export type Token = keyof typeof TOKENS;

/** In GNOT. 3 and 4 fit under 10; the last 4 would make 11. */
const INTRO = [3, 4, 4];

const allowance = (perPeriod: number): Settings => ({
  perPeriod,
  capOn: false,
  perTxCap: perPeriod,
  allowlistOn: false,
  revoked: false,
});

export type Bubble = { amount: number; code?: string };

type Callbacks = {
  onSpent: (spent: number) => void;
  onBubble: (bubble: Bubble | null) => void;
  onTaut: () => void;
};

const SEGMENTS = 24;
const STEP = 1 / 120;
const GRAVITY = 2200;

/**
 * Drives the hero scene. `pose.front` is how far the agent has pulled, in tokens,
 * so one number places the agent, the reel, the rope and the spend track.
 */
export function createLeashScene(root: HTMLElement, { onSpent, onBubble, onTaut }: Callbacks) {
  const part = <T extends Element = HTMLElement>(name: string) =>
    root.querySelector<T>(`[data-part="${name}"]`)!;

  const agent = part("agent");
  const body = part("body");
  const bubble = part("bubble");
  const reel = part("reel");
  const limit = part("limit");
  const paid = part("paid");
  const refused = part("refused");
  const rope = part<SVGPathElement>("rope");
  const eyes = root.querySelectorAll('[data-part="eye"]');
  const feet = root.querySelectorAll('[data-part="foot"]');

  const pose = { front: 0, twang: 0 };
  const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  let token: Token = "GNOT";
  let cap = TOKENS[token].limit;
  let spent = 0;
  const spentBy: Record<Token, number> = { GNOT: 0, lshUSD: 0 };
  let refusing = false;
  let tl: gsap.core.Timeline | null = null;

  let unit = 1;
  let slackPx = 0;
  let anchor = { x: 0, y: 0 };
  let collar = { x: 0, y: 0 };
  let ground = 0;

  function measure() {
    const start = agent.offsetLeft + agent.offsetWidth;
    unit = (limit.offsetLeft - start) / cap;
    slackPx = (root.clientWidth - limit.offsetLeft) * 0.4;
    ground = root.clientHeight;
    anchor = {
      x: reel.offsetLeft + reel.offsetWidth / 2,
      y: reel.offsetTop + reel.offsetHeight / 2,
    };
    collar = { x: agent.offsetLeft, y: agent.offsetTop + agent.offsetHeight * 0.5 };
  }

  const xs = new Float64Array(SEGMENTS + 1);
  const ys = new Float64Array(SEGMENTS + 1);
  const prevX = new Float64Array(SEGMENTS + 1);
  const prevY = new Float64Array(SEGMENTS + 1);

  function ropeEnd() {
    return {
      x: collar.x + pose.front * unit,
      y: collar.y + Number(gsap.getProperty(body, "y")),
    };
  }

  function layRope() {
    const end = ropeEnd();
    for (let i = 0; i <= SEGMENTS; i++) {
      const t = i / SEGMENTS;
      xs[i] = prevX[i] = anchor.x + (end.x - anchor.x) * t;
      ys[i] = prevY[i] = anchor.y + (end.y - anchor.y) * t;
    }
  }

  function stepRope() {
    const end = ropeEnd();
    const floor = ground - 3;
    for (let i = 1; i < SEGMENTS; i++) {
      const vx = (xs[i] - prevX[i]) * 0.98;
      const vy = (ys[i] - prevY[i]) * 0.98;
      prevX[i] = xs[i];
      prevY[i] = ys[i];
      xs[i] += vx;
      ys[i] += vy + GRAVITY * STEP * STEP;
    }

    // The reel gives out line with some slack, and none is left at the limit.
    const left = Math.max(0, 1 - pose.front / cap);
    const span = Math.hypot(end.x - anchor.x, end.y - anchor.y);
    const rest = (span * (1 + 0.12 * left) + 20 * left) / SEGMENTS;

    for (let pass = 0; pass < 16; pass++) {
      xs[0] = anchor.x;
      ys[0] = anchor.y;
      xs[SEGMENTS] = end.x;
      ys[SEGMENTS] = end.y;
      for (let i = 0; i < SEGMENTS; i++) {
        const dx = xs[i + 1] - xs[i];
        const dy = ys[i + 1] - ys[i];
        const d = Math.hypot(dx, dy) || 1;
        const k = ((d - rest) / d) * 0.5;
        xs[i] += dx * k;
        ys[i] += dy * k;
        xs[i + 1] -= dx * k;
        ys[i + 1] -= dy * k;
      }
      for (let i = 1; i < SEGMENTS; i++) if (ys[i] > floor) ys[i] = floor;
    }
    xs[0] = anchor.x;
    ys[0] = anchor.y;
    xs[SEGMENTS] = end.x;
    ys[SEGMENTS] = end.y;
  }

  const setAgentX = gsap.quickSetter(agent, "x", "px");
  const setReel = gsap.quickSetter(reel, "rotation", "deg");
  const setPaid = gsap.quickSetter(paid, "scaleX");
  const setRefused = gsap.quickSetter(refused, "scaleX");

  function draw() {
    setAgentX(pose.front * unit);
    setReel((pose.front / cap) * 720);
    const reach = gsap.utils.clamp(0, 1, pose.front / cap);
    setRefused(refusing ? reach : 0);
    setPaid(refusing ? Math.min(reach, spent / cap) : reach);
    rope.style.stroke =
      refusing && pose.front >= cap ? "var(--color-red)" : "var(--color-paper)";

    const y = (i: number) => ys[i] + Math.sin((i / SEGMENTS) * Math.PI) * pose.twang;
    let d = `M${xs[0].toFixed(1)} ${y(0).toFixed(1)}`;
    for (let i = 1; i < SEGMENTS; i++) {
      const mx = (xs[i] + xs[i + 1]) / 2;
      const my = (y(i) + y(i + 1)) / 2;
      d += `Q${xs[i].toFixed(1)} ${y(i).toFixed(1)} ${mx.toFixed(1)} ${my.toFixed(1)}`;
    }
    rope.setAttribute("d", `${d}L${xs[SEGMENTS].toFixed(1)} ${y(SEGMENTS).toFixed(1)}`);
  }

  function settle() {
    for (let i = 0; i < 240; i++) stepRope();
    draw();
  }

  let carry = 0;
  let awakeUntil = 0;
  const wake = () => {
    awakeUntil = gsap.ticker.time + 3;
  };

  function tick(_time: number, deltaMs: number) {
    if (still()) return;
    if (dragging || tl?.isActive()) wake();
    if (gsap.ticker.time > awakeUntil) return;
    carry = Math.min(carry + deltaMs / 1000, 0.05);
    while (carry >= STEP) {
      stepRope();
      carry -= STEP;
    }
    draw();
  }

  function begin() {
    tl?.kill();
    gsap.killTweensOf(pose);
    refusing = false;
    pose.twang = 0;
    gsap.set(body, { y: 0, rotation: 0, scaleX: 1, scaleY: 1 });
    gsap.set(eyes, { x: 0, scaleY: 1 });
    gsap.set(feet, { y: 0 });
    gsap.set(limit, { rotation: 0 });
    gsap.set(bubble, { scale: 1, rotation: 0, autoAlpha: 1 });
    onSpent(spent);
    tl = gsap.timeline();
    return tl;
  }

  function walk(t: gsap.core.Timeline, to: number, at: string) {
    const steps = Math.max(2, Math.round((Math.abs(to - pose.front) / cap) * 10));
    const stride = 0.16;
    t.to(pose, { front: to, duration: steps * stride, ease: "sine.inOut" }, at)
      .to(body, { y: -9, duration: stride / 2, ease: "sine.out", repeat: steps * 2 - 1, yoyo: true }, at)
      .to(feet[0], { y: -7, duration: stride / 2, repeat: steps * 2 - 1, yoyo: true }, at)
      .to(feet[1], { y: -7, duration: stride / 2, repeat: steps * 2 - 1, yoyo: true }, `${at}+=${stride / 2}`);
  }

  function stamp(t: gsap.core.Timeline, result: Bubble, at: string) {
    t.call(() => onBubble(result), undefined, at).fromTo(
      bubble,
      { scale: 1.7, rotation: -10 },
      { scale: 1, rotation: 0, duration: 0.3, ease: "back.out(3)", immediateRender: false },
      at,
    );
  }

  function yankBack(t: gsap.core.Timeline, result: Bubble, byHand = false) {
    t.addLabel("taut");
    stamp(t, result, "taut");
    if (!byHand) t.call(onTaut, undefined, "taut");
    t.fromTo(
      pose,
      { twang: 16 },
      { twang: 0, duration: 0.7, ease: "elastic.out(1, 0.12)", immediateRender: false },
      "taut",
    )
      .set(eyes, { scaleY: 0.2 }, "taut")
      .to(body, { rotation: 16, scaleX: 0.86, scaleY: 1.1, duration: 0.12, ease: "power3.out" }, "taut")
      .fromTo(
        limit,
        { rotation: 7 },
        { rotation: 0, duration: 0.9, ease: "elastic.out(1, 0.25)", immediateRender: false },
        "taut",
      )
      .addLabel("yank", "taut+=0.3")
      .to(pose, { front: () => spent, duration: 0.65, ease: "back.out(1.6)" }, "yank")
      .to(body, { y: -34, duration: 0.2, ease: "power2.out" }, "yank")
      .to(body, { y: 0, duration: 0.45, ease: "bounce.out" }, "yank+=0.2")
      .to(body, { rotation: 0, scaleX: 1, scaleY: 1, duration: 0.6, ease: "elastic.out(1, 0.45)" }, "yank+=0.1")
      .to(eyes, { scaleY: 1, duration: 0.12 }, "yank+=0.75")
      .call(() => {
        refusing = false;
      });
  }

  function pay(amount: number) {
    const outcome = check(allowance(cap), spent, { amount, to: MERCHANT });
    const result = { amount, code: outcome.ok ? "paid" : outcome.code };

    const t = begin();
    if (still()) {
      if (outcome.ok) spent = outcome.spent;
      pose.front = spent;
      onSpent(spent);
      onBubble(result);
      settle();
      return t;
    }

    onBubble({ amount });
    t.fromTo(bubble, { scale: 0 }, { scale: 1, duration: 0.28, ease: "back.out(2)" })
      .to(eyes, { x: 3, duration: 0.12 }, "<")
      .addLabel("go", "+=0.35");

    if (outcome.ok) {
      spent = outcome.spent;
      walk(t, spent, "go");
      t.addLabel("there");
      t.call(() => onSpent(spent), undefined, "there");
      stamp(t, result, "there");
      t.to(eyes, { x: 0, duration: 0.12 }, "there").to(
        eyes,
        { scaleY: 0.1, duration: 0.07, repeat: 1, yoyo: true },
        "there+=0.35",
      );
    } else {
      refusing = true;
      const over = cap + slackPx / unit;
      t.to(body, { rotation: -8, scaleX: 1.08, scaleY: 0.92, duration: 0.18, ease: "power2.out" }, "go")
        .to(pose, { front: `-=${12 / unit}`, duration: 0.18, ease: "power2.out" }, "go")
        .to(pose, { front: over, duration: 0.38, ease: "power2.in" }, "go+=0.18")
        .to(body, { rotation: 10, scaleX: 1.1, scaleY: 0.94, duration: 0.3 }, "go+=0.18");
      yankBack(t, result);
    }
    return t;
  }

  function intro() {
    const next = (i: number) => {
      if (i >= INTRO.length) return;
      pay(INTRO[i])
        .to({}, { duration: 0.35 })
        .eventCallback("onComplete", () => next(i + 1));
    };
    next(0);
  }

  function newDay() {
    const t = begin();
    spent = 0;
    onBubble(null);
    onSpent(0);
    if (still()) {
      pose.front = 0;
      settle();
      return;
    }
    t.addLabel("back").to(eyes, { x: -3, duration: 0.12 }, "back");
    walk(t, 0, "back");
    t.to(eyes, { x: 0, duration: 0.12 });
  }

  /** Swaps to another token's allowance, walks to what it has spent, then pays with it. */
  function payWith(next: Token) {
    const t = begin();
    spentBy[token] = spent;
    const ratio = TOKENS[next].limit / cap;
    token = next;
    cap = TOKENS[next].limit;
    spent = spentBy[next];
    pose.front *= ratio;
    measure();
    onSpent(spent);
    onBubble(null);
    if (still() || Math.abs(pose.front - spent) < 0.01) {
      pay(TOKENS[next].pay);
      return;
    }
    t.addLabel("go");
    walk(t, spent, "go");
    t.eventCallback("onComplete", () => void pay(TOKENS[next].pay));
  }

  let dragging = false;
  let grabX = 0;
  let grabFront = 0;
  let asked = 0;
  let shown = "";

  function showWhileDragging(next: Bubble | null) {
    const key = JSON.stringify(next);
    if (key === shown) return;
    shown = key;
    onBubble(next);
  }

  function onDown(e: PointerEvent) {
    if (e.button !== 0) return;
    begin();
    dragging = true;
    shown = "";
    asked = 0;
    grabX = e.clientX;
    grabFront = pose.front;
    agent.setPointerCapture(e.pointerId);
    gsap.set(eyes, { x: 3 });
  }

  function onMove(e: PointerEvent) {
    if (!dragging) return;
    const pulled = Math.max(0, grabFront + (e.clientX - grabX) / unit);
    const over = Math.max(0, pulled - cap) * unit;
    // Past the limit the leash stretches a little and then stops giving.
    const stretch = slackPx * (1 - Math.exp(-over / (slackPx * 2)));
    const wasRefusing = refusing;
    refusing = over > 4;
    pose.front = Math.min(pulled, cap) + stretch / unit;

    // Short of a refusal the amount stops at the limit: on a narrow track the tolerance above can round past it.
    asked = refusing
      ? Math.max(cap + 1, Math.round(pulled)) - spent
      : Math.min(cap, Math.round(pulled)) - spent;
    gsap.set(body, { rotation: refusing ? 10 : 4 });
    gsap.set(eyes, { scaleY: refusing ? 0.2 : 1 });
    showWhileDragging(asked < 1 ? null : { amount: asked, code: refusing ? "ErrOverLimit" : undefined });
    if (refusing && !wasRefusing && !still()) {
      onTaut();
      gsap.fromTo(pose, { twang: 12 }, { twang: 0, duration: 0.6, ease: "elastic.out(1, 0.12)", overwrite: "auto" });
    }
    if (still()) settle();
  }

  function onUp() {
    if (!dragging) return;
    dragging = false;
    const pulledPast = refusing;
    const amount = asked;

    if (still()) {
      if (!pulledPast && amount >= 1) spent += amount;
      begin();
      pose.front = spent;
      onSpent(spent);
      settle();
      if (pulledPast) onBubble({ amount, code: "ErrOverLimit" });
      else if (amount >= 1) onBubble({ amount, code: "paid" });
      return;
    }

    const t = begin();
    if (pulledPast) {
      refusing = true;
      yankBack(t, { amount, code: "ErrOverLimit" }, true);
      return;
    }
    if (amount >= 1) {
      spent += amount;
      onSpent(spent);
      t.addLabel("done");
      stamp(t, { amount, code: "paid" }, "done");
    } else {
      onBubble(null);
    }
    t.to(pose, { front: spent, duration: 0.5, ease: "back.out(2)" }, 0);
  }

  measure();
  layRope();
  settle();

  const resize = new ResizeObserver(() => {
    measure();
    layRope();
    settle();
    wake();
  });
  resize.observe(root);
  gsap.ticker.add(tick);
  agent.addEventListener("pointerdown", onDown);
  agent.addEventListener("pointermove", onMove);
  agent.addEventListener("pointerup", onUp);
  agent.addEventListener("pointercancel", onUp);

  if (still()) INTRO.forEach((amount) => pay(amount));
  else intro();

  return {
    pay: () => void pay(TOKENS[token].pay),
    payWith,
    newDay,
    destroy() {
      tl?.kill();
      gsap.killTweensOf(pose);
      gsap.ticker.remove(tick);
      resize.disconnect();
      agent.removeEventListener("pointerdown", onDown);
      agent.removeEventListener("pointermove", onMove);
      agent.removeEventListener("pointerup", onUp);
      agent.removeEventListener("pointercancel", onUp);
    },
  };
}

export type LeashScene = ReturnType<typeof createLeashScene>;
