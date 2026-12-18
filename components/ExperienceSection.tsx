"use client";

import {
  useState,
  useEffect,
  useCallback,
  useRef,
  useSyncExternalStore,
} from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import { experiences } from "@/data/portfolio";
import { ChevronUp, ChevronDown, Maximize2, X } from "lucide-react";

interface LightboxData {
  src: string;
  alt: string;
  caption?: string;
  role: string;
  organization: string;
}

const TOTAL_TICKS = 41; // 5 ticks per interval across 8 intervals (9 items)
const SPRING_STIFFNESS = 240;
const SPRING_DAMPING = 24;

const subscribeNoop = () => () => {};

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function getShortLabel(role: string): string {
  return role.split("·")[0].split("(")[0].trim();
}

export default function ExperienceSection() {
  const count = experiences.length;
  const maxIndex = Math.max(count - 1, 0);

  const [activeIndex, setActiveIndex] = useState(0);
  const [dialPos, setDialPos] = useState(0); // continuous float [0..maxIndex] driven by spring physics
  const [direction, setDirection] = useState<1 | -1>(1);
  const [isScrubbing, setIsScrubbing] = useState(false);
  const [activeLightbox, setActiveLightbox] = useState<LightboxData | null>(null);
  const [isClosingLightbox, setIsClosingLightbox] = useState(false);

  const isClient = useSyncExternalStore(
    subscribeNoop,
    () => true,
    () => false
  );

  // Spring physics refs
  const posRef = useRef(0);
  const velRef = useRef(0);
  const targetRef = useRef(0);
  const rafRef = useRef<number | null>(null);
  const lastFrameRef = useRef<number>(0);

  // Pointer scrubbing refs (desktop vertical dial & mobile horizontal ruler)
  const desktopDialRef = useRef<HTMLDivElement>(null);
  const mobileDialRef = useRef<HTMLDivElement>(null);
  const scrubRef = useRef<{
    active: boolean;
    pointerId: number;
    axis: "y" | "x";
    startCoord: number;
    lastCoord: number;
    lastTime: number;
    moved: boolean;
  }>({
    active: false,
    pointerId: -1,
    axis: "y",
    startCoord: 0,
    lastCoord: 0,
    lastTime: 0,
    moved: false,
  });
  const suppressClickRef = useRef(false);
  const lastTriggerRef = useRef<HTMLButtonElement | null>(null);

  const stopSpring = useCallback(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  const prefersReducedMotion = useCallback(() => {
    if (typeof window === "undefined") return false;
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }, []);

  const startSpringTo = useCallback(
    (target: number, initialVelocity = 0) => {
      stopSpring();
      const clampedTarget = clamp(target, 0, maxIndex);
      targetRef.current = clampedTarget;
      if (initialVelocity !== 0) {
        velRef.current = initialVelocity;
      }

      if (prefersReducedMotion()) {
        posRef.current = clampedTarget;
        velRef.current = 0;
        setDialPos(clampedTarget);
        return;
      }

      lastFrameRef.current = performance.now();

      const step = (now: number) => {
        const dt = Math.min((now - lastFrameRef.current) / 1000, 0.032);
        lastFrameRef.current = now;

        const displacement = posRef.current - targetRef.current;
        const springForce = -SPRING_STIFFNESS * displacement;
        const dampingForce = -SPRING_DAMPING * velRef.current;
        const acceleration = springForce + dampingForce;

        velRef.current += acceleration * dt;
        posRef.current += velRef.current * dt;

        if (
          Math.abs(targetRef.current - posRef.current) < 0.002 &&
          Math.abs(velRef.current) < 0.005
        ) {
          posRef.current = targetRef.current;
          velRef.current = 0;
          setDialPos(targetRef.current);
          rafRef.current = null;
          return;
        }

        setDialPos(posRef.current);
        rafRef.current = window.requestAnimationFrame(step);
      };

      rafRef.current = window.requestAnimationFrame(step);
    },
    [maxIndex, prefersReducedMotion, stopSpring]
  );

  const selectIndex = useCallback(
    (nextIndex: number, initialVelocity = 0) => {
      const clamped = clamp(nextIndex, 0, maxIndex);
      setActiveIndex((prev) => {
        if (clamped !== prev) {
          setDirection(clamped > prev ? 1 : -1);
        }
        return clamped;
      });
      startSpringTo(clamped, initialVelocity);
    },
    [maxIndex, startSpringTo]
  );

  useEffect(() => {
    return () => stopSpring();
  }, [stopSpring]);

  // Listen for direct jump events from ActivityHeatmap experience milestones
  useEffect(() => {
    const onSelectExperience = (event: Event) => {
      const customEvent = event as CustomEvent<{ id?: string }>;
      const targetId = customEvent.detail?.id;
      if (!targetId) return;
      const foundIdx = experiences.findIndex((item) => item.id === targetId);
      if (foundIdx !== -1) {
        selectIndex(foundIdx);
      }
    };

    window.addEventListener("selectExperience", onSelectExperience);
    return () => window.removeEventListener("selectExperience", onSelectExperience);
  }, [selectIndex]);

  // Lock body scroll only while lightbox is open
  useEffect(() => {
    if (!activeLightbox) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [activeLightbox]);

  const openLightbox = (data: LightboxData, triggerEl?: HTMLButtonElement | null) => {
    lastTriggerRef.current = triggerEl ?? null;
    setActiveLightbox(data);
    setIsClosingLightbox(false);
  };

  const closeLightbox = useCallback(() => {
    if (isClosingLightbox) return;
    setIsClosingLightbox(true);
    window.setTimeout(() => {
      setActiveLightbox(null);
      setIsClosingLightbox(false);
      lastTriggerRef.current?.focus();
    }, 180);
  }, [isClosingLightbox]);

  useEffect(() => {
    if (!activeLightbox) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isClosingLightbox) {
        closeLightbox();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [activeLightbox, isClosingLightbox, closeLightbox]);

  // Map pointer position along the vertical desktop dial or horizontal mobile ruler to continuous dialPos
  const pointerToDialPos = useCallback(
    (clientCoord: number, axis: "y" | "x"): number => {
      const container = axis === "y" ? desktopDialRef.current : mobileDialRef.current;
      if (!container || maxIndex === 0) return 0;
      const rect = container.getBoundingClientRect();
      const pad = axis === "y" ? 28 : 20;
      const span = Math.max((axis === "y" ? rect.height : rect.width) - pad * 2, 1);
      const rawRatio =
        (clientCoord - (axis === "y" ? rect.top : rect.left) - pad) / span;
      // Slight rubberband past endpoints
      let ratio = rawRatio;
      if (rawRatio < 0) ratio = rawRatio * 0.25;
      else if (rawRatio > 1) ratio = 1 + (rawRatio - 1) * 0.25;
      return ratio * maxIndex;
    },
    [maxIndex]
  );

  const handleDialPointerDown = (
    e: React.PointerEvent<HTMLDivElement>,
    axis: "y" | "x"
  ) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    stopSpring();
    const coord = axis === "y" ? e.clientY : e.clientX;
    scrubRef.current = {
      active: true,
      pointerId: e.pointerId,
      axis,
      startCoord: coord,
      lastCoord: coord,
      lastTime: performance.now(),
      moved: false,
    };
    velRef.current = 0;
    suppressClickRef.current = false;
  };

  const handleDialPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const scrub = scrubRef.current;
    if (!scrub.active || scrub.pointerId !== e.pointerId) return;

    const coord = scrub.axis === "y" ? e.clientY : e.clientX;
    if (!scrub.moved && Math.abs(coord - scrub.startCoord) > 5) {
      scrub.moved = true;
      suppressClickRef.current = true;
      setIsScrubbing(true);
      e.currentTarget.setPointerCapture(e.pointerId);
    }

    if (!scrub.moved) return;

    const now = performance.now();
    const dt = Math.max((now - scrub.lastTime) / 1000, 0.008);
    const nextPos = pointerToDialPos(coord, scrub.axis);
    velRef.current = (nextPos - posRef.current) / dt;
    posRef.current = nextPos;
    scrub.lastCoord = coord;
    scrub.lastTime = now;

    setDialPos(nextPos);
    const nearest = clamp(Math.round(nextPos), 0, maxIndex);
    setActiveIndex((prev) => {
      if (nearest !== prev) {
        setDirection(nearest > prev ? 1 : -1);
      }
      return nearest;
    });
  };

  const handleDialPointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    const scrub = scrubRef.current;
    if (!scrub.active || scrub.pointerId !== e.pointerId) return;

    scrub.active = false;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }

    if (scrub.moved) {
      setIsScrubbing(false);
      // Project slightly forward with pointer velocity before snapping with spring settle
      const projected = posRef.current + clamp(velRef.current * 0.09, -1.6, 1.6);
      const snapped = clamp(Math.round(projected), 0, maxIndex);
      selectIndex(snapped, clamp(velRef.current * 0.35, -14, 14));
      window.setTimeout(() => {
        suppressClickRef.current = false;
      }, 60);
    }
  };

  const handleDialKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowDown" || e.key === "ArrowRight") {
      e.preventDefault();
      selectIndex(activeIndex + 1);
    } else if (e.key === "ArrowUp" || e.key === "ArrowLeft") {
      e.preventDefault();
      selectIndex(activeIndex - 1);
    } else if (e.key === "Home") {
      e.preventDefault();
      selectIndex(0);
    } else if (e.key === "End") {
      e.preventDefault();
      selectIndex(maxIndex);
    }
  };

  if (count === 0) {
    return (
      <section
        id="experience"
        className="py-20 sm:py-28 border-t border-zinc-200/90 bg-zinc-50/70"
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <h2 className="text-3xl sm:text-4xl font-bold tracking-[-0.025em] text-zinc-950">
            Pengalaman &amp; Kontribusi
          </h2>
          <p className="text-sm text-zinc-600 mt-3">
            Belum ada catatan pengalaman yang ditambahkan. Tambahkan data pada file{" "}
            <code className="font-mono text-zinc-800">data/portfolio.ts</code>.
          </p>
        </div>
      </section>
    );
  }

  const activeExp = experiences[activeIndex];
  const progressPct = maxIndex > 0 ? clamp(dialPos / maxIndex, 0, 1) * 100 : 0;

  return (
    <section
      id="experience"
      className="py-20 sm:py-28 border-t border-zinc-200/90 relative bg-zinc-50/70"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-zinc-200 pb-6 mb-8 sm:mb-10">
          <div>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-[-0.025em] text-zinc-950">
              Pengalaman &amp; Kontribusi
            </h2>
            <p className="text-zinc-600 text-sm sm:text-[15px] mt-2 max-w-2xl leading-relaxed">
              Seluruh {count} rekam jejak tampil langsung pada dial radial di samping. Geser atau klik skala dial untuk berpindah antar periode.
            </p>
          </div>

          {/* Active index counter & Prev/Next controls */}
          <div className="flex items-center gap-3 self-start md:self-auto">
            <span className="font-mono text-xs text-zinc-600 tabular-nums">
              {String(activeIndex + 1).padStart(2, "0")} /{" "}
              {String(count).padStart(2, "0")}
            </span>
            <div className="inline-flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => selectIndex(activeIndex - 1)}
                disabled={activeIndex === 0}
                aria-label="Pengalaman sebelumnya"
                className="w-11 h-11 rounded-xl bg-white border border-zinc-200 text-zinc-900 hover:border-zinc-400 hover:bg-zinc-50 disabled:opacity-40 disabled:cursor-not-allowed active:scale-95 transition-all inline-flex items-center justify-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-950 focus-visible:ring-offset-2"
              >
                <ChevronUp className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => selectIndex(activeIndex + 1)}
                disabled={activeIndex === maxIndex}
                aria-label="Pengalaman berikutnya"
                className="w-11 h-11 rounded-xl bg-white border border-zinc-200 text-zinc-900 hover:border-zinc-400 hover:bg-zinc-50 disabled:opacity-40 disabled:cursor-not-allowed active:scale-95 transition-all inline-flex items-center justify-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-950 focus-visible:ring-offset-2"
              >
                <ChevronDown className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        {/* Mobile / Tablet Top Scrubbable Dial Bar (placed ABOVE detail stage so all 9 items are immediately visible) */}
        <div className="lg:hidden mb-5">
          <div
            ref={mobileDialRef}
            role="region"
            aria-label="Dial pengalaman. Geser kiri atau kanan untuk memilih dari 9 pengalaman."
            tabIndex={0}
            onKeyDown={handleDialKeyDown}
            onPointerDown={(e) => handleDialPointerDown(e, "x")}
            onPointerMove={handleDialPointerMove}
            onPointerUp={handleDialPointerEnd}
            onPointerCancel={handleDialPointerEnd}
            style={{ touchAction: "pan-y" }}
            className={`relative rounded-2xl bg-white border border-zinc-200/90 px-4 pt-4 pb-3 select-none overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-950 ${
              isScrubbing ? "cursor-grabbing" : "cursor-grab"
            }`}
          >
            {/* Precision horizontal magnifying tick ruler */}
            <div className="relative h-9 flex items-end justify-between px-1 mb-3">
              {/* Moving amber pointer */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-0 -translate-x-1/2 flex flex-col items-center"
                style={{ left: `calc(4px + (100% - 8px) * ${progressPct / 100})` }}
              >
                <span className="w-2 h-2 rounded-full bg-amber-500" />
              </div>

              {Array.from({ length: TOTAL_TICKS }).map((_, i) => {
                const tickPos = (i / (TOTAL_TICKS - 1)) * maxIndex;
                const dist = Math.abs(tickPos - dialPos);
                const wave = Math.exp(-(dist * dist) / 0.45);
                const isMajor = i % 5 === 0;
                const heightPx = Math.round((isMajor ? 14 : 8) + wave * 14);
                const isHot = dist < 0.35;

                return (
                  <span
                    key={i}
                    aria-hidden="true"
                    style={{ height: `${heightPx}px` }}
                    className={`w-[1.5px] rounded-full transition-colors duration-75 ${
                      isHot
                        ? "bg-amber-500"
                        : isMajor
                          ? "bg-zinc-500"
                          : "bg-zinc-300"
                    }`}
                  />
                );
              })}
            </div>

            {/* All 9 experiences visible as quick wrap pills */}
            <div className="grid grid-cols-3 gap-1.5">
              {experiences.map((exp, idx) => {
                const isSelected = idx === activeIndex;
                return (
                  <button
                    key={exp.id}
                    type="button"
                    onClick={() => {
                      if (suppressClickRef.current) return;
                      selectIndex(idx);
                    }}
                    aria-pressed={isSelected}
                    className={`min-h-[44px] px-2.5 py-1.5 rounded-xl border text-left transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-950 ${
                      isSelected
                        ? "bg-zinc-950 text-white border-zinc-950"
                        : "bg-zinc-50 text-zinc-700 border-zinc-200 hover:border-zinc-400"
                    }`}
                  >
                    <span
                      className={`block font-mono text-[10px] ${
                        isSelected ? "text-amber-400" : "text-zinc-500"
                      }`}
                    >
                      {String(idx + 1).padStart(2, "0")} ·{" "}
                      {exp.period.match(/\d{4}/g)?.slice(-1)[0] ?? exp.period}
                    </span>
                    <span className="block text-[11px] font-bold truncate mt-0.5">
                      {getShortLabel(exp.role)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Desktop Split Layout: Left Side Radial Dial (all 9 visible) + Right Uncropped Detail Stage */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          {/* LEFT: Desktop Side Radial Dial (col-span-5) */}
          <div className="hidden lg:block lg:col-span-5 lg:sticky lg:top-24">
            <div
              ref={desktopDialRef}
              role="region"
              aria-label="Dial radial pengalaman. Geser naik turun pada skala, klik salah satu dari 9 pengalaman, atau gunakan tombol panah keyboard."
              tabIndex={0}
              onKeyDown={handleDialKeyDown}
              onPointerDown={(e) => handleDialPointerDown(e, "y")}
              onPointerMove={handleDialPointerMove}
              onPointerUp={handleDialPointerEnd}
              onPointerCancel={handleDialPointerEnd}
              style={{ touchAction: "none" }}
              className={`relative rounded-2xl bg-white border border-zinc-200/90 py-5 pr-4 pl-3 select-none overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-950 focus-visible:ring-offset-2 ${
                isScrubbing ? "cursor-grabbing" : "cursor-grab"
              }`}
            >
              {/* Subtle curved hairline dial rim on left edge */}
              <svg
                aria-hidden="true"
                viewBox="0 0 64 560"
                preserveAspectRatio="none"
                className="pointer-events-none absolute left-0 top-4 bottom-4 h-[calc(100%-2rem)] w-16 text-zinc-200"
              >
                <path
                  d="M 10 8 Q 48 280 10 552"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.25"
                />
              </svg>

              <div className="relative flex items-stretch gap-3">
                {/* Precision Radial Tick Ruler with Gaussian Wave Magnification */}
                <div
                  aria-hidden="true"
                  className="relative w-12 shrink-0 flex flex-col justify-between py-4"
                >
                  {/* Floating Amber Focal Needle tracking continuous spring dialPos */}
                  <div
                    className="pointer-events-none absolute left-0 -translate-y-1/2 z-20 flex items-center"
                    style={{
                      top: `calc(16px + (100% - 32px) * ${progressPct / 100})`,
                    }}
                  >
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-500 shadow-xs" />
                  </div>

                  {Array.from({ length: TOTAL_TICKS }).map((_, i) => {
                    const ratio = i / (TOTAL_TICKS - 1);
                    const tickPos = ratio * maxIndex;
                    const dist = Math.abs(tickPos - dialPos);
                    // Rauno-style smooth Gaussian wave magnification near pointer
                    const wave = Math.exp(-(dist * dist) / 0.42);
                    const isMajor = i % 5 === 0;
                    // Curve outward toward middle like a physical side wheel
                    const arcCurveX = Math.sin(ratio * Math.PI) * 14;
                    const widthPx = Math.round((isMajor ? 14 : 8) + wave * 18);
                    const isHot = dist < 0.35;

                    return (
                      <div
                        key={i}
                        className="flex items-center h-[2px]"
                        style={{ transform: `translateX(${arcCurveX.toFixed(1)}px)` }}
                      >
                        <span
                          style={{ width: `${widthPx}px` }}
                          className={`block h-[1.5px] rounded-full transition-colors duration-75 ${
                            isHot
                              ? "bg-amber-500"
                              : isMajor
                                ? "bg-zinc-500"
                                : "bg-zinc-300"
                          }`}
                        />
                      </div>
                    );
                  })}
                </div>

                {/* All 9 Experiences arranged along a subtle radial curve */}
                <div className="flex-1 flex flex-col gap-1.5 relative z-10">
                  {experiences.map((exp, idx) => {
                    const dist = Math.abs(idx - dialPos);
                    const proximity = Math.exp(-(dist * dist) / 1.8);
                    const isSelected = idx === activeIndex;
                    // Convex radial shift: items near active dialPos project gracefully forward
                    const curveOffsetX = proximity * 10;

                    return (
                      <button
                        key={exp.id}
                        type="button"
                        onClick={() => {
                          if (suppressClickRef.current) return;
                          selectIndex(idx);
                        }}
                        aria-pressed={isSelected}
                        style={{
                          transform: `translate3d(${curveOffsetX.toFixed(1)}px, 0, 0)`,
                        }}
                        className={`group w-[calc(100%-10px)] min-h-[54px] px-3.5 py-2.5 rounded-xl border text-left transition-[background-color,border-color,box-shadow] duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-950 focus-visible:ring-offset-1 ${
                          isSelected
                            ? "bg-zinc-950 text-white border-zinc-950 shadow-sm"
                            : "bg-white text-zinc-800 border-transparent hover:bg-zinc-50 hover:border-zinc-200"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <span
                            className={`font-mono tabular-nums truncate ${
                              isSelected
                                ? "text-amber-400 font-medium"
                                : "text-zinc-500 group-hover:text-zinc-700"
                            }`}
                          >
                            {String(idx + 1).padStart(2, "0")} · {exp.period}
                          </span>
                          <span
                            className={`text-[11px] font-medium shrink-0 ${
                              isSelected ? "text-zinc-300" : "text-zinc-500"
                            }`}
                          >
                            {exp.category}
                          </span>
                        </div>
                        <p
                          className={`text-xs font-bold leading-snug mt-0.5 truncate ${
                            isSelected ? "text-white" : "text-zinc-900"
                          }`}
                        >
                          {getShortLabel(exp.role)}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Footer hint inside dial */}
              <div className="mt-4 pt-3 mx-2 border-t border-zinc-100 flex items-center justify-between text-xs text-zinc-600">
                <span>Geser dial atau klik item</span>
                <span>
                  Panah <span className="font-mono text-[11px]">↑ / ↓</span>
                </span>
              </div>
            </div>
          </div>

          {/* RIGHT: Focused Detail Stage with Uncropped Landscape Photo Viewport (col-span-7) */}
          <div className="lg:col-span-7">
            <article
              key={activeExp.id}
              aria-live="polite"
              className={`rounded-2xl bg-white border border-zinc-200/90 overflow-hidden ${
                direction > 0 ? "exp-stage-enter-down" : "exp-stage-enter-up"
              }`}
            >
              {/* Full-Width Uncropped Photo Frame (object-contain preserves 16:9, 2:1, 4:3, and 3:4 completely) */}
              {activeExp.image && (
                <div className="border-b border-zinc-200/80 bg-zinc-100/85">
                  <button
                    type="button"
                    onClick={(e) =>
                      openLightbox(
                        {
                          src: activeExp.image!,
                          alt: `${activeExp.role}, ${activeExp.organization}`,
                          caption: activeExp.imageCaption,
                          role: activeExp.role,
                          organization: activeExp.organization,
                        },
                        e.currentTarget
                      )
                    }
                    aria-label={`Perbesar foto dokumentasi ${activeExp.role}`}
                    className="group relative block w-full aspect-[16/10] overflow-hidden cursor-zoom-in focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-zinc-950"
                  >
                    <Image
                      src={activeExp.image}
                      alt={`${activeExp.role}, ${activeExp.organization}`}
                      fill
                      sizes="(max-width: 1024px) 100vw, 680px"
                      className="object-contain p-2 sm:p-3 transition-transform duration-300 group-hover:scale-[1.015]"
                    />
                    <span className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg bg-white/95 text-zinc-900 border border-zinc-200 shadow-xs">
                      <Maximize2 className="w-3.5 h-3.5 text-zinc-600" aria-hidden="true" />
                      <span>Perbesar</span>
                    </span>
                  </button>
                  {activeExp.imageCaption && (
                    <p className="px-6 py-2.5 text-xs text-zinc-600 bg-zinc-50 border-t border-zinc-200/70 leading-relaxed">
                      {activeExp.imageCaption}
                    </p>
                  )}
                </div>
              )}

              {/* Narrative, Achievements & Tags */}
              <div className="p-6 sm:p-8">
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-xs text-zinc-600 mb-3">
                  <span className="px-2 py-0.5 rounded bg-zinc-950 text-white font-mono text-[11px] font-medium tabular-nums">
                    {activeExp.period}
                  </span>
                  <span className="font-semibold text-zinc-800">
                    {activeExp.organization}
                  </span>
                  <span className="text-zinc-400" aria-hidden="true">
                    ·
                  </span>
                  <span className="text-zinc-600 font-medium">{activeExp.category}</span>
                </div>

                <h3 className="text-2xl sm:text-3xl font-bold text-zinc-950 tracking-[-0.02em] leading-snug">
                  {activeExp.role}
                </h3>

                <p className="text-sm sm:text-base text-zinc-700 leading-relaxed mt-3">
                  {activeExp.description}
                </p>

                <ul className="mt-5 pt-5 border-t border-zinc-100 space-y-2.5">
                  {activeExp.achievements.map((ach, i) => (
                    <li
                      key={i}
                      className="flex items-start gap-3 text-xs sm:text-sm text-zinc-700 leading-relaxed"
                    >
                      <span
                        aria-hidden="true"
                        className="font-mono text-[11px] text-zinc-500 mt-0.5 shrink-0 tabular-nums"
                      >
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      <span>{ach}</span>
                    </li>
                  ))}
                </ul>

                <div className="mt-6 pt-4 border-t border-zinc-100 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap gap-1.5">
                    {activeExp.tags.map((tag) => (
                      <span
                        key={tag}
                        className="text-xs font-medium px-2.5 py-1 rounded-lg bg-zinc-100 text-zinc-700"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                  <span className="text-xs font-medium text-zinc-600">
                    {activeExp.badge}
                  </span>
                </div>
              </div>
            </article>
          </div>
        </div>
      </div>

      {/* Lightbox Modal rendered via Portal directly to body */}
      {isClient &&
        activeLightbox &&
        createPortal(
          <div
            onClick={closeLightbox}
            role="dialog"
            aria-modal="true"
            aria-label={`Pratinjau foto ${activeLightbox.role}`}
            className={`fixed inset-0 z-[99999] bg-black/85 backdrop-blur-md flex items-center justify-center p-4 sm:p-6 md:p-8 cursor-zoom-out ${
              isClosingLightbox ? "modal-backdrop-out" : "modal-backdrop-in"
            }`}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className={`relative max-w-4xl w-full max-h-[90vh] bg-zinc-950 border border-zinc-800 rounded-2xl overflow-hidden shadow-2xl flex flex-col cursor-default ${
                isClosingLightbox ? "modal-dialog-out" : "modal-dialog-in"
              }`}
            >
              <div className="flex items-center justify-between px-5 py-3.5 border-b border-zinc-800 bg-zinc-900 shrink-0">
                <span className="text-xs font-semibold text-zinc-200 truncate">
                  {activeLightbox.role} · {activeLightbox.organization}
                </span>
                <button
                  type="button"
                  onClick={closeLightbox}
                  aria-label="Tutup pratinjau foto"
                  className="w-11 h-11 rounded-lg text-zinc-300 hover:text-white hover:bg-zinc-800 active:scale-95 transition-all cursor-pointer inline-flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                >
                  <X className="w-5 h-5" aria-hidden="true" />
                </button>
              </div>

              <div className="relative w-full h-[65vh] sm:h-[70vh] bg-black flex items-center justify-center">
                <Image
                  src={activeLightbox.src}
                  alt={activeLightbox.alt}
                  fill
                  sizes="(max-width: 1024px) 100vw, 900px"
                  className="object-contain"
                  priority
                />
              </div>

              {activeLightbox.caption && (
                <div className="px-5 py-3 border-t border-zinc-800 bg-zinc-900 text-xs text-zinc-300 text-center shrink-0">
                  {activeLightbox.caption}
                </div>
              )}
            </div>
          </div>,
          document.body
        )}
    </section>
  );
}
