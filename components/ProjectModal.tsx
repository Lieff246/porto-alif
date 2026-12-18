"use client";

import Image from "next/image";
import { Project, ProjectGalleryItem } from "@/types/portfolio";
import {
  X,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  QrCode,
} from "lucide-react";
import { GithubIcon } from "@/components/Icons";
import Magnetic from "@/components/Magnetic";
import { useEffect, useState, useCallback, useMemo, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";

const emptySubscribe = () => () => {};

interface ProjectModalProps {
  project: Project | null;
  onClose: () => void;
}

interface ZoomImageState {
  src: string;
  alt: string;
  caption?: string;
  isQr?: boolean;
}

export default function ProjectModal({ project, onClose }: ProjectModalProps) {
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const [prevProject, setPrevProject] = useState<Project | null>(project);
  const [activeProject, setActiveProject] = useState<Project | null>(project);
  const [isClosing, setIsClosing] = useState(false);
  const [slideIndex, setSlideIndex] = useState(0);
  const [zoomImage, setZoomImage] = useState<ZoomImageState | null>(null);

  if (project !== prevProject) {
    setPrevProject(project);
    if (project) {
      setActiveProject(project);
      setSlideIndex(0);
      setZoomImage(null);
      setIsClosing(false);
    }
  }

  // Lock body scroll while modal is open
  useEffect(() => {
    if (!activeProject) return;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, [activeProject]);

  const mediaItems = useMemo<ProjectGalleryItem[]>(() => {
    if (!activeProject) return [];
    if (activeProject.gallery && activeProject.gallery.length > 0) {
      return activeProject.gallery;
    }
    if (activeProject.image) {
      return [
        {
          src: activeProject.image,
          caption: activeProject.title,
          fit: activeProject.imageFit ?? "cover",
        },
      ];
    }
    return [];
  }, [activeProject]);

  const safeIndex = mediaItems.length > 0 ? Math.min(slideIndex, mediaItems.length - 1) : 0;
  const currentMedia = mediaItems[safeIndex];

  const handlePrevSlide = useCallback(() => {
    if (mediaItems.length <= 1) return;
    setSlideIndex((prev) => (prev - 1 + mediaItems.length) % mediaItems.length);
  }, [mediaItems.length]);

  const handleNextSlide = useCallback(() => {
    if (mediaItems.length <= 1) return;
    setSlideIndex((prev) => (prev + 1) % mediaItems.length);
  }, [mediaItems.length]);

  const handleClose = useCallback(() => {
    if (isClosing) return;
    setIsClosing(true);
    setTimeout(() => {
      setActiveProject(null);
      setZoomImage(null);
      setIsClosing(false);
      onClose();
    }, 200);
  }, [isClosing, onClose]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!activeProject || isClosing) return;
      if (e.key === "Escape") {
        if (zoomImage) {
          setZoomImage(null);
        } else {
          handleClose();
        }
      } else if (!zoomImage && mediaItems.length > 1) {
        if (e.key === "ArrowLeft") {
          handlePrevSlide();
        } else if (e.key === "ArrowRight") {
          handleNextSlide();
        }
      }
    };
    if (activeProject) {
      window.addEventListener("keydown", handleKeyDown);
    }
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [activeProject, isClosing, zoomImage, mediaItems.length, handleClose, handlePrevSlide, handleNextSlide]);

  if (!mounted || !activeProject) return null;

  return createPortal(
    <>
      <div
        onClick={handleClose}
        className={`fixed inset-0 z-[9999] flex items-center justify-center p-4 sm:p-6 bg-zinc-950/65 backdrop-blur-md cursor-pointer ${
          isClosing ? "modal-backdrop-out" : "modal-backdrop-in"
        }`}
      >
        <div
          data-lenis-prevent
          className={`relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl bg-white border border-zinc-200/90 shadow-2xl p-6 sm:p-8 cursor-default ${
            isClosing ? "modal-dialog-out" : "modal-dialog-in"
          }`}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Floating Close Button */}
          <div className="absolute top-4 right-4 z-30">
            <Magnetic strength={0.35}>
              <button
                type="button"
                onClick={handleClose}
                className="w-11 h-11 rounded-full text-zinc-600 hover:text-zinc-950 hover:bg-zinc-100 active:scale-90 transition-all cursor-pointer inline-flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-950"
                aria-label="Tutup modal"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </Magnetic>
          </div>

          {/* Header */}
          <div className="pr-12">
            <div className="flex flex-wrap items-center gap-2 mb-2.5">
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-md bg-zinc-100 text-zinc-800 border border-zinc-200/80">
                {activeProject.category}
              </span>
              <span className="text-xs text-zinc-400" aria-hidden="true">·</span>
              <span className="text-xs font-mono text-zinc-600 tabular-nums">{activeProject.period}</span>
              {mediaItems.length > 1 && (
                <>
                  <span className="text-xs text-zinc-400" aria-hidden="true">·</span>
                  <span className="text-xs text-zinc-600">
                    {mediaItems.length} media
                  </span>
                </>
              )}
            </div>

            <h3 className="text-2xl sm:text-3xl font-bold text-zinc-950 tracking-[-0.025em] leading-tight">
              {activeProject.title}
            </h3>

            <p className="text-xs sm:text-sm text-zinc-600 font-medium mt-1.5">
              {activeProject.role}
            </p>
          </div>

          {/* Interactive Gallery & Zoomable Preview */}
          {currentMedia && (
            <div className="mt-5 space-y-2.5">
              <div
                className={`group/media relative w-full aspect-video rounded-xl overflow-hidden border border-zinc-200/80 shadow-xs ${
                  currentMedia.fit === "contain"
                    ? "bg-zinc-100/90 technical-grid-bg"
                    : "bg-zinc-50"
                }`}
              >
                <button
                  type="button"
                  onClick={() =>
                    setZoomImage({
                      src: currentMedia.src,
                      alt: currentMedia.caption || activeProject.title,
                      caption: currentMedia.caption,
                    })
                  }
                  className="relative block w-full h-full cursor-zoom-in focus:outline-none"
                  aria-label="Perbesar gambar"
                >
                  <Image
                    key={currentMedia.src}
                    src={currentMedia.src}
                    alt={currentMedia.caption || activeProject.title}
                    fill
                    sizes="(max-width: 768px) 100vw, 720px"
                    className={`transition-transform duration-300 ${
                      currentMedia.fit === "contain"
                        ? "object-contain p-3 group-hover/media:scale-[1.02]"
                        : "object-cover object-center group-hover/media:scale-[1.02]"
                    }`}
                  />
                </button>

                {/* Top-right Zoom Pill */}
                <button
                  type="button"
                  onClick={() =>
                    setZoomImage({
                      src: currentMedia.src,
                      alt: currentMedia.caption || activeProject.title,
                      caption: currentMedia.caption,
                    })
                  }
                  className="absolute top-3 right-3 z-20 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-950/80 hover:bg-zinc-950 text-white text-xs font-medium backdrop-blur-md transition-all cursor-pointer active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                  aria-label="Perbesar tampilan gambar"
                >
                  <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Perbesar</span>
                </button>

                {/* Slide Counter */}
                {mediaItems.length > 1 && (
                  <div className="absolute top-3 left-3 z-20 px-2.5 py-1 rounded-lg bg-zinc-950/80 text-white text-[11px] font-mono tabular-nums backdrop-blur-md pointer-events-none">
                    {safeIndex + 1} / {mediaItems.length}
                  </div>
                )}

                {/* Prev / Next Navigation Arrows */}
                {mediaItems.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handlePrevSlide();
                      }}
                      className="absolute left-3 top-1/2 -translate-y-1/2 z-20 p-2 rounded-full bg-white/90 hover:bg-white text-zinc-900 border border-zinc-200/90 shadow-md transition-all cursor-pointer active:scale-90"
                      aria-label="Gambar sebelumnya"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleNextSlide();
                      }}
                      className="absolute right-3 top-1/2 -translate-y-1/2 z-20 p-2 rounded-full bg-white/90 hover:bg-white text-zinc-900 border border-zinc-200/90 shadow-md transition-all cursor-pointer active:scale-90"
                      aria-label="Gambar berikutnya"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </>
                )}
              </div>

              {/* Caption + Thumbnails */}
              {(currentMedia.caption || mediaItems.length > 1) && (
                <div className="flex flex-col gap-2">
                  {currentMedia.caption && currentMedia.caption !== activeProject.title && (
                    <p className="text-xs text-zinc-600 flex items-center justify-between gap-2">
                      <span>{currentMedia.caption}</span>
                      <span className="text-zinc-500 shrink-0">Klik gambar untuk perbesar</span>
                    </p>
                  )}

                  {mediaItems.length > 1 && (
                    <div className="flex items-center gap-2 overflow-x-auto pb-1">
                      {mediaItems.map((item, idx) => {
                        const isActive = idx === safeIndex;
                        return (
                          <button
                            key={`${item.src}-${idx}`}
                            type="button"
                            onClick={() => setSlideIndex(idx)}
                            className={`relative h-14 w-20 shrink-0 rounded-lg overflow-hidden border transition-all cursor-pointer ${
                              isActive
                                ? "border-zinc-950 ring-2 ring-zinc-950/15 scale-[1.02]"
                                : "border-zinc-200 opacity-65 hover:opacity-100"
                            } ${item.fit === "contain" ? "bg-zinc-100" : "bg-zinc-50"}`}
                            aria-label={item.caption || `Foto ${idx + 1}`}
                          >
                            <Image
                              src={item.src}
                              alt={item.caption || `Thumbnail ${idx + 1}`}
                              fill
                              sizes="80px"
                              className={item.fit === "contain" ? "object-contain p-1" : "object-cover"}
                            />
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Dedicated Scannable QR Code Card (optional per project, e.g., ROA-AR) */}
          {activeProject.qrCode && (
            <div className="mt-5 p-4 rounded-2xl border border-zinc-200/90 bg-zinc-50/70 flex flex-col sm:flex-row items-center gap-4">
              <button
                type="button"
                onClick={() =>
                  setZoomImage({
                    src: activeProject.qrCode!.image,
                    alt: activeProject.qrCode!.label,
                    caption: activeProject.qrCode!.description || activeProject.qrCode!.label,
                    isQr: true,
                  })
                }
                className="group/qr relative w-28 h-28 shrink-0 rounded-xl bg-white border border-zinc-200 p-2 shadow-2xs cursor-zoom-in overflow-hidden hover:border-zinc-400 transition-colors"
                aria-label="Perbesar QR Code untuk dipindai"
              >
                <Image
                  src={activeProject.qrCode.image}
                  alt={activeProject.qrCode.label}
                  fill
                  sizes="112px"
                  className="object-contain p-2"
                />
                <span className="absolute inset-x-1.5 bottom-1.5 py-0.5 rounded bg-zinc-950/85 text-white text-[10px] font-medium opacity-0 group-hover/qr:opacity-100 transition-opacity">
                  Perbesar QR
                </span>
              </button>

              <div className="flex-1 text-center sm:text-left">
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-900">
                  <QrCode className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{activeProject.qrCode.label}</span>
                </div>
                {activeProject.qrCode.description && (
                  <p className="text-xs text-zinc-600 mt-1 leading-relaxed">
                    {activeProject.qrCode.description}
                  </p>
                )}
                <div className="mt-2.5 flex flex-wrap items-center justify-center sm:justify-start gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setZoomImage({
                        src: activeProject.qrCode!.image,
                        alt: activeProject.qrCode!.label,
                        caption: activeProject.qrCode!.description || activeProject.qrCode!.label,
                        isQr: true,
                      })
                    }
                    className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-zinc-950 hover:bg-zinc-800 text-white text-xs font-semibold transition-all cursor-pointer active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-950 focus-visible:ring-offset-2"
                  >
                    <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Buka Layar Penuh</span>
                  </button>
                  {activeProject.qrCode.url && (
                    <a
                      href={activeProject.qrCode.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white hover:bg-zinc-100 text-zinc-800 border border-zinc-200 text-xs font-semibold transition-all active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-950 focus-visible:ring-offset-2"
                    >
                      <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Buka Tautan</span>
                    </a>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Tagline / Subtitle */}
          {activeProject.tagline && (
            <p className="mt-4 text-xs sm:text-sm text-zinc-600 font-medium italic border-l-2 border-zinc-300 pl-3 py-0.5">
              {activeProject.tagline}
            </p>
          )}

          {/* Main Body */}
          <div className="mt-6 pt-6 border-t border-zinc-100 space-y-6">
            {/* Story / Full Description */}
            <div>
              <h4 className="text-xs font-semibold text-zinc-600 mb-2">
                Konteks &amp; Implementasi
              </h4>
              <p className="text-sm sm:text-base text-zinc-700 leading-relaxed">
                {activeProject.fullDescription}
              </p>
            </div>

            {/* Highlights */}
            {activeProject.highlights && activeProject.highlights.length > 0 && (
              <div>
                <h4 className="text-xs font-semibold text-zinc-600 mb-3">
                  Hal Utama yang Dikerjakan
                </h4>
                <ul className="space-y-2">
                  {activeProject.highlights.map((h, i) => (
                    <li
                      key={i}
                      className="flex items-start gap-3 text-xs sm:text-sm text-zinc-700 leading-relaxed"
                    >
                      <span
                        aria-hidden="true"
                        className="w-1.5 h-1.5 rounded-full bg-zinc-400 mt-2 shrink-0"
                      />
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Technologies & Stack */}
            <div>
              <h4 className="text-xs font-semibold text-zinc-600 mb-2.5">
                Teknologi &amp; Alat
              </h4>
              <div className="flex flex-wrap gap-1.5">
                {activeProject.tags.map((tag) => (
                  <span
                    key={tag}
                    className="text-xs font-mono px-2.5 py-1 rounded-md bg-zinc-100 text-zinc-800 border border-zinc-200/70"
                  >
                    {tag}
                  </span>
                ))}
              </div>

              {/* Subtle Tech Breakdown if available */}
              {activeProject.techDetails && (
                <div className="mt-3.5 pt-3.5 border-t border-zinc-100 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-zinc-600">
                  {activeProject.techDetails.frontend && (
                    <div>
                      <span className="text-zinc-600 font-medium">Frontend: </span>
                      <span className="text-zinc-900 font-medium">
                        {activeProject.techDetails.frontend}
                      </span>
                    </div>
                  )}
                  {activeProject.techDetails.backend && (
                    <div>
                      <span className="text-zinc-600 font-medium">Backend: </span>
                      <span className="text-zinc-900 font-medium">
                        {activeProject.techDetails.backend}
                      </span>
                    </div>
                  )}
                  {activeProject.techDetails.database && (
                    <div>
                      <span className="text-zinc-600 font-medium">Database: </span>
                      <span className="text-zinc-900 font-medium">
                        {activeProject.techDetails.database}
                      </span>
                    </div>
                  )}
                  {activeProject.techDetails.hardware && (
                    <div>
                      <span className="text-zinc-600 font-medium">Hardware: </span>
                      <span className="text-zinc-900 font-medium">
                        {activeProject.techDetails.hardware}
                      </span>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Modal Actions */}
          <div className="mt-8 pt-5 border-t border-zinc-200 flex items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              {activeProject.liveUrl && (
                <Magnetic strength={0.25}>
                  <a
                    href={activeProject.liveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-zinc-950 hover:bg-zinc-800 text-white text-xs font-semibold transition-all shadow-xs active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-950 focus-visible:ring-offset-2"
                  >
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Kunjungi Website</span>
                  </a>
                </Magnetic>
              )}
              {activeProject.githubUrl && (
                <Magnetic strength={0.25}>
                  <a
                    href={activeProject.githubUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white hover:bg-zinc-50 text-zinc-900 border border-zinc-200 text-xs font-semibold transition-all shadow-2xs active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-950 focus-visible:ring-offset-2"
                  >
                    <GithubIcon className="w-4 h-4" />
                    <span>Lihat di GitHub</span>
                  </a>
                </Magnetic>
              )}
            </div>
            <Magnetic strength={0.3}>
              <button
                type="button"
                onClick={handleClose}
                className="min-h-[44px] text-xs text-zinc-600 hover:text-zinc-950 font-medium transition-colors ml-auto cursor-pointer px-3 py-2 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-950"
              >
                Tutup <span className="font-mono text-[11px] text-zinc-500">[Esc]</span>
              </button>
            </Magnetic>
          </div>
        </div>
      </div>

      {/* Fullscreen Lightbox Zoom Overlay (uncropped, ideal for posters & QR scanning) */}
      {zoomImage && (
        <div
          onClick={() => setZoomImage(null)}
          className="fixed inset-0 z-[10050] flex flex-col items-center justify-center p-4 sm:p-8 bg-zinc-950/90 backdrop-blur-md cursor-zoom-out modal-backdrop-in"
        >
          <button
            type="button"
            onClick={() => setZoomImage(null)}
            className="absolute top-4 right-4 sm:top-6 sm:right-6 p-2.5 rounded-full bg-white/10 hover:bg-white/20 text-white border border-white/15 transition-all cursor-pointer active:scale-90"
            aria-label="Tutup tampilan penuh"
          >
            <X className="w-5 h-5" />
          </button>

          <div
            onClick={(e) => e.stopPropagation()}
            className={`relative w-full flex items-center justify-center cursor-default ${
              zoomImage.isQr
                ? "max-w-sm aspect-square rounded-3xl bg-white p-6 shadow-2xl"
                : "max-w-5xl h-[80vh]"
            }`}
          >
            <Image
              src={zoomImage.src}
              alt={zoomImage.alt}
              fill
              sizes="100vw"
              className={zoomImage.isQr ? "object-contain p-6" : "object-contain"}
            />
          </div>

          {zoomImage.caption && (
            <p className="mt-4 text-xs sm:text-sm text-zinc-200 text-center max-w-xl">
              {zoomImage.caption}
            </p>
          )}
        </div>
      )}
    </>,
    document.body
  );
}
