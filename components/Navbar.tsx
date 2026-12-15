"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { personalInfo } from "@/data/portfolio";
import { Mail, Menu, X, ArrowUpRight } from "lucide-react";
import { GithubIcon, InstagramIcon } from "@/components/Icons";
import Magnetic from "@/components/Magnetic";

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [activeSection, setActiveSection] = useState<string>("about");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const sentinelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!sentinelRef.current || typeof IntersectionObserver === "undefined") return;

    // High-performance IntersectionObserver replaces heavy window scroll listener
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

  // Precision Scrollspy: mendeteksi section aktif secara deterministik saat scroll naik/turun
  useEffect(() => {
    if (typeof window === "undefined") return;

    const sectionIds = ["about", "projects", "activity", "experience", "skills", "contact"];
    let rafId = 0;

    const updateActiveSection = () => {
      rafId = 0;
      const scrollY = window.scrollY;
      const windowHeight = window.innerHeight;
      const documentHeight = document.documentElement.scrollHeight;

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

      for (const id of sectionIds) {
        const el = document.getElementById(id);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top <= anchorY) {
          current = id;
        }
      }

      setActiveSection((prev) => (prev === current ? prev : current));
    };

    const onScrollOrResize = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(updateActiveSection);
    };

    updateActiveSection();
    window.addEventListener("scroll", onScrollOrResize, { passive: true });
    window.addEventListener("resize", onScrollOrResize, { passive: true });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScrollOrResize);
      window.removeEventListener("resize", onScrollOrResize);
    };
  }, []);

  const navLinks = [
    { name: "About", id: "about", href: "#about" },
    { name: "Projects", id: "projects", href: "#projects" },
    { name: "Activity", id: "activity", href: "#activity" },
    { name: "Experience", id: "experience", href: "#experience" },
    { name: "Skills", id: "skills", href: "#skills" },
    { name: "Contact", id: "contact", href: "#contact" },
  ];

  return (
    <>
      {/* Zero-overhead scroll sentinel for compositor-driven navbar state */}
      <div
        ref={sentinelRef}
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-0 w-full h-[1px] opacity-0 -z-50"
      />

      <header
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-200 ${
          scrolled
            ? "bg-white/90 backdrop-blur-md border-b border-zinc-200 py-3 shadow-xs"
            : "bg-transparent py-3.5 sm:py-5"
        }`}
      >
        <div className="max-w-6xl mx-auto px-5 sm:px-6 flex items-center justify-between relative">
          {/* Brand */}
          <Link
            href="/"
            className="flex items-center gap-2.5 text-zinc-950 font-mono font-bold tracking-tight text-sm sm:text-base group"
          >
            <span>alif</span>
            <span className="text-zinc-400 group-hover:text-zinc-600 transition-colors">
              apriansyah
            </span>
          </Link>

          {/* Desktop Nav: Active Scrollspy Indicator */}
          <nav
            aria-label="Navigasi utama"
            className="hidden lg:flex items-center gap-1 bg-white/85 border border-zinc-200/90 backdrop-blur-md rounded-full p-1.5 shadow-2xs absolute left-1/2 -translate-x-1/2"
          >
            {navLinks.map((link) => {
              const isActive = activeSection === link.id;
              return (
                <Link
                  key={link.name}
                  href={link.href}
                  onClick={() => setActiveSection(link.id)}
                  aria-current={isActive ? "location" : undefined}
                  className={`text-xs font-mono font-semibold px-3 py-1.5 rounded-full transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-950 ${
                    isActive
                      ? "bg-zinc-950 text-white shadow-xs"
                      : "text-zinc-600 hover:text-zinc-950 hover:bg-zinc-100/90"
                  }`}
                >
                  {link.name}
                </Link>
              );
            })}
          </nav>

          {/* Actions */}
          <div className="hidden sm:flex items-center gap-2">
            <Magnetic strength={0.35}>
              <a
                href={personalInfo.instagram}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram Profile"
                className="p-2 rounded-lg text-zinc-600 hover:text-zinc-950 hover:bg-zinc-100 border border-transparent hover:border-zinc-200 active:scale-95 transition-all duration-150 inline-flex items-center justify-center"
              >
                <InstagramIcon className="w-4 h-4" />
              </a>
            </Magnetic>
            <Magnetic strength={0.35}>
              <a
                href={personalInfo.github}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="GitHub Profile"
                className="p-2 rounded-lg text-zinc-600 hover:text-zinc-950 hover:bg-zinc-100 border border-transparent hover:border-zinc-200 active:scale-95 transition-all duration-150 inline-flex items-center justify-center"
              >
                <GithubIcon className="w-4 h-4" />
              </a>
            </Magnetic>
            <Magnetic strength={0.25}>
              <a
                href="#contact"
                className="inline-flex items-center gap-1.5 text-xs font-semibold bg-zinc-950 hover:bg-zinc-800 text-white px-3.5 py-1.5 rounded-lg transition-all shadow-xs hover:shadow active:scale-95"
              >
                <Mail className="w-3.5 h-3.5" />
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
              className="w-11 h-11 rounded-xl text-zinc-700 hover:text-zinc-950 bg-white border border-zinc-200/90 shadow-2xs active:scale-95 transition-all inline-flex items-center justify-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-950"
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? (
                <X className="w-5 h-5" aria-hidden="true" />
              ) : (
                <Menu className="w-5 h-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile & Tablet Menu Dropdown */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-b border-zinc-200 bg-white/95 backdrop-blur-md px-4 py-4 space-y-3">
            <nav aria-label="Navigasi mobile" className="flex flex-col space-y-1.5">
              {navLinks.map((link) => {
                const isActive = activeSection === link.id;
                return (
                  <Link
                    key={link.name}
                    href={link.href}
                    onClick={() => {
                      setActiveSection(link.id);
                      setMobileMenuOpen(false);
                    }}
                    aria-current={isActive ? "location" : undefined}
                    className={`min-h-[44px] flex items-center text-xs font-mono font-semibold px-3.5 py-2 rounded-xl transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-950 ${
                      isActive
                        ? "bg-zinc-950 text-white shadow-xs"
                        : "text-zinc-700 hover:text-zinc-950 hover:bg-zinc-100"
                    }`}
                  >
                    {link.name}
                  </Link>
                );
              })}
            </nav>
            <div className="pt-3 border-t border-zinc-200 flex items-center justify-between gap-3">
              <a
                href={personalInfo.github}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs text-zinc-600 hover:text-zinc-950"
              >
                <GithubIcon className="w-4 h-4" />
                <span>GitHub @Lieff246</span>
                <ArrowUpRight className="w-3 h-3" />
              </a>
              <a
                href="#contact"
                onClick={() => setMobileMenuOpen(false)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold bg-zinc-950 text-white px-3 py-1.5 rounded-lg"
              >
                <Mail className="w-3.5 h-3.5" />
                <span>Kontak</span>
              </a>
            </div>
          </div>
        )}
      </header>
    </>
  );
}
