"use client";

import { useEffect, useState } from "react";
import { useReducedMotion, useSpring } from "motion/react";
import { formatRp } from "@/lib/format";

interface AnimatedRupiahProps {
  value: number;
  className?: string;
  prefix?: string;
  suffix?: string;
}

export function AnimatedRupiah({
  value,
  className = "",
  prefix = "",
  suffix = "",
}: AnimatedRupiahProps) {
  const reduced = useReducedMotion();
  const spring = useSpring(value, { stiffness: 210, damping: 28, mass: 0.7 });
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    if (reduced) {
      setDisplay(value);
      return;
    }
    spring.set(value);
  }, [value, reduced, spring]);

  useEffect(() => {
    if (reduced) return;
    return spring.on("change", (latest) => {
      setDisplay(Math.round(latest));
    });
  }, [reduced, spring]);

  return (
    <span className={`font-mono tabular-nums ${className}`}>
      {prefix}
      {formatRp(display)}
      {suffix}
    </span>
  );
}
