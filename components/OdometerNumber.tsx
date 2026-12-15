"use client";

import { useEffect, useRef, useState } from "react";

interface OdometerNumberProps {
  text: string;
  active: boolean;
  delayMs?: number;
  className?: string;
}

const BASE_DIGITS = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"];
// 3 full sets (30 slots) so each drum completes 2 smooth visible revolutions before locking
const DIGIT_STRIP = [...BASE_DIGITS, ...BASE_DIGITS, ...BASE_DIGITS];

export default function OdometerNumber({
  text,
  active,
  delayMs = 0,
  className = "",
}: OdometerNumberProps) {
  const containerRef = useRef<HTMLSpanElement>(null);
  const [inView, setInView] = useState(false);
  const [settled, setSettled] = useState(false);

  // Wait until the number is actually inside the viewport (crucial on mobile below the ID Card)
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    if (typeof IntersectionObserver === "undefined") {
      const id = window.requestAnimationFrame(() => setInView(true));
      return () => window.cancelAnimationFrame(id);
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          observer.disconnect();
        }
      },
      { threshold: 0.35 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Start rolling only once BOTH Hero is ready (preloader done) AND element is visible on screen
  useEffect(() => {
    if (!active || !inView) return;

    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (reduced) {
      const id = window.requestAnimationFrame(() => setSettled(true));
      return () => window.cancelAnimationFrame(id);
    }

    const timer = window.setTimeout(() => {
      setSettled(true);
    }, delayMs + 140);

    return () => window.clearTimeout(timer);
  }, [active, inView, delayMs]);

  let digitOrder = 0;

  return (
    <span
      ref={containerRef}
      className={`inline-flex items-baseline tabular-nums ${className}`}
    >
      <span className="sr-only">{text}</span>
      <span aria-hidden="true" className="inline-flex items-baseline">
        {text.split("").map((char, idx) => {
          const isDigit = char >= "0" && char <= "9";
          if (!isDigit) {
            return (
              <span key={idx} className="whitespace-pre">
                {char}
              </span>
            );
          }

          const digitVal = Number(char);
          const order = digitOrder++;
          // Roll through 2 full revolutions (20 + digitVal) with weighted deceleration
          const targetIndex = 20 + digitVal;
          const durationMs = 1650 + order * 150;
          const staggerMs = order * 85;

          return (
            <span
              key={idx}
              style={{
                maskImage:
                  "linear-gradient(to bottom, transparent 0%, black 14%, black 86%, transparent 100%)",
                WebkitMaskImage:
                  "linear-gradient(to bottom, transparent 0%, black 14%, black 86%, transparent 100%)",
              }}
              className="relative inline-block h-[1.15em] overflow-hidden align-bottom leading-[1.15em]"
            >
              <span
                style={{
                  transform: settled
                    ? `translate3d(0, -${targetIndex * 1.15}em, 0)`
                    : "translate3d(0, 0, 0)",
                  transitionProperty: "transform",
                  transitionDuration: `${durationMs}ms`,
                  transitionTimingFunction: "cubic-bezier(0.12, 0.92, 0.22, 1)",
                  transitionDelay: `${staggerMs}ms`,
                  willChange: "transform",
                }}
                className="flex flex-col items-center motion-reduce:transition-none"
              >
                {DIGIT_STRIP.map((d, stripIdx) => (
                  <span
                    key={stripIdx}
                    className="block h-[1.15em] leading-[1.15em]"
                  >
                    {d}
                  </span>
                ))}
              </span>
            </span>
          );
        })}
      </span>
    </span>
  );
}
