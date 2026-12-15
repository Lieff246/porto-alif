"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import Image from "next/image";
import { personalInfo, projects, experiences } from "@/data/portfolio";
import { ArrowDown, ArrowUpRight, ExternalLink, Mail, Check } from "lucide-react";
import { GithubIcon, LinkedinIcon, InstagramIcon } from "@/components/Icons";
import Magnetic from "@/components/Magnetic";
import OdometerNumber from "@/components/OdometerNumber";

const cardRoles = [
  {
    title: "PJ Penalaran Keilmuan",
    org: "HMTI Untad",
    badge: "Pengurus",
    spec: "Laravel, Go, Next.js",
  },
  {
    title: "Web & Backend Mentor",
    org: "Programming Tadulako & Hammercode",
    badge: "Mentor",
    spec: "HTML, CSS, JS, Go",
  },
  {
    title: "Fullstack WebGIS Intern",
    org: "Disdik Prov. Sulawesi Tengah",
    badge: "Magang",
    spec: "React, Leaflet, Laravel",
  },
];

// Spring pendulum physics constants for the hanging lanyard ID Card
const SPRING_K = 190;
const SPRING_DAMPING = 11.5;
const ROT_K = 160;
const ROT_DAMPING = 10;
const MAX_PULL_X = 135;
const MAX_PULL_Y = 110;
const LANYARD_TOP_Y = -220;
const MOBILE_LANYARD_TOP_Y = -48;
const REST_ROT_Z = 2.2;

function rubberband(value: number, limit: number): number {
  const abs = Math.abs(value);
  if (abs <= limit) return value;
  const excess = abs - limit;
  const damped = limit + excess * 0.28;
  return value < 0 ? -damped : damped;
}

