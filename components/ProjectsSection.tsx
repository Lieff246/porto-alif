"use client";

import { useState, useRef } from "react";
import Image from "next/image";
import { projects } from "@/data/portfolio";
import { Project } from "@/types/portfolio";
import ProjectCard from "./ProjectCard";
import ProjectModal from "./ProjectModal";
import ScrollReveal from "./ScrollReveal";
import {
  LayoutGrid,
  List,
  ArrowUpRight,
  ExternalLink,
} from "lucide-react";
import { GithubIcon } from "@/components/Icons";

type ViewMode = "grid" | "index";

interface CategoryFilter {
  id: string;
  tabLabel: string;
  filterFn: (p: Project) => boolean;
}

const categories: CategoryFilter[] = [
  {
    id: "all",
    tabLabel: "Semua",
    filterFn: () => true,
  },
  {
    id: "web",
    tabLabel: "Web",
    filterFn: (p) =>
      (p.category === "Web" || p.category.includes("Web") || p.id === "smartstudy-ai") &&
      p.id !== "safe-game-lidm",
  },
  {
    id: "backend",
    tabLabel: "Backend",
    filterFn: (p) =>
      p.category === "Backend" ||
      p.id === "go-notes-api" ||
      p.id === "ewastehub" ||
      p.id === "disdik-pemetaan",
  },
  {
    id: "mobile",
    tabLabel: "Mobile & AR",
    filterFn: (p) =>
      p.category === "Mobile" ||
      p.category.includes("AR") ||
      p.id === "moviex-flutter" ||
      p.id === "distroku-ecommerce" ||
      p.id === "roa-ar",
  },
  {
    id: "ai",
    tabLabel: "AI",
    filterFn: (p) =>
      p.category === "AI" ||
      p.category.includes("AI") ||
      p.id === "sifokus-iot" ||
      p.id === "smartstudy-ai",
  },
  {
    id: "game",
    tabLabel: "Game",
    filterFn: (p) => p.category === "Game" || p.id === "safe-game-lidm",
  },
];

