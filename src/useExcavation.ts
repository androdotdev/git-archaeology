import { useState, useRef, useLayoutEffect } from "react";
import { impact, travel, calm, swing } from "./motion.ts";
import { collect } from "./engine/journal.ts";
import { prepareSound, hitSound, silence } from "./sound.ts";
import type { MiningCanvas, Progress, Report } from "./types.ts";
export type DigProps = Progress & {
  data: Report;
  saved: boolean;
  moving: boolean;
  lock: (busy: boolean) => void;
  onBack: () => void;
};
export function useExcavation({ data, moving, lock, book, update }: DigProps) {
  const [sound, toggle] = useState(
    () => localStorage.getItem("dig-audio") !== "off",
  );
  function changeSound() {
    if (sound) silence();
    else prepareSound();
    localStorage.setItem("dig-audio", sound ? "off" : "on");
    toggle(!sound);
  }
  const [opened, reveal] = useState(0),
    [level, setLevel] = useState(0),
    [hits, strike] = useState(0);
  const shaft = useRef<HTMLDivElement>(null),
    report = useRef<HTMLDivElement>(null),
    epoch = useRef(0);
  useLayoutEffect(
    () => () => {
      epoch.current++;
    },
    [],
  );
  const finds = data.finds.slice(0, 5);
  const diamond = finds.length > 0 && level === finds.length;
  const done = level === finds.length + 1;
  const material = done ? 6 : diamond ? 5 : level;
  const entering = useRef<{ id: number; direction: number } | null>(null);
  useLayoutEffect(() => {
    const next = entering.current;
    if (!next || !report.current || next.id !== epoch.current) return;
    entering.current = null;
    const finish = () => {
      if (next.id === epoch.current) lock(false);
    };
    travel(report.current, next.direction, true).then(finish, finish);
  }, [level, lock]);
  async function go(n: number) {
    if (!shaft.current || !report.current || moving || n === level) return;
    const id = epoch.current;
    const direction = Math.sign(n - level);
    const animate = !calm();
    lock(true);
    try {
      if (animate) {
        shaft.current.animate(
          [
            { transform: "translateY(0)" },
            { transform: "translateY(" + -direction * 260 + "px)" },
          ],
          { duration: 670, easing: "ease-in-out" },
        );
        await travel(report.current, direction, false);
      }
      if (id !== epoch.current) return;
      if (animate) entering.current = { direction, id };
      setLevel(n);
      strike(0);
      if (n === finds.length + 1) {
        reveal(finds.length);
        update(collect(book, data));
      }
    } finally {
      if (id === epoch.current && !entering.current) lock(false);
    }
  }
  async function mine() {
    if (moving || level < opened) return;
    const id = epoch.current;
    if (sound) prepareSound();
    const block = report.current?.querySelector<SVGElement>(".block");
    if (!block) return;
    const model =
      block.parentElement?.querySelector<MiningCanvas>("canvas")?.scene;
    let advancing = false;
    const delay = model
      ? calm()
        ? 0
        : model.swing()
      : swing(block, material === 0);
    lock(true);
    try {
      if (delay) await new Promise((resolve) => setTimeout(resolve, delay));
      if (id !== epoch.current) return;
      if (sound) hitSound(material, hits);
      if (model) model.strike(hits + 1, calm());
      else impact(block, hits === 2, level === 0);
      if (hits === 2) {
        if (!calm())
          await new Promise((resolve) =>
            setTimeout(resolve, model ? 540 : 330),
          );
        if (id !== epoch.current) return;
        if (diamond) {
          advancing = true;
          await go(level + 1);
          return;
        }
        reveal(level + 1);
        strike(0);
      } else strike(hits + 1);
    } finally {
      if (!advancing && id === epoch.current) lock(false);
    }
  }
  return {
    report,
    shaft,
    level,
    opened,
    hits,
    finds,
    diamond,
    done,
    material,
    go,
    mine,
    sound,
    changeSound,
  };
}
export type DigState = ReturnType<typeof useExcavation>;
