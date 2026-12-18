"use client";

import { useMemo, useState, useCallback } from "react";
import { projects, experiences } from "@/data/portfolio";
import { Project } from "@/types/portfolio";
import CountUp from "@/components/CountUp";
import ProjectModal from "@/components/ProjectModal";
import { ArrowUpRight, ChevronLeft, ChevronRight, X } from "lucide-react";

interface MilestoneItem {
  id: string;
  title: string;
  shortTitle: string;
  subtitle: string;
  summary: string;
  kind: "project" | "experience";
  category: string;
  period: string;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  href: string;
  projectRef?: Project;
  experienceId?: string;
}

interface CalendarCell {
  date: string;
  inYear: boolean;
  w: number;
  d: number;
  activeCount: number;
  level: 0 | 1 | 2 | 3 | 4;
  milestone?: MilestoneItem;
}

const MONTH_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
] as const;

const MONTH_LONG = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
] as const;

const YEARS = [2026, 2025, 2024] as const;

// Verified real date ranges by item id (fallback if portfolio.ts entry omits startDate/endDate)
const REAL_DATE_RANGES: Record<
  string,
  { start: string; end: string; period: string }
> = {
  "disdik-pemetaan": { start: "2026-08-01", end: "2026-12-15", period: "Agu - Des 2026" },
  ewastehub: { start: "2026-04-01", end: "2026-05-31", period: "Apr - Mei 2026" },
  "sifokus-iot": { start: "2025-08-01", end: "2025-11-30", period: "Agu - Nov 2025" },
  "smartstudy-ai": { start: "2026-05-01", end: "2026-05-31", period: "Mei 2026" },
  "go-notes-api": { start: "2025-12-01", end: "2025-12-31", period: "Des 2025" },
  "moviex-flutter": { start: "2026-05-01", end: "2026-05-31", period: "Mei 2026" },
  "distroku-ecommerce": { start: "2026-04-01", end: "2026-05-31", period: "Apr - Mei 2026" },
  "kuliner-nusantara": { start: "2024-12-01", end: "2025-06-30", period: "Des 2024 - Jun 2025" },
  "nongkis-palu": { start: "2025-11-01", end: "2025-12-31", period: "Nov - Des 2025" },
  "safe-game-lidm": { start: "2026-06-01", end: "2026-10-31", period: "Jun - Okt 2026" },
  "roa-ar": { start: "2026-10-01", end: "2026-12-15", period: "Okt 2026 - Sekarang" },
  "wakedai-kasir": { start: "2026-11-01", end: "2026-12-15", period: "Nov - Des 2026" },
  "magang-dispen": { start: "2026-07-27", end: "2026-11-27", period: "27 Jul - 27 Nov 2026" },
  "mentor-be": { start: "2026-09-01", end: "2026-12-15", period: "Sep 2026 - Sekarang" },
  "hmti-penalaran": { start: "2026-01-01", end: "2026-12-31", period: "Jan - Des 2026" },
  "lidm-2026-safe": { start: "2026-06-01", end: "2026-11-30", period: "Jun - Nov 2026" },
  "asisten-lab": { start: "2026-08-01", end: "2026-11-30", period: "Agu - Nov 2026" },
  "mentor-pt": { start: "2025-12-01", end: "2026-05-31", period: "Des 2025 - Mei 2026" },
  "hammercode-backend": { start: "2025-09-01", end: "2025-12-31", period: "Sep - Des 2025" },
  "lead-lidm": { start: "2025-08-01", end: "2025-11-30", period: "Agu - Nov 2025" },
  "peserta-pt-soyuz": { start: "2024-12-01", end: "2025-06-30", period: "Des 2024 - Jun 2025" },
};

