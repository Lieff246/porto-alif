"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import { personalInfo } from "@/data/portfolio";
import { Mail, Menu, X, ArrowUpRight } from "lucide-react";
import { GithubIcon, InstagramIcon } from "@/components/Icons";
import Magnetic from "@/components/Magnetic";

interface PillGeometry {
  left: number;
  width: number;
  visible: boolean;
}

const NAV_LINKS = [
  { name: "About", id: "about", href: "#about" },
  { name: "Projects", id: "projects", href: "#projects" },
  { name: "Experience", id: "experience", href: "#experience" },
  { name: "Activity", id: "activity", href: "#activity" },
  { name: "Skills", id: "skills", href: "#skills" },
  { name: "Contact", id: "contact", href: "#contact" },
] as const;

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [activeSection, setActiveSection] = useState<string>("about");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activePill, setActivePill] = useState<PillGeometry>({
    left: 0,
    width: 0,
    visible: false,
  });
  const [hoverPill, setHoverPill] = useState<PillGeometry>({
    left: 0,
    width: 0,
    visible: false,
  });

  const sentinelRef = useRef<HTMLDivElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const linkRefs = useRef<Record<string, HTMLAnchorElement | null>>({});

  const measurePillFor = useCallback((id: string): PillGeometry | null => {
    const el = linkRefs.current[id];
    if (!el || el.offsetWidth === 0) return null;
    return {
      left: el.offsetLeft,
      width: el.offsetWidth,
      visible: true,
    };
  }, []);

  // Measure and glide the active pill whenever activeSection, nav layout, or webfonts change
  useEffect(() => {
    const syncActivePill = () => {
      const geo = measurePillFor(activeSection);
      if (geo) {
        setActivePill(geo);
      }
    };

    const rafId = window.requestAnimationFrame(syncActivePill);
    window.addEventListener("resize", syncActivePill, { passive: true });

    let resizeObserver: ResizeObserver | null = null;
    if (navRef.current && typeof ResizeObserver !== "undefined") {
      resizeObserver = new ResizeObserver(syncActivePill);
      resizeObserver.observe(navRef.current);
    }

    let cancelled = false;
    if (typeof document !== "undefined" && document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (!cancelled) syncActivePill();
      });
    }

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", syncActivePill);
      resizeObserver?.disconnect();
    };
  }, [activeSection, measurePillFor]);

  // Top scroll sentinel for header background state
  useEffect(() => {
    if (!sentinelRef.current || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        setScrolled(!entry.isIntersecting);
      },
      {
        root: null,
        threshold: 0,
        rootMargin: "-15px 0px 0px 0px",
      }
    );

    observer.observe(sentinelRef.current);
    return () => observer.disconnect();
  }, []);

  // Order-independent Scrollspy (uses real DOM vertical position) + 60fps hairline scroll progress bar
  useEffect(() => {
    if (typeof window === "undefined") return;

    let rafId = 0;

    const updateScrollState = () => {
      rafId = 0;
      const scrollY = window.scrollY;
      const windowHeight = window.innerHeight;
      const documentHeight = document.documentElement.scrollHeight;

      // Update 2px hairline progress bar directly on GPU compositor
      const maxScroll = Math.max(documentHeight - windowHeight, 1);
      const progress = Math.max(0, Math.min(1, scrollY / maxScroll));
      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleX(${progress.toFixed(4)})`;
      }

      if (scrollY < 80) {
        setActiveSection("about");
        return;
      }

      if (scrollY + windowHeight >= documentHeight - 60) {
        setActiveSection("contact");
        return;
      }

      const anchorY = Math.min(windowHeight * 0.35, 280);
      let current = "about";
      let bestTop = -Infinity;

      for (const link of NAV_LINKS) {
        const el = document.getElementById(link.id);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top <= anchorY && rect.top > bestTop) {
          bestTop = rect.top;
          current = link.id;
        }
      }

      setActiveSection((prev) => (prev === current ? prev : current));
    };

    const onScrollOrResize = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(updateScrollState);
    };

    updateScrollState();
    window.addEventListener("scroll", onScrollOrResize, { passive: true });
    window.addEventListener("resize", onScrollOrResize, { passive: true });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScrollOrResize);
      window.removeEventListener("resize", onScrollOrResize);
    };
  }, []);

  // Close mobile menu on Escape
  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileMenuOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileMenuOpen]);

  return (
    <>
      <div
        ref={sentinelRef}
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-0 w-full h-[1px] opacity-0 -z-50"
      />

      <header
        className={`fixed top-0 left-0 right-0 z-50 transition-[background-color,border-color,padding,box-shadow] duration-250 ${
          scrolled
            ? "bg-white/95 backdrop-blur-md border-b border-zinc-200 py-2.5 shadow-2xs"
            : "bg-transparent py-3.5 sm:py-5"
        }`}
      >
        <div className="max-w-6xl mx-auto px-5 sm:px-6 flex items-center justify-between relative">
          {/* Brand */}
          <Link
            href="/"
            className="flex items-center gap-1.5 text-zinc-950 font-bold tracking-[-0.02em] text-sm sm:text-base group rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-950 focus-visible:ring-offset-2"
          >
            <span>alif</span>
            <span className="text-zinc-600 font-medium group-hover:text-zinc-950 transition-colors">
              apriansyah
            </span>
          </Link>

          {/* Desktop Nav: Sliding Active Pill + Glide Hover Indicator (merges cleanly into bar when scrolled) */}
          <nav
            ref={navRef}
            aria-label="Navigasi utama"
            onMouseLeave={() =>
              setHoverPill((prev) => ({ ...prev, visible: false }))
            }
            className={`hidden lg:flex items-center gap-0.5 rounded-full p-1 absolute left-1/2 -translate-x-1/2 transition-[background-color,border-color,box-shadow] duration-250 ${
              scrolled
                ? "bg-transparent border border-transparent shadow-none"
                : "bg-white border border-zinc-200/90 shadow-2xs"
            }`}
          >
            {/* Subtle Hover Glide Pill */}
            <span
              aria-hidden="true"
              style={{
                transform: `translate3d(${hoverPill.left}px, 0, 0)`,
                width: `${hoverPill.width}px`,
                opacity: hoverPill.visible ? 1 : 0,
              }}
              className="pointer-events-none absolute left-0 top-1 bottom-1 rounded-full bg-zinc-100 transition-[transform,width,opacity] duration-220 ease-out motion-reduce:transition-none"
            />

            {/* Primary Sliding Active Pill */}
            <span
              aria-hidden="true"
              style={{
                transform: `translate3d(${activePill.left}px, 0, 0)`,
                width: `${activePill.width}px`,
                opacity: activePill.visible ? 1 : 0,
              }}
              className="pointer-events-none absolute left-0 top-1 bottom-1 rounded-full bg-zinc-950 shadow-xs transition-[transform,width,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
            />

            {NAV_LINKS.map((link) => {
              const isActive = activeSection === link.id;
              return (
                <Link
                  key={link.id}
                  ref={(node) => {
                    linkRefs.current[link.id] = node;
                  }}
                  href={link.href}
                  onClick={() => setActiveSection(link.id)}
                  onMouseEnter={() => {
                    if (isActive) {
                      setHoverPill((prev) => ({ ...prev, visible: false }));
                      return;
                    }
                    const geo = measurePillFor(link.id);
                    if (geo) setHoverPill(geo);
                  }}
                  aria-current={isActive ? "location" : undefined}
                  className={`relative z-10 text-xs font-semibold px-3.5 py-1.5 rounded-full transition-colors duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-950 focus-visible:ring-offset-1 ${
                    isActive
                      ? "text-white"
                      : "text-zinc-700 hover:text-zinc-950"
                  }`}
                >
                  {link.name}
                </Link>
              );
            })}
          </nav>

          {/* Actions */}
          <div className="hidden sm:flex items-center gap-1.5">
            {personalInfo.instagram && (
              <Magnetic strength={0.3}>
                <a
                  href={personalInfo.instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Instagram Profile"
                  className="w-10 h-10 rounded-xl text-zinc-700 hover:text-zinc-950 hover:bg-zinc-100 border border-transparent hover:border-zinc-200 active:scale-95 transition-all duration-150 inline-flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-950"
                >
                  <InstagramIcon className="w-4 h-4" />
                </a>
              </Magnetic>
            )}
            <Magnetic strength={0.3}>
              <a
                href={personalInfo.github}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="GitHub Profile"
                className="w-10 h-10 rounded-xl text-zinc-700 hover:text-zinc-950 hover:bg-zinc-100 border border-transparent hover:border-zinc-200 active:scale-95 transition-all duration-150 inline-flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-950"
              >
                <GithubIcon className="w-4 h-4" />
              </a>
            </Magnetic>
            <Magnetic strength={0.22}>
              <a
                href="#contact"
                className="inline-flex items-center gap-1.5 min-h-[40px] text-xs font-semibold bg-zinc-950 hover:bg-zinc-800 text-white px-4 py-2 rounded-xl transition-all active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-950 focus-visible:ring-offset-2"
              >
                <Mail className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Hubungi Saya</span>
              </a>
            </Magnetic>
          </div>

          {/* Mobile & Tablet Toggle Button */}
          <div className="flex lg:hidden items-center">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-expanded={mobileMenuOpen}
              className="w-11 h-11 rounded-xl text-zinc-700 hover:text-zinc-950 bg-white border border-zinc-200/90 active:scale-95 transition-all inline-flex items-center justify-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-950"
              aria-label={mobileMenuOpen ? "Tutup menu navigasi" : "Buka menu navigasi"}
            >
              {mobileMenuOpen ? (
                <X className="w-5 h-5" aria-hidden="true" />
              ) : (
                <Menu className="w-5 h-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* Hairline 2px Scroll Progress Bar along bottom edge of header */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-x-0 bottom-0 h-[2px] overflow-hidden transition-opacity duration-200 ${
            scrolled ? "opacity-100" : "opacity-0"
          }`}
        >
          <div
            ref={progressBarRef}
            style={{
              transform: "scaleX(0)",
              transformOrigin: "left center",
              willChange: "transform",
            }}
            className="h-full w-full bg-amber-500"
          />
        </div>

        {/* Mobile & Tablet Menu Dropdown */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-b border-zinc-200 bg-white/95 backdrop-blur-md px-4 py-4 space-y-3 animate-filter-card">
            <nav aria-label="Navigasi mobile" className="flex flex-col space-y-1.5">
              {NAV_LINKS.map((link) => {
                const isActive = activeSection === link.id;
                return (
                  <Link
                    key={link.id}
                    href={link.href}
                    onClick={() => {
                      setActiveSection(link.id);
                      setMobileMenuOpen(false);
                    }}
                    aria-current={isActive ? "location" : undefined}
                    className={`min-h-[44px] flex items-center justify-between text-sm font-semibold px-3.5 py-2 rounded-xl transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-950 ${
                      isActive
                        ? "bg-zinc-950 text-white"
                        : "text-zinc-700 hover:text-zinc-950 hover:bg-zinc-100"
                    }`}
                  >
                    <span>{link.name}</span>
                    {isActive && (
                      <span
                        aria-hidden="true"
                        className="w-1.5 h-1.5 rounded-full bg-amber-400"
                      />
                    )}
                  </Link>
                );
              })}
            </nav>
            <div className="pt-3 border-t border-zinc-200 flex items-center justify-between gap-3">
              <a
                href={personalInfo.github}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[44px] inline-flex items-center gap-1.5 text-xs text-zinc-700 hover:text-zinc-950 px-1"
              >
                <GithubIcon className="w-4 h-4" />
                <span>GitHub @Lieff246</span>
                <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
              <a
                href="#contact"
                onClick={() => setMobileMenuOpen(false)}
                className="min-h-[44px] inline-flex items-center gap-1.5 text-xs font-semibold bg-zinc-950 text-white px-4 py-2 rounded-xl"
              >
                <Mail className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Kontak</span>
              </a>
            </div>
          </div>
        )}
      </header>
    </>
  );
}