export default function Hero() {
  const cardVisualRef = useRef<HTMLDivElement>(null);
  const strapPathRef = useRef<SVGPathElement>(null);
  const strapShadowRef = useRef<SVGPathElement>(null);
  const mobileStrapPathRef = useRef<SVGPathElement>(null);
  const mobileStrapShadowRef = useRef<SVGPathElement>(null);

  // Physics state stored in refs for zero-re-render 60fps animation
  const physRef = useRef({
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    rotZ: REST_ROT_Z,
    vRot: 0,
    rotX: 0,
    rotY: 0,
  });
  const rafRef = useRef<number | null>(null);
  const lastFrameRef = useRef<number>(0);

  const dragRef = useRef({
    active: false,
    pointerId: -1,
    startClientX: 0,
    startClientY: 0,
    lastClientX: 0,
    lastClientY: 0,
    lastTime: 0,
    startX: 0,
    startY: 0,
    moved: false,
  });

  const [isDraggingCard, setIsDraggingCard] = useState(false);
  const [heroReady, setHeroReady] = useState(false);
  const [cardRoleIndex, setCardRoleIndex] = useState(0);
  const [copiedEmail, setCopiedEmail] = useState(false);

  const prefersReducedMotion = useCallback(() => {
    if (typeof window === "undefined") return false;
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }, []);

  const applyPhysicsToDom = useCallback(() => {
    const p = physRef.current;
    if (cardVisualRef.current) {
      cardVisualRef.current.style.transform = `translate3d(${p.x.toFixed(2)}px, ${p.y.toFixed(
        2
      )}px, 0) perspective(1000px) rotateX(${p.rotX.toFixed(2)}deg) rotateY(${p.rotY.toFixed(
        2
      )}deg) rotateZ(${p.rotZ.toFixed(2)}deg)`;
    }

    // Dynamic curved SVG lanyard ribbon from top anchor (160, LANYARD_TOP_Y) to moving clasp (160 + x, y + 6)
    const endX = 160 + p.x;
    const endY = 6 + p.y;
    const ctrlX = 160 + p.x * 0.42;
    const ctrlY = (LANYARD_TOP_Y + endY) * 0.5 + Math.abs(p.x) * 0.12;
    const d = `M 160 ${LANYARD_TOP_Y} Q ${ctrlX.toFixed(1)} ${ctrlY.toFixed(1)} ${endX.toFixed(
      1
    )} ${endY.toFixed(1)}`;

    if (strapPathRef.current) {
      strapPathRef.current.setAttribute("d", d);
    }
    if (strapShadowRef.current) {
      strapShadowRef.current.setAttribute("d", d);
    }

    // Compact elastic SVG lanyard for mobile anchored cleanly 48px above the clasp
    const mobileCtrlX = 160 + p.x * 0.45;
    const mobileCtrlY = (MOBILE_LANYARD_TOP_Y + endY) * 0.5 + Math.abs(p.x) * 0.1;
    const mobileD = `M 160 ${MOBILE_LANYARD_TOP_Y} Q ${mobileCtrlX.toFixed(1)} ${mobileCtrlY.toFixed(
      1
    )} ${endX.toFixed(1)} ${endY.toFixed(1)}`;

    if (mobileStrapPathRef.current) {
      mobileStrapPathRef.current.setAttribute("d", mobileD);
    }
    if (mobileStrapShadowRef.current) {
      mobileStrapShadowRef.current.setAttribute("d", mobileD);
    }
  }, []);

  const stopPhysics = useCallback(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  const startSpringReturn = useCallback(() => {
    stopPhysics();

    if (prefersReducedMotion()) {
      physRef.current = {
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        rotZ: REST_ROT_Z,
        vRot: 0,
        rotX: 0,
        rotY: 0,
      };
      applyPhysicsToDom();
      return;
    }

    lastFrameRef.current = performance.now();

    const step = (now: number) => {
      const dt = Math.min((now - lastFrameRef.current) / 1000, 0.032);
      lastFrameRef.current = now;
      const p = physRef.current;

      const ax = -SPRING_K * p.x - SPRING_DAMPING * p.vx;
      const ay = -SPRING_K * p.y - SPRING_DAMPING * p.vy;

      // Pendulum coupling: horizontal swing induces natural tilt
      const targetRot = REST_ROT_Z - p.x * 0.14;
      const aRot = -ROT_K * (p.rotZ - targetRot) - ROT_DAMPING * p.vRot;

      p.vx += ax * dt;
      p.vy += ay * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;

      p.vRot += aRot * dt;
      p.rotZ += p.vRot * dt;

      // Gently settle 3D hover tilt back to 0
      p.rotX *= 0.88;
      p.rotY *= 0.88;

      applyPhysicsToDom();

      const settled =
        Math.abs(p.x) < 0.15 &&
        Math.abs(p.y) < 0.15 &&
        Math.abs(p.vx) < 0.4 &&
        Math.abs(p.vy) < 0.4 &&
        Math.abs(p.rotZ - REST_ROT_Z) < 0.08 &&
        Math.abs(p.vRot) < 0.3 &&
        Math.abs(p.rotX) < 0.08 &&
        Math.abs(p.rotY) < 0.08;

      if (settled) {
        p.x = 0;
        p.y = 0;
        p.vx = 0;
        p.vy = 0;
        p.rotZ = REST_ROT_Z;
        p.vRot = 0;
        p.rotX = 0;
        p.rotY = 0;
        applyPhysicsToDom();
        rafRef.current = null;
        return;
      }

      rafRef.current = window.requestAnimationFrame(step);
    };

    rafRef.current = window.requestAnimationFrame(step);
  }, [applyPhysicsToDom, prefersReducedMotion, stopPhysics]);

  useEffect(() => {
    applyPhysicsToDom();
    return () => stopPhysics();
  }, [applyPhysicsToDom, stopPhysics]);

  // Entrance coordination after preloader curtain lifts
  useEffect(() => {
    const isPreloading = document.body.classList.contains("is-preloading");
    if (!isPreloading) {
      const id = window.requestAnimationFrame(() => setHeroReady(true));
      return () => window.cancelAnimationFrame(id);
    }

    const onFinish = () => {
      window.setTimeout(() => setHeroReady(true), 60);
    };

    window.addEventListener("preloaderFinished", onFinish);
    return () => window.removeEventListener("preloaderFinished", onFinish);
  }, []);

  const handleCopyEmail = (e: React.MouseEvent) => {
    e.preventDefault();
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(personalInfo.email);
      setCopiedEmail(true);
      window.setTimeout(() => setCopiedEmail(false), 2200);
    } else {
      window.location.href = `mailto:${personalInfo.email}`;
    }
  };

  const triggerCardBounceAndCycle = useCallback(() => {
    setCardRoleIndex((prev) => (prev + 1) % cardRoles.length);
    if (!prefersReducedMotion()) {
      physRef.current.vy += 170;
      physRef.current.vRot += 42;
      startSpringReturn();
    }
  }, [prefersReducedMotion, startSpringReturn]);

  // Pointer drag handlers for the elastic lanyard ID card
  const handleCardPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    stopPhysics();
    const p = physRef.current;
    dragRef.current = {
      active: true,
      pointerId: e.pointerId,
      startClientX: e.clientX,
      startClientY: e.clientY,
      lastClientX: e.clientX,
      lastClientY: e.clientY,
      lastTime: performance.now(),
      startX: p.x,
      startY: p.y,
      moved: false,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleCardPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    const p = physRef.current;

    if (d.active && d.pointerId === e.pointerId) {
      const rawDx = e.clientX - d.startClientX;
      const rawDy = e.clientY - d.startClientY;

      if (!d.moved && Math.hypot(rawDx, rawDy) > 6) {
        d.moved = true;
        setIsDraggingCard(true);
      }

      if (!d.moved) return;

      const now = performance.now();
      const dt = Math.max((now - d.lastTime) / 1000, 0.008);
      const stepDx = e.clientX - d.lastClientX;
      const stepDy = e.clientY - d.lastClientY;

      d.lastClientX = e.clientX;
      d.lastClientY = e.clientY;
      d.lastTime = now;

      const nextX = rubberband(d.startX + rawDx, MAX_PULL_X);
      const nextY = rubberband(d.startY + rawDy, MAX_PULL_Y);

      p.vx = Math.max(-900, Math.min(900, stepDx / dt));
      p.vy = Math.max(-900, Math.min(900, stepDy / dt));
      p.x = nextX;
      p.y = nextY;
      p.rotZ = Math.max(-24, Math.min(24, REST_ROT_Z - nextX * 0.13 + p.vx * 0.008));
      p.rotX = Math.max(-10, Math.min(10, -nextY * 0.06));
      p.rotY = Math.max(-12, Math.min(12, nextX * 0.08));

      applyPhysicsToDom();
      return;
    }

    // Subtle 3D specular tilt on mouse hover when not dragging
    if (e.pointerType === "mouse" && !prefersReducedMotion() && rafRef.current === null) {
      const rect = e.currentTarget.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / rect.width - 0.5;
      const ny = (e.clientY - rect.top) / rect.height - 0.5;
      p.rotY = nx * 9;
      p.rotX = -ny * 7;
      p.rotZ = REST_ROT_Z + nx * 2.2;
      applyPhysicsToDom();
    }
  };

  const handleCardPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d.active || d.pointerId !== e.pointerId) return;

    d.active = false;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }

    if (d.moved) {
      setIsDraggingCard(false);
      // Add slight angular kick from release velocity so the pendulum swings authentically
      physRef.current.vRot += -physRef.current.vx * 0.09;
      startSpringReturn();
    } else {
      triggerCardBounceAndCycle();
    }
  };

  const handleCardPointerLeave = () => {
    if (dragRef.current.active) return;
    startSpringReturn();
  };

  const handleCardKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      triggerCardBounceAndCycle();
    }
  };

  const currentCardRole = cardRoles[cardRoleIndex];

  return (
    <section
      id="about"
      className="relative pt-28 pb-12 sm:pt-36 sm:pb-16 lg:pt-40 overflow-x-clip bg-white"
    >
      <div className="max-w-6xl mx-auto px-5 sm:px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-10 items-center">
          {/* Main Hero Narrative */}
          <div className="lg:col-span-7 space-y-5">
            <div
              className={`space-y-2.5 hero-cascade-1 ${
                heroReady ? "opacity-100 translate-y-0" : "opacity-0 translate-y-3"
              }`}
            >
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight text-zinc-950 leading-[1.08]">
                Alif Apriansyah.
              </h1>

              <p className="text-xl sm:text-2xl font-bold tracking-tight text-zinc-700 leading-snug pt-0.5">
                Junior Software Developer · Web, Backend & Mobile.
              </p>
            </div>

            <p
              className={`text-sm sm:text-base text-zinc-600 leading-relaxed font-normal max-w-xl hero-cascade-2 ${
                heroReady ? "opacity-100 translate-y-0" : "opacity-0 translate-y-3"
              }`}
            >
              Mahasiswa Teknik Informatika{" "}
              <span className="text-zinc-950 font-semibold">Universitas Tadulako</span> di Palu yang membangun aplikasi web, sistem pemetaan WebGIS, backend Go dan Laravel, hingga mobile dan AR. Aktif mendampingi mahasiswa lain lewat HMTI Untad dan komunitas pemrograman lokal.
            </p>

            {/* Primary Actions & Social Row */}
            <div
              className={`flex flex-wrap items-center gap-2.5 sm:gap-3 pt-1 hero-cascade-3 ${
                heroReady ? "opacity-100 translate-y-0" : "opacity-0 translate-y-3"
              }`}
            >
              <Magnetic strength={0.22}>
                <a
                  href="#projects"
                  className="group inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-zinc-950 hover:bg-zinc-800 text-white font-semibold text-sm transition-all shadow-xs active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-950 focus-visible:ring-offset-2"
                >
                  <span>Lihat {projects.length} Proyek</span>
                  <ArrowDown
                    className="w-4 h-4 group-hover:translate-y-0.5 transition-transform"
                    aria-hidden="true"
                  />
                </a>
              </Magnetic>

              <Magnetic strength={0.2}>
                <a
                  href={personalInfo.github}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="GitHub @Lieff246"
                  className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-xl bg-white hover:bg-zinc-50 text-zinc-900 border border-zinc-200 text-sm font-semibold transition-all active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-950 focus-visible:ring-offset-2"
                >
                  <GithubIcon className="w-4 h-4 shrink-0" />
                  <span className="hidden sm:inline">GitHub @Lieff246</span>
                  <ExternalLink
                    className="hidden sm:inline w-3.5 h-3.5 text-zinc-500"
                    aria-hidden="true"
                  />
                </a>
              </Magnetic>

              <div className="flex items-center gap-2 sm:pl-2 sm:border-l sm:border-zinc-200">
                {personalInfo.linkedin && (
                  <Magnetic strength={0.3}>
                    <a
                      href={personalInfo.linkedin}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="LinkedIn Alif Apriansyah"
                      className="w-11 h-11 rounded-xl bg-white hover:bg-zinc-100 text-zinc-700 hover:text-zinc-950 border border-zinc-200 transition-all active:scale-95 inline-flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-950 focus-visible:ring-offset-2"
                    >
                      <LinkedinIcon className="w-4 h-4" />
                    </a>
                  </Magnetic>
                )}

                {personalInfo.instagram && (
                  <Magnetic strength={0.3}>
                    <a
                      href={personalInfo.instagram}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="Instagram @alifapriansyah02"
                      className="w-11 h-11 rounded-xl bg-white hover:bg-zinc-100 text-zinc-700 hover:text-zinc-950 border border-zinc-200 transition-all active:scale-95 inline-flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-950 focus-visible:ring-offset-2"
                    >
                      <InstagramIcon className="w-4 h-4" />
                    </a>
                  </Magnetic>
                )}

                <div className="relative inline-flex items-center">
                  <Magnetic strength={0.3}>
                    <button
                      type="button"
                      onClick={handleCopyEmail}
                      className="w-11 h-11 rounded-xl bg-white hover:bg-zinc-100 text-zinc-700 hover:text-zinc-950 border border-zinc-200 transition-all cursor-pointer active:scale-95 inline-flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-950 focus-visible:ring-offset-2"
                      aria-label="Salin alamat email ke clipboard"
                    >
                      {copiedEmail ? (
                        <Check className="w-4 h-4 text-zinc-950" aria-hidden="true" />
                      ) : (
                        <Mail className="w-4 h-4" aria-hidden="true" />
                      )}
                    </button>
                  </Magnetic>

                  {copiedEmail && (
                    <div
                      role="status"
                      className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2.5 py-1 bg-zinc-950 text-white text-[11px] font-mono font-medium rounded-md shadow-md whitespace-nowrap z-50 pointer-events-none"
                    >
                      Email tersalin
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT: Physical Draggable Spring Lanyard ID Card */}
          <div
            className={`lg:col-span-5 flex flex-col items-center lg:items-end pt-12 lg:pt-0 hero-cascade-card ${
              heroReady ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
            }`}
          >
            <div className="w-full max-w-[290px] flex flex-col items-center relative">
              {/* Mobile Compact Anchor Pin & Elastic SVG Lanyard (visible < lg, never overlaps text above) */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute left-1/2 -translate-x-1/2 -top-[52px] z-20 flex items-center justify-center lg:hidden"
              >
                <span className="w-10 h-1.5 rounded-full bg-zinc-200 border border-zinc-300 flex items-center justify-center">
                  <span className="w-2 h-2 rounded-full bg-zinc-900" />
                </span>
              </div>
              <svg
                aria-hidden="true"
                viewBox="0 -60 320 180"
                className="pointer-events-none absolute left-1/2 -translate-x-1/2 -top-[60px] w-[320px] h-[180px] overflow-visible z-10 lg:hidden"
              >
                <path
                  ref={mobileStrapShadowRef}
                  d="M 160 -48 Q 160 -21 160 6"
                  fill="none"
                  stroke="rgba(9, 9, 11, 0.14)"
                  strokeWidth="22"
                  strokeLinecap="round"
                  transform="translate(2, 3)"
                />
                <path
                  ref={mobileStrapPathRef}
                  d="M 160 -48 Q 160 -21 160 6"
                  fill="none"
                  stroke="#18181b"
                  strokeWidth="18"
                  strokeLinecap="butt"
                />
              </svg>

              {/* Desktop Full-Height Elastic SVG Lanyard Ribbon */}
              <svg
                aria-hidden="true"
                viewBox="0 -220 320 420"
                className="pointer-events-none absolute left-1/2 -translate-x-1/2 -top-[220px] w-[320px] h-[420px] overflow-visible z-10 hidden lg:block"
              >
                <path
                  ref={strapShadowRef}
                  d="M 160 -220 Q 160 -107 160 6"
                  fill="none"
                  stroke="rgba(9, 9, 11, 0.14)"
                  strokeWidth="26"
                  strokeLinecap="round"
                  transform="translate(2, 4)"
                />
                <path
                  ref={strapPathRef}
                  d="M 160 -220 Q 160 -107 160 6"
                  fill="none"
                  stroke="#18181b"
                  strokeWidth="22"
                  strokeLinecap="butt"
                />
              </svg>

              {/* Draggable & Spring-Powered ID Card */}
              <div
                ref={cardVisualRef}
                role="button"
                tabIndex={0}
                onKeyDown={handleCardKeyDown}
                onPointerDown={handleCardPointerDown}
                onPointerMove={handleCardPointerMove}
                onPointerUp={handleCardPointerUp}
                onPointerCancel={handleCardPointerUp}
                onPointerLeave={handleCardPointerLeave}
                aria-label={`ID Card Alif Apriansyah, peran saat ini ${currentCardRole.title}. Seret untuk menarik lanyard atau klik untuk beralih peran.`}
                style={{
                  transformOrigin: "top center",
                  willChange: "transform",
                  touchAction: "none",
                }}
                className={`relative z-20 w-full select-none flex flex-col items-center rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-950 focus-visible:ring-offset-4 ${
                  isDraggingCard ? "cursor-grabbing" : "cursor-grab"
                }`}
              >
                {/* Metallic Crimp & Swivel Ring Clasp */}
                <div className="w-7 h-2.5 rounded-[2px] bg-gradient-to-r from-zinc-400 via-zinc-100 to-zinc-400 border border-zinc-400/80 z-30 shrink-0 flex items-center justify-center">
                  <div className="w-4 h-[1px] bg-zinc-400/70" />
                </div>
                <div className="flex flex-col items-center -mt-0.5 z-30 shrink-0">
                  <div className="w-3.5 h-3.5 rounded-full border-2 border-zinc-300 bg-transparent" />
                  <div className="w-3 h-3 bg-gradient-to-b from-zinc-300 via-zinc-100 to-zinc-400 rounded-xs border border-zinc-400 -mt-1" />
                  <div className="w-2.5 h-3.5 bg-gradient-to-b from-zinc-300 via-zinc-200 to-zinc-400 rounded-b-xs border-x border-b border-zinc-400/90 -mt-0.5" />
                </div>

                {/* Card Body */}
                <div className="w-full -mt-1.5 group relative rounded-2xl overflow-hidden border border-zinc-200/90 bg-white shadow-lg shadow-zinc-900/10">
                  <div className="pt-3 pb-2.5 px-4 bg-zinc-50 border-b border-zinc-100 relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[10px] font-mono text-zinc-600 font-medium">
                      Informatika
                    </span>
                    <div className="flex items-center justify-center">
                      <div className="w-9 h-2 rounded-full bg-zinc-200 border border-zinc-300 shadow-inner" />
                    </div>
                    <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[10px] font-mono text-zinc-600 font-medium tracking-wider">
                      Untad 2024
                    </span>
                  </div>

                  {/* Hero Portrait with fetchPriority="high" (R-40) */}
                  <div className="aspect-[4/4.3] relative w-full bg-zinc-100 overflow-hidden">
                    <Image
                      src="/alif.jpeg"
                      alt={`Foto profil ${personalInfo.name}`}
                      fill
                      sizes="(max-width: 768px) 100vw, 320px"
                      className="object-cover object-center contrast-105 pointer-events-none"
                      priority
                      fetchPriority="high"
                    />
                    <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-center justify-between text-white text-[10px] font-mono pointer-events-none">
                      <span className="bg-zinc-950/75 px-2 py-0.5 rounded border border-white/15">
                        Tadulako Univ
                      </span>
                      <span className="bg-zinc-950/75 px-2 py-0.5 rounded border border-white/15 text-amber-300">
                        {isDraggingCard ? "Lepaskan" : "Tarik / Klik"}
                      </span>
                    </div>
                  </div>

                  {/* Card Footer */}
                  <div className="p-3.5 bg-white border-t border-zinc-100">
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="min-h-[46px] flex-1">
                        <p className="text-sm font-black text-zinc-950 tracking-tight leading-snug">
                          {personalInfo.name}
                        </p>
                        <div className="text-[11px] font-mono mt-0.5 leading-snug">
                          <p className="text-zinc-600">{currentCardRole.title}</p>
                          <p className="text-zinc-900 font-semibold">{currentCardRole.org}</p>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <span className="text-[10px] font-mono text-zinc-500 block uppercase font-semibold">
                          Peran
                        </span>
                        <span className="text-xs font-bold text-zinc-950 font-mono">
                          {currentCardRole.badge}
                        </span>
                      </div>
                    </div>

                    <div className="mt-2.5 pt-2 border-t border-zinc-100 flex items-center justify-between text-[10px] font-mono text-zinc-600">
                      <span className="font-semibold">{currentCardRole.spec}</span>
                      <div className="flex items-center gap-1.5" aria-hidden="true">
                        {cardRoles.map((_, i) => (
                          <span
                            key={i}
                            className={`h-1.5 rounded-full transition-all duration-300 ${
                              i === cardRoleIndex
                                ? "w-3.5 bg-amber-500"
                                : "w-1.5 bg-zinc-300"
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Interactive Proof Matrix: every cell navigates directly to its live section */}
        <div
          className={`mt-12 pt-8 border-t border-zinc-200 hero-cascade-matrix ${
            heroReady ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
          }`}
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 rounded-2xl border border-zinc-200 bg-white overflow-hidden divide-y lg:divide-y-0 lg:divide-x divide-zinc-200">
            <div className="lg:col-span-5 p-5 sm:p-6 flex flex-col justify-between bg-zinc-50/50">
              <div>
                <h2 className="text-base sm:text-lg font-bold text-zinc-950 tracking-tight">
                  Teknik Informatika · Angkatan 2024
                </h2>
                <p className="text-xs sm:text-sm text-zinc-600 mt-1.5 leading-relaxed">
                  Fokus pada rekayasa backend, arsitektur web modern, pemetaan WebGIS, serta aplikasi mobile dan AR di Universitas Tadulako.
                </p>
              </div>
              <p className="pt-4 text-xs font-mono text-zinc-600">
                Palu, Sulawesi Tengah (WITA)
              </p>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-zinc-200">
              <a
                href="#projects"
                className="group p-5 hover:bg-zinc-50 transition-colors flex flex-col justify-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-zinc-950"
              >
                <div className="flex items-center justify-between text-[11px] font-mono text-zinc-600">
                  <span>PROYEK</span>
                  <ArrowUpRight
                    className="w-3.5 h-3.5 text-zinc-500 group-hover:text-zinc-950 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform"
                    aria-hidden="true"
                  />
                </div>
                <div className="mt-6">
                  <p className="text-xl sm:text-2xl font-black text-zinc-950 tracking-tight leading-none flex items-baseline gap-1.5">
                    <OdometerNumber
                      text={String(projects.length)}
                      active={heroReady}
                      delayMs={180}
                    />
                    <span>Karya</span>
                  </p>
                  <p className="text-xs text-zinc-600 mt-2 leading-relaxed">
                    Web, WebGIS, Go, Flutter &amp; AR
                  </p>
                </div>
              </a>

              <a
                href="#experience"
                className="group p-5 hover:bg-zinc-50 transition-colors flex flex-col justify-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-zinc-950"
              >
                <div className="flex items-center justify-between text-[11px] font-mono text-zinc-600">
                  <span>PENGALAMAN</span>
                  <ArrowUpRight
                    className="w-3.5 h-3.5 text-zinc-500 group-hover:text-zinc-950 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform"
                    aria-hidden="true"
                  />
                </div>
                <div className="mt-6">
                  <p className="text-xl sm:text-2xl font-black text-zinc-950 tracking-tight leading-none flex items-baseline gap-1.5">
                    <OdometerNumber
                      text={String(experiences.length)}
                      active={heroReady}
                      delayMs={280}
                    />
                    <span>Peran</span>
                  </p>
                  <p className="text-xs text-zinc-600 mt-2 leading-relaxed">
                    Magang, Mentor &amp; Pengurus HMTI
                  </p>
                </div>
              </a>

              <a
                href="#activity"
                className="group p-5 hover:bg-zinc-50 transition-colors flex flex-col justify-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-zinc-950"
              >
                <div className="flex items-center justify-between text-[11px] font-mono text-zinc-600">
                  <span>REKAM JEJAK</span>
                  <ArrowUpRight
                    className="w-3.5 h-3.5 text-zinc-500 group-hover:text-zinc-950 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform"
                    aria-hidden="true"
                  />
                </div>
                <div className="mt-6">
                  <p className="text-xl sm:text-2xl font-black text-zinc-950 tracking-tight leading-none">
                    <OdometerNumber
                      text="2024 - 2026"
                      active={heroReady}
                      delayMs={380}
                    />
                  </p>
                  <p className="text-xs text-zinc-600 mt-2 leading-relaxed">
                    Peta kontribusi &amp; kompetisi LIDM
                  </p>
                </div>
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