// Concise, natural Indonesian short labels so pills never truncate awkwardly mid-word
const SHORT_LABELS: Record<string, string> = {
  "disdik-pemetaan": "Portal Pemetaan Disdik",
  ewastehub: "E-Waste Hub",
  "sifokus-iot": "SIFOKUS IoT",
  "smartstudy-ai": "SmartStudy AI",
  "go-notes-api": "Go Notes API",
  "moviex-flutter": "MOVIEX Flutter",
  "distroku-ecommerce": "DistroKu Mobile",
  "kuliner-nusantara": "Kuliner Nusantara",
  "nongkis-palu": "NONGKIS Palu",
  "safe-game-lidm": "S.A.F.E Roblox",
  "roa-ar": "ROA-AR",
  "wakedai-kasir": "Wakedai Coffe POS",
  "magang-dispen": "Magang Disdik Sulteng",
  "mentor-be": "Mentor Backend Hammercode",
  "hmti-penalaran": "PJ Penalaran HMTI Untad",
  "lidm-2026-safe": "Tim LIDM 2026",
  "asisten-lab": "Asisten Lab Komputer",
  "mentor-pt": "Mentor Web PT Orion",
  "hammercode-backend": "Kelas Backend Hammercode",
  "lead-lidm": "Ketua Tim SIFOKUS",
  "peserta-pt-soyuz": "Peserta PT Batch Soyuz",
};

function getShortLabel(id: string, fallback: string): string {
  if (SHORT_LABELS[id]) return SHORT_LABELS[id];
  const base = fallback.split(":")[0].split("·")[0].split("(")[0].trim();
  return base.length <= 26 ? base : `${base.slice(0, 25).trim()}...`;
}

function formatIndoDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  if (!y || !m || !d) return iso;
  return `${d} ${MONTH_LONG[m - 1]} ${y}`;
}

function resolveDateRange(
  id: string,
  period: string,
  startDate?: string,
  endDate?: string
): { start: string; end: string; period: string } {
  if (startDate && endDate) {
    return { start: startDate, end: endDate, period };
  }
  const known = REAL_DATE_RANGES[id];
  if (known) {
    return known;
  }
  const years = period.match(/\d{4}/g);
  const startYear = years ? Number(years[0]) : 2026;
  const endYear = years ? Number(years[years.length - 1]) : startYear;
  return {
    start: `${startYear}-01-01`,
    end: `${endYear}-12-31`,
    period,
  };
}

function dateLevel(activeCount: number): 0 | 1 | 2 | 3 | 4 {
  if (activeCount <= 0) return 0;
  if (activeCount === 1) return 1;
  if (activeCount === 2) return 2;
  if (activeCount <= 4) return 3;
  return 4;
}

