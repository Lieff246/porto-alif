"use client";

import Image from "next/image";
import { Project } from "@/types/portfolio";
import { ArrowUpRight, Images, QrCode } from "lucide-react";
import { GithubIcon } from "@/components/Icons";
import Magnetic from "@/components/Magnetic";

interface ProjectCardProps {
  project: Project;
  onOpenModal: (project: Project) => void;
  featured?: boolean;
}

export default function ProjectCard({
  project,
  onOpenModal,
  featured = false,
}: ProjectCardProps) {
  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const card = e.currentTarget;
    const rect = card.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    card.style.setProperty("--mouse-x", `${x}px`);
    card.style.setProperty("--mouse-y", `${y}px`);
  };

  return (
    <article
      onMouseMove={handleMouseMove}
      className={`group relative flex flex-col justify-between rounded-2xl bg-white border border-zinc-200/90 hover:border-zinc-400/90 hover:shadow-md hover:-translate-y-0.5 transition-all duration-300 overflow-hidden w-full h-full ${
        featured ? "md:col-span-2" : "col-span-1"
      }`}
    >
      {/* Subtle Local Mouse Spotlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-20 opacity-0 group-hover:opacity-100 transition-opacity duration-500 ease-out"
        style={{
          background:
            "radial-gradient(500px circle at var(--mouse-x, 0) var(--mouse-y, 0), rgba(24, 24, 27, 0.035), transparent 70%)",
        }}
      />

      <div>
        {/* Visual Preview (native button for keyboard accessibility) */}
        {project.image ? (
          <button
            type="button"
            onClick={() => onOpenModal(project)}
            aria-label={`Buka detail proyek ${project.title}`}
            className={`relative block w-full overflow-hidden cursor-pointer border-b border-zinc-100 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-zinc-950 ${
              project.imageFit === "contain"
                ? "bg-zinc-100/85"
                : "bg-zinc-100"
            } ${featured ? "h-64 sm:h-80 md:h-96" : "h-56 sm:h-64"}`}
          >
            <Image
              src={project.image}
              alt={project.title}
              fill
              sizes={
                featured
                  ? "(max-width: 768px) 100vw, 1200px"
                  : "(max-width: 768px) 100vw, 600px"
              }
              className={`transition-transform duration-500 ease-out group-hover:scale-[1.03] ${
                project.imageFit === "contain"
                  ? "object-contain p-3"
                  : "object-cover object-center"
              }`}
            />

            {/* Bottom contrast gradient for period tag */}
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-white/85 via-transparent to-black/15 opacity-75 group-hover:opacity-45 transition-opacity duration-300 pointer-events-none"
            />

            {/* Top Functional Badges Only (no decorative pulsing dots) */}
            <div className="absolute top-4 left-4 flex flex-wrap items-center gap-2 z-20 pointer-events-none">
              <span className="text-[11px] font-mono font-bold px-3 py-1 rounded-lg bg-zinc-950/90 text-white">
                {project.category}
              </span>
              {project.gallery && project.gallery.length > 1 && (
                <span className="inline-flex items-center gap-1 text-[10px] font-mono font-semibold px-2.5 py-1 rounded-lg bg-white/95 text-zinc-900 border border-zinc-200/80">
                  <Images className="w-3 h-3" aria-hidden="true" />
                  <span>{project.gallery.length} Foto</span>
                </span>
              )}
              {project.qrCode && (
                <span className="inline-flex items-center gap-1 text-[10px] font-mono font-semibold px-2.5 py-1 rounded-lg bg-white/95 text-zinc-900 border border-zinc-200/80">
                  <QrCode className="w-3 h-3" aria-hidden="true" />
                  <span>QR</span>
                </span>
              )}
            </div>

            <span className="absolute bottom-3 right-3 text-xs font-mono font-bold text-zinc-900 bg-white/95 px-2.5 py-1 rounded-md border border-zinc-200/70 z-20 pointer-events-none">
              {project.period}
            </span>
          </button>
        ) : (
          <div className="p-7 pb-0 flex items-center justify-between">
            <span className="text-xs font-mono px-3 py-1 rounded-lg bg-zinc-100 text-zinc-800 border border-zinc-200 font-bold">
              {project.category}
            </span>
            <span className="text-xs font-mono text-zinc-600 font-bold">
              {project.period}
            </span>
          </div>
        )}

        {/* Content Body */}
        <div className="p-6 sm:p-7 relative z-20">
          <p className="text-xs font-mono text-zinc-600 font-semibold mb-1.5">
            {project.role}
          </p>

          <h3 className="text-xl sm:text-2xl font-black text-zinc-950 tracking-tight">
            <button
              type="button"
              onClick={() => onOpenModal(project)}
              className="w-full text-left flex items-center justify-between gap-2 group-hover:text-zinc-700 transition-colors duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-950 rounded-md"
            >
              <span>{project.title}</span>
              <ArrowUpRight
                className="w-5 h-5 text-zinc-500 group-hover:text-zinc-950 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform duration-200 shrink-0"
                aria-hidden="true"
              />
            </button>
          </h3>

          <p className="text-xs sm:text-sm text-zinc-600 mt-2.5 leading-relaxed">
            {project.description}
          </p>
        </div>
      </div>

      {/* Footer / Stack Tags & Actions */}
      <div className="p-6 sm:p-7 pt-0 relative z-20">
        <div className="pt-4 border-t border-zinc-100 flex flex-wrap items-center justify-between gap-3">
          {/* Tech Badges */}
          <div className="flex flex-wrap gap-1.5">
            {project.tags.slice(0, 4).map((tag) => (
              <span
                key={tag}
                className="text-[11px] font-mono px-2.5 py-0.5 rounded-md bg-zinc-100 text-zinc-700 font-medium"
              >
                {tag}
              </span>
            ))}
            {project.tags.length > 4 && (
              <span className="text-[11px] font-mono px-2 py-0.5 rounded-md bg-zinc-100 text-zinc-600">
                +{project.tags.length - 4}
              </span>
            )}
          </div>

          {/* Actions (44px accessible tap targets) */}
          <div className="flex items-center gap-2">
            {project.githubUrl && (
              <Magnetic strength={0.2}>
                <a
                  href={project.githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Repositori GitHub ${project.title}`}
                  className="w-11 h-11 rounded-xl text-zinc-700 hover:text-zinc-950 hover:bg-zinc-100 border border-transparent hover:border-zinc-200 active:scale-95 transition-all inline-flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-950"
                >
                  <GithubIcon className="w-4 h-4" />
                </a>
              </Magnetic>
            )}

            <Magnetic strength={0.2}>
              <button
                type="button"
                onClick={() => onOpenModal(project)}
                className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-mono font-bold text-zinc-950 bg-zinc-100 hover:bg-zinc-950 hover:text-white active:scale-95 transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-950 focus-visible:ring-offset-2"
                aria-label={`Lihat detail proyek ${project.title}`}
              >
                <span>Lihat Detail</span>
              </button>
            </Magnetic>
          </div>
        </div>
      </div>
    </article>
  );
}