export default function ProjectsSection() {
  const [activeCategoryId, setActiveCategoryId] = useState<string>("all");
  const [viewMode, setViewMode] = useState<ViewMode>("grid");
  const [activeModalProject, setActiveModalProject] = useState<Project | null>(null);

  // Floating preview state for Editorial Index mode (desktop only)
  const [hoveredProject, setHoveredProject] = useState<Project | null>(null);
  const [previewY, setPreviewY] = useState<number>(0);
  const indexListRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number | null>(null);

  const activeCategory =
    categories.find((c) => c.id === activeCategoryId) || categories[0];
  const filteredProjects = projects.filter(activeCategory.filterFn);

  const getCategoryCount = (cat: CategoryFilter) => {
    return projects.filter(cat.filterFn).length;
  };

  const handleIndexMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = indexListRef.current;
    if (!el) return;
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    const clientY = e.clientY;
    if (rafRef.current !== null) return;
    rafRef.current = window.requestAnimationFrame(() => {
      rafRef.current = null;
      const rect = el.getBoundingClientRect();
      const rawY = clientY - rect.top - 84;
      const clampedY = Math.max(0, Math.min(rawY, Math.max(rect.height - 172, 0)));
      setPreviewY(clampedY);
    });
  };

  const handleIndexMouseLeave = () => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    setHoveredProject(null);
  };

  return (
    <section
      id="projects"
      className="py-20 sm:py-28 border-t border-zinc-200/90 relative bg-white"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-zinc-200 pb-6 mb-8">
          <div>
            <h2 className="text-3xl sm:text-4xl font-black tracking-tight text-zinc-950">
              Proyek &amp; Karya Pilihan
            </h2>
            <p className="text-zinc-600 text-xs sm:text-sm mt-1.5 max-w-2xl leading-relaxed">
              Kumpulan proyek nyata dari magang kedinasan, perkuliahan, kompetisi nasional LIDM, hingga eksplorasi mandiri. Beralih antara tampilan galeri kartu atau daftar indeks ringkas.
            </p>
          </div>

          {/* View Mode Switcher: Galeri Kartu vs Daftar Indeks */}
          <div
            role="group"
            aria-label="Pilih tampilan daftar proyek"
            className="inline-flex items-center gap-1 p-1 rounded-xl bg-zinc-100 border border-zinc-200/90 self-start md:self-auto"
          >
            <button
              type="button"
              onClick={() => setViewMode("grid")}
              aria-pressed={viewMode === "grid"}
              className={`min-h-[44px] inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-mono font-semibold transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-950 ${
                viewMode === "grid"
                  ? "bg-zinc-950 text-white shadow-xs"
                  : "text-zinc-700 hover:text-zinc-950"
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Galeri</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode("index")}
              aria-pressed={viewMode === "index"}
              className={`min-h-[44px] inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-mono font-semibold transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-950 ${
                viewMode === "index"
                  ? "bg-zinc-950 text-white shadow-xs"
                  : "text-zinc-700 hover:text-zinc-950"
              }`}
            >
              <List className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Indeks</span>
            </button>
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div
          role="tablist"
          aria-label="Filter kategori proyek"
          className="flex items-center gap-2 overflow-x-auto pb-2 mb-8 -mx-4 px-4 sm:mx-0 sm:px-0 sm:flex-wrap sm:overflow-visible"
        >
          {categories.map((cat) => {
            const isActive = activeCategoryId === cat.id;
            const count = getCategoryCount(cat);

            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  setActiveCategoryId(cat.id);
                  setHoveredProject(null);
                }}
                aria-selected={isActive}
                role="tab"
                className={`whitespace-nowrap min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl border font-mono text-xs font-semibold transition-all duration-150 cursor-pointer active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-950 focus-visible:ring-offset-2 ${
                  isActive
                    ? "bg-zinc-950 text-white border-zinc-950"
                    : "bg-white text-zinc-700 hover:text-zinc-950 hover:border-zinc-400 border-zinc-200/90"
                }`}
              >
                <span>{cat.tabLabel}</span>
                <span
                  className={`text-[11px] font-mono tabular-nums ${
                    isActive ? "text-amber-400" : "text-zinc-500"
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Subtitle Status */}
        <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
          <h3 className="text-sm font-mono font-bold text-zinc-900 tracking-tight flex items-center gap-2">
            <span>{activeCategory.tabLabel}</span>
            <span className="text-xs font-normal text-zinc-600 tabular-nums">
              ({filteredProjects.length} proyek)
            </span>
          </h3>
          <span className="text-xs font-mono text-zinc-600 hidden sm:inline">
            {viewMode === "index"
              ? "Arahkan kursor untuk pratinjau, klik baris untuk dokumentasi lengkap"
              : "Klik kartu untuk membaca dokumentasi dan detail teknis"}
          </span>
        </div>

        {/* Empty State */}
        {filteredProjects.length === 0 ? (
          <div className="rounded-2xl bg-zinc-50 border border-zinc-200 p-8 text-center space-y-3">
            <p className="text-sm font-semibold text-zinc-900">
              Belum ada proyek di kategori {activeCategory.tabLabel}.
            </p>
            <button
              type="button"
              onClick={() => setActiveCategoryId("all")}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-zinc-950 text-white text-xs font-mono font-semibold cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-950 focus-visible:ring-offset-2"
            >
              Tampilkan Semua Proyek
            </button>
          </div>
        ) : viewMode === "grid" ? (
          /* MODE 1: Clean Visual Card Gallery */
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {filteredProjects.map((project, index) => {
              const isFeatured = activeCategoryId === "all" && index === 0;
              return (
                <ScrollReveal
                  key={`${activeCategoryId}-${project.id}`}
                  delay={isFeatured ? 0 : (index % 2) * 70}
                  className={`h-full ${isFeatured ? "md:col-span-2" : "col-span-1"}`}
                >
                  <ProjectCard
                    project={project}
                    featured={isFeatured}
                    onOpenModal={setActiveModalProject}
                  />
                </ScrollReveal>
              );
            })}
          </div>
        ) : (
          /* MODE 2: Interactive Editorial Index List with Floating Image Preview */
          <div
            ref={indexListRef}
            onMouseMove={handleIndexMouseMove}
            onMouseLeave={handleIndexMouseLeave}
            className="relative rounded-2xl border border-zinc-200/90 bg-white overflow-hidden animate-filter-card"
          >
            {/* Table Column Header (desktop) */}
            <div className="hidden md:grid md:grid-cols-[52px_minmax(0,1.6fr)_110px_minmax(0,1fr)_130px_138px] gap-4 px-6 py-3 border-b border-zinc-200 bg-zinc-50/70 text-[11px] font-mono uppercase text-zinc-600 font-semibold">
              <span>No</span>
              <span>Proyek</span>
              <span>Kategori</span>
              <span>Teknologi Utama</span>
              <span>Periode</span>
              <span className="text-right">Aksi</span>
            </div>

            <div className="divide-y divide-zinc-100">
              {filteredProjects.map((project, idx) => {
                const isHovered = hoveredProject?.id === project.id;
                return (
                  <div
                    key={project.id}
                    onMouseEnter={() => setHoveredProject(project)}
                    className={`group grid grid-cols-1 md:grid-cols-[52px_minmax(0,1.6fr)_110px_minmax(0,1fr)_130px_138px] gap-2 md:gap-4 items-center px-5 sm:px-6 py-4 transition-colors ${
                      isHovered ? "bg-zinc-50" : "bg-white hover:bg-zinc-50"
                    }`}
                  >
                    {/* Index Number */}
                    <span className="hidden md:inline font-mono text-xs text-zinc-500 tabular-nums">
                      {String(idx + 1).padStart(2, "0")}
                    </span>

                    {/* Title + Role (Primary Interactive Trigger) */}
                    <div className="min-w-0">
                      <button
                        type="button"
                        onClick={() => setActiveModalProject(project)}
                        onFocus={() => setHoveredProject(project)}
                        className="w-full text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-950 rounded-md"
                      >
                        <div className="flex items-center gap-2">
                          <span className="md:hidden font-mono text-[11px] text-zinc-500 tabular-nums">
                            {String(idx + 1).padStart(2, "0")}
                          </span>
                          <span className="text-sm sm:text-base font-extrabold text-zinc-950 group-hover:text-zinc-700 transition-colors truncate">
                            {project.title}
                          </span>
                        </div>
                        <span className="block text-xs text-zinc-600 truncate mt-0.5">
                          {project.tagline}
                        </span>
                      </button>
                    </div>

                    {/* Category */}
                    <div className="flex items-center gap-2 md:block">
                      <span className="inline-block text-[11px] font-mono font-semibold px-2.5 py-0.5 rounded-md bg-zinc-100 text-zinc-800">
                        {project.category}
                      </span>
                      <span className="md:hidden text-xs font-mono text-zinc-600">
                        {project.period}
                      </span>
                    </div>

                    {/* Top Stack Tags */}
                    <div className="hidden md:flex flex-wrap gap-1.5 min-w-0">
                      {project.tags.slice(0, 2).map((tag) => (
                        <span
                          key={tag}
                          className="text-[11px] font-mono px-2 py-0.5 rounded bg-zinc-100 text-zinc-700 truncate max-w-[115px]"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>

                    {/* Period */}
                    <span className="hidden md:inline text-xs font-mono text-zinc-600 tabular-nums truncate">
                      {project.period}
                    </span>

                    {/* Direct Row Actions */}
                    <div className="flex items-center justify-end gap-1 pt-1 md:pt-0">
                      {project.githubUrl && (
                        <a
                          href={project.githubUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`GitHub ${project.title}`}
                          className="w-11 h-11 rounded-lg text-zinc-600 hover:text-zinc-950 hover:bg-zinc-200/70 inline-flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-950"
                        >
                          <GithubIcon className="w-4 h-4" />
                        </a>
                      )}
                      {project.liveUrl && (
                        <a
                          href={project.liveUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Kunjungi ${project.title}`}
                          className="w-11 h-11 rounded-lg text-zinc-600 hover:text-zinc-950 hover:bg-zinc-200/70 inline-flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-950"
                        >
                          <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => setActiveModalProject(project)}
                        aria-label={`Buka detail ${project.title}`}
                        className="w-11 h-11 rounded-lg text-zinc-700 hover:text-white hover:bg-zinc-950 inline-flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-950"
                      >
                        <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Smooth Floating Screenshot Preview on Desktop Hover (respects imageFit for ROA-AR portrait) */}
            {hoveredProject && hoveredProject.image && (
              <div
                aria-hidden="true"
                style={{
                  transform: `translate3d(0, ${previewY.toFixed(1)}px, 0)`,
                }}
                className="pointer-events-none hidden lg:block absolute top-0 right-24 z-30 w-60 rounded-xl overflow-hidden bg-white border border-zinc-200 shadow-xl transition-transform duration-200 ease-out motion-reduce:transition-none"
              >
                <div
                  className={`relative w-full aspect-[16/10] ${
                    hoveredProject.imageFit === "contain"
                      ? "bg-zinc-100"
                      : "bg-zinc-50"
                  }`}
                >
                  <Image
                    src={hoveredProject.image}
                    alt=""
                    fill
                    sizes="240px"
                    className={
                      hoveredProject.imageFit === "contain"
                        ? "object-contain p-2"
                        : "object-cover object-center"
                    }
                  />
                </div>
                <div className="px-3 py-2 bg-zinc-950 text-white flex items-center justify-between gap-2 text-[10px] font-mono">
                  <span className="truncate font-semibold">
                    {hoveredProject.title.split(":")[0]}
                  </span>
                  <span className="text-amber-400 shrink-0">
                    {hoveredProject.period}
                  </span>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Modal Case Study */}
        <ProjectModal
          project={activeModalProject}
          onClose={() => setActiveModalProject(null)}
        />
      </div>
    </section>
  );
}