function addDaysIso(iso: string, deltaDays: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(
    2,
    "0"
  )}-${String(dt.getUTCDate()).padStart(2, "0")}`;
}

function buildRealYearCalendar(year: number, milestones: MilestoneItem[]) {
  const yearStart = `${year}-01-01`;
  const yearEnd = `${year}-12-31`;

  const activeInYear = milestones
    .filter((m) => m.startDate <= yearEnd && m.endDate >= yearStart)
    .sort((a, b) => a.startDate.localeCompare(b.startDate));

  const milestoneByDate = new Map<string, MilestoneItem>();

  activeInYear.forEach((item) => {
    const baseAnchor = item.startDate < yearStart ? yearStart : item.startDate;
    let candidate = baseAnchor;
    let step = 0;
    while (milestoneByDate.has(candidate) && step < 28) {
      step++;
      candidate = addDaysIso(baseAnchor, step * 6);
      if (candidate > yearEnd || candidate.slice(0, 7) !== baseAnchor.slice(0, 7)) {
        candidate = addDaysIso(baseAnchor, step);
      }
      if (candidate > yearEnd) {
        candidate = addDaysIso(yearEnd, -step);
      }
    }
    milestoneByDate.set(candidate, item);
  });

  const jan1 = new Date(Date.UTC(year, 0, 1));
  const dec31 = new Date(Date.UTC(year, 11, 31));
  const start = new Date(jan1);
  start.setUTCDate(start.getUTCDate() - start.getUTCDay());
  const end = new Date(dec31);
  end.setUTCDate(end.getUTCDate() + (6 - end.getUTCDay()));

  const weeks: CalendarCell[][] = [];
  const monthLabels: { weekIndex: number; label: string }[] = [];
  const coordMap = new Map<string, { w: number; d: number }>();
  const spanWeekBounds = new Map<string, { minW: number; maxW: number }>();
  const seenMonths = new Set<number>();

  const cursor = new Date(start);
  let wIdx = 0;

  while (cursor <= end) {
    const col: CalendarCell[] = [];
    for (let dIdx = 0; dIdx < 7; dIdx++) {
      const y = cursor.getUTCFullYear();
      const m = cursor.getUTCMonth();
      const day = cursor.getUTCDate();
      const iso = `${y}-${String(m + 1).padStart(2, "0")}-${String(day).padStart(
        2,
        "0"
      )}`;
      const inYear = y === year;

      if (inYear && day <= 7 && !seenMonths.has(m)) {
        seenMonths.add(m);
        monthLabels.push({ weekIndex: wIdx, label: MONTH_SHORT[m] });
      }

      if (!inYear) {
        col.push({
          date: iso,
          inYear: false,
          w: wIdx,
          d: dIdx,
          activeCount: 0,
          level: 0,
        });
      } else {
        let activeCount = 0;
        for (const item of activeInYear) {
          if (iso >= item.startDate && iso <= item.endDate) {
            activeCount++;
            const existing = spanWeekBounds.get(item.id);
            if (!existing) {
              spanWeekBounds.set(item.id, { minW: wIdx, maxW: wIdx });
            } else {
              if (wIdx < existing.minW) existing.minW = wIdx;
              if (wIdx > existing.maxW) existing.maxW = wIdx;
            }
          }
        }
        const milestone = milestoneByDate.get(iso);
        if (milestone) {
          coordMap.set(milestone.id, { w: wIdx, d: dIdx });
        }

        col.push({
          date: iso,
          inYear: true,
          w: wIdx,
          d: dIdx,
          activeCount,
          level: dateLevel(activeCount),
          milestone,
        });
      }

      cursor.setUTCDate(cursor.getUTCDate() + 1);
    }
    weeks.push(col);
    wIdx++;
  }

  return {
    weeks,
    monthLabels,
    yearMilestones: activeInYear,
    coordMap,
    spanWeekBounds,
  };
}

export default function ActivityHeatmap() {
  const [selectedYear, setSelectedYear] = useState<number>(2026);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [spotlightId, setSpotlightId] = useState<string | null>(null);
  const [waveTick, setWaveTick] = useState<number>(0);
  const [inspectedDay, setInspectedDay] = useState<CalendarCell | null>(null);
  const [modalProject, setModalProject] = useState<Project | null>(null);

  const allMilestones = useMemo<MilestoneItem[]>(() => {
    const projectItems: MilestoneItem[] = projects.map((p) => {
      const range = resolveDateRange(p.id, p.period, p.startDate, p.endDate);
      return {
        id: `proj-${p.id}`,
        title: p.title,
        shortTitle: getShortLabel(p.id, p.title),
        subtitle: p.role,
        summary: p.description,
        kind: "project",
        category: p.category,
        period: range.period,
        startDate: range.start,
        endDate: range.end,
        href: "#projects",
        projectRef: p,
      };
    });

    const experienceItems: MilestoneItem[] = experiences.map((e) => {
      const range = resolveDateRange(e.id, e.period, e.startDate, e.endDate);
      return {
        id: `exp-${e.id}`,
        title: e.role,
        shortTitle: getShortLabel(e.id, e.role),
        subtitle: e.organization,
        summary: e.description,
        kind: "experience",
        category: e.category,
        period: range.period,
        startDate: range.start,
        endDate: range.end,
        href: "#experience",
        experienceId: e.id,
      };
    });

    return [...projectItems, ...experienceItems];
  }, []);

  const { weeks, monthLabels, yearMilestones, coordMap, spanWeekBounds } = useMemo(
    () => buildRealYearCalendar(selectedYear, allMilestones),
    [selectedYear, allMilestones]
  );

  const activeIndex = useMemo(() => {
    if (yearMilestones.length === 0) return -1;
    if (selectedId) {
      const idx = yearMilestones.findIndex((m) => m.id === selectedId);
      if (idx !== -1) return idx;
    }
    return 0;
  }, [selectedId, yearMilestones]);

  const activeMilestone = activeIndex >= 0 ? yearMilestones[activeIndex] : null;
  const spotlightMilestone = useMemo(() => {
    if (!spotlightId) return null;
    return yearMilestones.find((m) => m.id === spotlightId) ?? null;
  }, [spotlightId, yearMilestones]);

  const spotlightAnchorCoord = spotlightMilestone
    ? coordMap.get(spotlightMilestone.id) ?? null
    : null;
  const spotlightBounds = spotlightMilestone
    ? spanWeekBounds.get(spotlightMilestone.id) ?? null
    : null;

  const yearProjectCount = yearMilestones.filter((m) => m.kind === "project").length;
  const yearExperienceCount = yearMilestones.filter(
    (m) => m.kind === "experience"
  ).length;

  const handleOpenMilestoneAction = useCallback((milestone: MilestoneItem) => {
    if (milestone.projectRef) {
      setModalProject(milestone.projectRef);
      return;
    }
    if (milestone.experienceId) {
      window.dispatchEvent(
        new CustomEvent("selectExperience", {
          detail: { id: milestone.experienceId },
        })
      );
      const target = document.getElementById("experience");
      target?.scrollIntoView({ behavior: "smooth" });
    }
  }, []);

  const handleSelectAndSweep = useCallback(
    (milestone: MilestoneItem, allowToggleOff = false) => {
      setInspectedDay(null);
      if (allowToggleOff && spotlightId === milestone.id) {
        setSpotlightId(null);
        return;
      }
      setSelectedId(milestone.id);
      setSpotlightId(milestone.id);
      setWaveTick((t) => t + 1);
    },
    [spotlightId]
  );

  const handleStep = useCallback(
    (delta: number) => {
      if (yearMilestones.length === 0) return;
      const nextIdx =
        (activeIndex + delta + yearMilestones.length) % yearMilestones.length;
      handleSelectAndSweep(yearMilestones[nextIdx], false);
    },
    [activeIndex, handleSelectAndSweep, yearMilestones]
  );

  const handleGridKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      handleStep(1);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      handleStep(-1);
    } else if (e.key === "Escape" && (spotlightId || inspectedDay)) {
      e.preventDefault();
      setSpotlightId(null);
      setInspectedDay(null);
    }
  };

  const baseToneClass = (level: 0 | 1 | 2 | 3 | 4) => {
    switch (level) {
      case 1:
        return "bg-zinc-200";
      case 2:
        return "bg-zinc-400";
      case 3:
        return "bg-zinc-700";
      case 4:
        return "bg-zinc-950";
      default:
        return "bg-zinc-100";
    }
  };

  if (allMilestones.length === 0) {
    return (
      <section
        id="activity"
        className="py-16 sm:py-24 border-t border-zinc-200/90 bg-zinc-50/50"
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <h2 className="text-3xl sm:text-4xl font-bold tracking-[-0.025em] text-zinc-950">
            Peta Karya &amp; Milestone
          </h2>
          <p className="text-sm text-zinc-600 mt-3">
            Belum ada proyek atau pengalaman yang tercatat di{" "}
            <code className="font-mono text-zinc-800">data/portfolio.ts</code>.
          </p>
        </div>
      </section>
    );
  }

  const totalWeeks = weeks.length;

  return (
    <section
      id="activity"
      className="py-16 sm:py-24 border-t border-zinc-200/90 bg-zinc-50/50 relative"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        {/* Clean Editorial Header (refined weight, human copy, zero mono prose) */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-zinc-200 pb-6 mb-8">
          <div>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-[-0.025em] text-zinc-950">
              Peta Karya &amp; Milestone
            </h2>
            <p className="text-zinc-600 text-sm sm:text-[15px] mt-2 max-w-xl leading-relaxed">
              Sebaran proyek, magang, mentoring, dan kompetisi dari 2024 sampai 2026. Klik titik kuning atau daftar di bawah untuk menyorot durasinya.
            </p>
          </div>

          {/* Year Selector Tabs (mono strictly for 4-digit year numbers) */}
          <div
            role="tablist"
            aria-label="Pilih tahun kalender karya"
            className="inline-flex items-center gap-1.5 self-start md:self-auto"
          >
            {YEARS.map((yr) => {
              const isActive = yr === selectedYear;
              return (
                <button
                  key={yr}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => {
                    setSelectedYear(yr);
                    setSelectedId(null);
                    setSpotlightId(null);
                    setInspectedDay(null);
                  }}
                  className={`min-h-[44px] px-4 py-2 rounded-xl border text-xs font-mono font-medium tabular-nums transition-all active:scale-95 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-950 focus-visible:ring-offset-2 ${
                    isActive
                      ? "bg-zinc-950 text-white border-zinc-950"
                      : "bg-white text-zinc-700 border-zinc-200 hover:border-zinc-400 hover:text-zinc-950"
                  }`}
                >
                  {yr}
                </button>
              );
            })}
          </div>
        </div>

        {/* Main Interactive Calendar Surface */}
        <div className="rounded-2xl bg-white border border-zinc-200/90 overflow-hidden">
          {/* Calm Editorial Summary Bar (sentence-case sans labels, clean tabular numbers) */}
          <div className="grid grid-cols-1 sm:grid-cols-12 divide-y sm:divide-y-0 sm:divide-x divide-zinc-200 border-b border-zinc-200 bg-zinc-50/40">
            <div className="sm:col-span-3 px-5 py-4 sm:px-6">
              <span className="text-xs font-medium text-zinc-600 block">
                Proyek di {selectedYear}
              </span>
              <p className="text-2xl font-bold tracking-tight text-zinc-950 mt-1 tabular-nums">
                <CountUp key={`p-${selectedYear}`} value={yearProjectCount} />
              </p>
            </div>
            <div className="sm:col-span-3 px-5 py-4 sm:px-6">
              <span className="text-xs font-medium text-zinc-600 block">
                Pengalaman di {selectedYear}
              </span>
              <p className="text-2xl font-bold tracking-tight text-zinc-950 mt-1 tabular-nums">
                <CountUp key={`e-${selectedYear}`} value={yearExperienceCount} />
              </p>
            </div>
            <div className="sm:col-span-3 px-5 py-4 sm:px-6">
              <span className="text-xs font-medium text-zinc-600 block">
                Total catatan
              </span>
              <p className="text-2xl font-bold tracking-tight text-zinc-950 mt-1 tabular-nums">
                <CountUp value={allMilestones.length} />
              </p>
            </div>
            <div className="sm:col-span-3 px-5 py-4 sm:px-6 flex items-center justify-between gap-2">
              <span className="text-xs font-mono text-zinc-600 tabular-nums">
                {yearMilestones.length > 0
                  ? `${String(activeIndex + 1).padStart(2, "0")} / ${String(
                      yearMilestones.length
                    ).padStart(2, "0")}`
                  : "00 / 00"}
              </span>
              <div className="inline-flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleStep(-1)}
                  disabled={yearMilestones.length <= 1}
                  aria-label="Milestone sebelumnya"
                  className="w-11 h-11 rounded-xl bg-white hover:bg-zinc-100 border border-zinc-200 text-zinc-900 disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center justify-center cursor-pointer active:scale-95 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-950"
                >
                  <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => handleStep(1)}
                  disabled={yearMilestones.length <= 1}
                  aria-label="Milestone berikutnya"
                  className="w-11 h-11 rounded-xl bg-white hover:bg-zinc-100 border border-zinc-200 text-zinc-900 disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center justify-center cursor-pointer active:scale-95 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-950"
                >
                  <ChevronRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>

          {/* Calendar Grid Section */}
          <div
            role="region"
            aria-label={`Kalender karya tahun ${selectedYear}. Tekan kotak milestone atau tombol panah kiri dan kanan untuk menyorot durasinya.`}
            onKeyDown={handleGridKeyDown}
            className="p-5 sm:p-6"
          >
            {/* Slim pinned banner above calendar when a milestone is clicked */}
            {spotlightMilestone && spotlightAnchorCoord && (
              <div
                key={`callout-${spotlightMilestone.id}-${waveTick}`}
                className="mb-3.5 flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 rounded-xl bg-zinc-950 text-white text-xs animate-filter-card"
              >
                <div className="flex flex-wrap items-center gap-2.5 min-w-0">
                  <span
                    aria-hidden="true"
                    className="w-2 h-2 rounded-[2px] bg-amber-400 shrink-0"
                  />
                  <span className="font-semibold text-white truncate">
                    {spotlightMilestone.title}
                  </span>
                  <span className="text-zinc-300 font-mono text-[11px] tabular-nums shrink-0">
                    {spotlightMilestone.period}
                  </span>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleOpenMilestoneAction(spotlightMilestone)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-amber-400 hover:text-amber-300 cursor-pointer focus-visible:outline-none focus-visible:underline"
                  >
                    <span>
                      {spotlightMilestone.kind === "project"
                        ? "Buka proyek"
                        : "Lihat di pengalaman"}
                    </span>
                    <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setSpotlightId(null)}
                    aria-label="Tutup sorotan durasi"
                    className="w-11 h-11 -my-2 -mr-2 rounded-lg text-zinc-300 hover:text-white hover:bg-zinc-800 inline-flex items-center justify-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                  >
                    <X className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            )}

            <div className="overflow-x-auto md:overflow-visible pb-2">
              <div className="min-w-[680px] md:min-w-0 relative">
                {/* Clean Sans Month Labels */}
                <div
                  className="grid gap-[3px] text-[11px] font-medium text-zinc-600 mb-2.5"
                  style={{
                    gridTemplateColumns: `repeat(${totalWeeks}, minmax(0, 1fr))`,
                  }}
                >
                  {weeks.map((_, wIdx) => {
                    const mark = monthLabels.find((m) => m.weekIndex === wIdx);
                    return (
                      <span key={wIdx} className="overflow-visible whitespace-nowrap">
                        {mark ? mark.label : ""}
                      </span>
                    );
                  })}
                </div>

                {/* Calendar Grid */}
                <div
                  className="relative grid gap-[3px] py-1"
                  style={{
                    gridTemplateColumns: `repeat(${totalWeeks}, minmax(0, 1fr))`,
                  }}
                >
                  {weeks.map((col, wIdx) => (
                    <div key={wIdx} className="grid grid-rows-7 gap-[3px]">
                      {col.map((cell) => {
                        if (!cell.inYear) {
                          return (
                            <span
                              key={cell.date}
                              aria-hidden="true"
                              className="aspect-square w-full rounded-[3px] bg-transparent"
                            />
                          );
                        }

                        const hasMilestone = Boolean(cell.milestone);
                        const isSelectedMilestone =
                          hasMilestone && activeMilestone?.id === cell.milestone?.id;
                        const isSpotlightAnchor =
                          hasMilestone && spotlightMilestone?.id === cell.milestone?.id;

                        const inSpotlightSpan = spotlightMilestone
                          ? cell.date >= spotlightMilestone.startDate &&
                            cell.date <= spotlightMilestone.endDate
                          : false;
                        const isDimmed = Boolean(spotlightMilestone && !inSpotlightSpan);

                        let sweepDelayMs = 0;
                        if (inSpotlightSpan && spotlightBounds) {
                          const spanWeeks = Math.max(
                            spotlightBounds.maxW - spotlightBounds.minW,
                            1
                          );
                          const totalSweepMs = Math.min(spanWeeks * 18, 620);
                          const progress =
                            (cell.w - spotlightBounds.minW) / spanWeeks;
                          sweepDelayMs = Math.round(progress * totalSweepMs);
                        }

                        if (hasMilestone && cell.milestone) {
                          return (
                            <button
                              key={`${cell.date}-${isSpotlightAnchor ? waveTick : 0}`}
                              type="button"
                              onClick={() => {
                                if (isSpotlightAnchor) {
                                  handleOpenMilestoneAction(cell.milestone!);
                                } else {
                                  handleSelectAndSweep(cell.milestone!, false);
                                }
                              }}
                              aria-label={`${cell.milestone.period}: ${cell.milestone.title}`}
                              aria-pressed={isSelectedMilestone}
                              style={
                                isSpotlightAnchor
                                  ? { animationDelay: "0ms" }
                                  : undefined
                              }
                              className={`relative aspect-square w-full rounded-[3px] transition-all duration-200 cursor-pointer active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-950 ${
                                isSpotlightAnchor
                                  ? "bg-amber-500 ring-2 ring-zinc-950 ring-offset-1 scale-125 z-20 heatmap-span-wave"
                                  : isSelectedMilestone
                                    ? "bg-amber-500 ring-2 ring-zinc-950 ring-offset-1 z-10"
                                    : isDimmed
                                      ? "bg-amber-400/30 z-10"
                                      : "bg-amber-400 ring-1 ring-amber-600/50 z-10"
                              }`}
                            />
                          );
                        }

                        const isInspected = inspectedDay?.date === cell.date;

                        return (
                          <button
                            key={`${cell.date}-${inSpotlightSpan ? waveTick : 0}`}
                            type="button"
                            onClick={() => {
                              setSpotlightId(null);
                              setInspectedDay(cell);
                            }}
                            aria-label={`${formatIndoDate(cell.date)}: ${cell.activeCount} karya aktif`}
                            style={
                              inSpotlightSpan
                                ? { animationDelay: `${sweepDelayMs}ms` }
                                : undefined
                            }
                            className={`aspect-square w-full rounded-[3px] transition-opacity duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-950 ${baseToneClass(
                              cell.level
                            )} ${
                              isInspected
                                ? "ring-2 ring-amber-500 ring-offset-1 z-10"
                                : ""
                            } ${
                              inSpotlightSpan ? "heatmap-span-wave" : ""
                            } ${isDimmed ? "opacity-20" : "opacity-100"}`}
                          />
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Clean Sans Footer Readout & Legend */}
            <div className="mt-4 pt-3.5 border-t border-zinc-100 flex flex-wrap items-center justify-between gap-3 text-xs text-zinc-600">
              <div aria-live="polite" className="flex flex-wrap items-center gap-2">
                {spotlightMilestone ? (
                  <>
                    <span>
                      Durasi aktif:{" "}
                      <strong className="font-semibold text-zinc-950">
                        {spotlightMilestone.shortTitle}
                      </strong>{" "}
                      <span className="font-mono text-[11px] tabular-nums">
                        ({spotlightMilestone.period})
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setSpotlightId(null)}
                      className="text-xs font-medium underline underline-offset-4 text-zinc-700 hover:text-zinc-950 cursor-pointer"
                    >
                      Reset
                    </button>
                  </>
                ) : inspectedDay ? (
                  <span>
                    <strong className="font-semibold text-zinc-950">
                      {formatIndoDate(inspectedDay.date)}
                    </strong>
                    :{" "}
                    {inspectedDay.activeCount > 0
                      ? `${inspectedDay.activeCount} karya & peran berjalan bersamaan`
                      : "tidak ada jadwal tercatat"}
                  </span>
                ) : (
                  <span>Klik titik kuning atau item di bawah untuk menyorot durasi.</span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-4">
                <div className="flex items-center gap-1.5">
                  <span
                    aria-hidden="true"
                    className="w-3 h-3 rounded-[2px] bg-amber-400 border border-amber-600/50 inline-block"
                  />
                  <span>Titik mulai</span>
                </div>
                <div className="flex items-center gap-1">
                  <span className="mr-1">Kepadatan</span>
                  {([0, 1, 2, 3, 4] as const).map((lv) => (
                    <span
                      key={lv}
                      aria-hidden="true"
                      className={`w-3 h-3 rounded-[2px] inline-block ${baseToneClass(lv)}`}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Editorial Milestone Inspector & Clean Un-Truncated Selector List */}
          {activeMilestone && (
            <div className="border-t border-zinc-200 bg-zinc-50/70 p-5 sm:p-6 space-y-5">
              <div
                key={activeMilestone.id}
                aria-live="polite"
                className="flex flex-col md:flex-row md:items-start justify-between gap-5 animate-filter-card"
              >
                <div className="space-y-1.5 max-w-2xl">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-600">
                    <span className="px-2 py-0.5 rounded-md bg-zinc-950 text-white font-medium">
                      {activeMilestone.kind === "project" ? "Proyek" : "Pengalaman"}
                    </span>
                    <span className="font-medium text-zinc-800">
                      {activeMilestone.category}
                    </span>
                    <span className="text-zinc-400" aria-hidden="true">
                      ·
                    </span>
                    <span className="font-mono text-[11px] tabular-nums">
                      {activeMilestone.period}
                    </span>
                  </div>

                  <h3 className="text-lg sm:text-xl font-bold tracking-tight text-zinc-950 pt-0.5">
                    {activeMilestone.title}
                  </h3>
                  <p className="text-xs sm:text-sm font-medium text-zinc-600">
                    {activeMilestone.subtitle}
                  </p>
                  <p className="text-sm text-zinc-700 leading-relaxed pt-1">
                    {activeMilestone.summary}
                  </p>
                </div>

                <div className="shrink-0">
                  {activeMilestone.projectRef ? (
                    <button
                      type="button"
                      onClick={() => setModalProject(activeMilestone.projectRef!)}
                      className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2.5 rounded-xl bg-zinc-950 hover:bg-zinc-800 text-white text-xs font-semibold transition-all active:scale-95 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-950 focus-visible:ring-offset-2"
                    >
                      <span>Buka Detail Proyek</span>
                      <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                    </button>
                  ) : (
                    <a
                      href={activeMilestone.href}
                      onClick={() => {
                        if (activeMilestone.experienceId) {
                          window.dispatchEvent(
                            new CustomEvent("selectExperience", {
                              detail: { id: activeMilestone.experienceId },
                            })
                          );
                        }
                      }}
                      className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2.5 rounded-xl bg-white hover:bg-zinc-950 text-zinc-900 hover:text-white border border-zinc-200 hover:border-zinc-950 text-xs font-semibold transition-all active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-950 focus-visible:ring-offset-2"
                    >
                      <span>Lihat di Pengalaman</span>
                      <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                    </a>
                  )}
                </div>
              </div>

              {/* Clean Un-Truncated Click Buttons (font-sans text, font-mono index only) */}
              <div className="flex flex-wrap items-center gap-2 pt-4 border-t border-zinc-200/70">
                {yearMilestones.map((m, idx) => {
                  const isSelected = m.id === activeMilestone.id;
                  const isSpotlit = m.id === spotlightId;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => handleSelectAndSweep(m, true)}
                      aria-pressed={isSpotlit}
                      className={`min-h-[44px] px-3.5 py-2 rounded-xl border text-xs transition-all duration-150 cursor-pointer active:scale-95 inline-flex items-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-950 focus-visible:ring-offset-2 ${
                        isSpotlit
                          ? "bg-zinc-950 text-white border-zinc-950 shadow-sm"
                          : isSelected
                            ? "bg-zinc-900 text-white border-zinc-900"
                            : "bg-white text-zinc-800 border-zinc-200 hover:border-zinc-400 hover:text-zinc-950"
                      }`}
                    >
                      <span
                        className={`font-mono text-[11px] tabular-nums ${
                          isSpotlit || isSelected ? "text-amber-400" : "text-zinc-500"
                        }`}
                      >
                        {String(idx + 1).padStart(2, "0")}
                      </span>
                      <span className="font-medium">{m.shortTitle}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Direct Project Detail Modal */}
      <ProjectModal
        project={modalProject}
        onClose={() => setModalProject(null)}
      />
    </section>
  );
}
