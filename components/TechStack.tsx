"use client";

import { useMemo, useState } from "react";
import { projects } from "@/data/portfolio";
import { Project } from "@/types/portfolio";
import ProjectModal from "@/components/ProjectModal";
import { ArrowUpRight } from "lucide-react";

type DomainId = "all" | "web" | "backend" | "mobile-geo" | "ai-ar";

interface SkillEntry {
  id: string;
  name: string;
  role: string;
  domain: Exclude<DomainId, "all">;
  domainLabel: string;
  icon?: string;
  monogram?: string;
  matchTokens: string[];
  usageNote: string;
}

const DOMAIN_TABS: { id: DomainId; label: string }[] = [
  { id: "all", label: "Semua" },
  { id: "web", label: "Web & UI" },
  { id: "backend", label: "Backend & Data" },
  { id: "mobile-geo", label: "Mobile & WebGIS" },
  { id: "ai-ar", label: "AI, Vision & AR" },
];

const SKILLS: SkillEntry[] = [
  {
    id: "laravel",
    name: "Laravel",
    role: "Backend & Fullstack PHP",
    domain: "backend",
    domainLabel: "Backend & Data",
    icon: "/icons/laravel.svg",
    matchTokens: ["laravel"],
    usageNote:
      "Dipakai untuk REST API spasial, autentikasi Sanctum, Spatie Permission, serta integrasi Laravel AI SDK.",
  },
  {
    id: "react",
    name: "React",
    role: "Frontend UI Library",
    domain: "web",
    domainLabel: "Web & UI",
    icon: "/icons/react.svg",
    matchTokens: ["react"],
    usageNote:
      "Digunakan pada antarmuka WebGIS terpisah dengan clustering peta dan situs portofolio interaktif ini.",
  },
  {
    id: "nextjs",
    name: "Next.js",
    role: "React Fullstack Framework",
    domain: "web",
    domainLabel: "Web & UI",
    icon: "/icons/nextdotjs.svg",
    matchTokens: ["next.js", "nextjs"],
    usageNote:
      "Menjadi fondasi situs portofolio ini (App Router, optimasi gambar, dan prerendering statis).",
  },
  {
    id: "typescript",
    name: "TypeScript",
    role: "Type-Safe JavaScript",
    domain: "web",
    domainLabel: "Web & UI",
    icon: "/icons/typescript.svg",
    matchTokens: ["typescript"],
    usageNote:
      "Menjaga kontrak tipe data antara REST API backend, lapisan peta GeoJSON, dan komponen UI.",
  },
  {
    id: "tailwind",
    name: "Tailwind CSS",
    role: "Utility-First Styling",
    domain: "web",
    domainLabel: "Web & UI",
    icon: "/icons/tailwindcss.svg",
    matchTokens: ["tailwind"],
    usageNote:
      "Styling cepat dan konsisten di aplikasi Blade, React, dan Next.js tanpa file CSS membengkak.",
  },
  {
    id: "javascript",
    name: "JavaScript",
    role: "Web Scripting ES6+",
    domain: "web",
    domainLabel: "Web & UI",
    icon: "/icons/javascript.svg",
    matchTokens: ["javascript"],
    usageNote:
      "Membangun aplikasi web ringan tanpa framework, DOM interaktif, hingga kasir POS realtime.",
  },
  {
    id: "go",
    name: "Go (Golang)",
    role: "Backend & REST API",
    domain: "backend",
    domainLabel: "Backend & Data",
    icon: "/icons/go.svg",
    matchTokens: ["golang", "go (golang)", "chi router"],
    usageNote:
      "Membangun layanan REST API berkinerja tinggi dengan Clean Architecture, Chi Router, dan JWT.",
  },
  {
    id: "php",
    name: "PHP 8+",
    role: "Server-Side Scripting",
    domain: "backend",
    domainLabel: "Backend & Data",
    icon: "/icons/php.svg",
    matchTokens: ["php"],
    usageNote:
      "Pengembangan backend baik memakai PHP native berbasis peran maupun ekosistem Laravel 11 hingga 13.",
  },
  {
    id: "mysql",
    name: "MySQL",
    role: "Relational Database",
    domain: "backend",
    domainLabel: "Backend & Data",
    icon: "/icons/mysql.svg",
    matchTokens: ["mysql"],
    usageNote:
      "Skema basis data relasional, indexing status, relasi multi-tag, dan data spasial sekolah.",
  },
  {
    id: "firebase",
    name: "Firebase",
    role: "Firestore & Auth",
    domain: "backend",
    domainLabel: "Backend & Data",
    icon: "/icons/firebase.svg",
    matchTokens: ["firebase", "firestore"],
    usageNote:
      "Sinkronisasi transaksi kasir realtime antar perangkat (onSnapshot) dan autentikasi aplikasi mobile.",
  },
  {
    id: "supabase",
    name: "Supabase",
    role: "Cloud Postgres & Auth",
    domain: "backend",
    domainLabel: "Backend & Data",
    icon: "/icons/supabase.svg",
    matchTokens: ["supabase"],
    usageNote:
      "Autentikasi akun berbasis cloud dan backend PostgreSQL untuk aplikasi katalog mobile.",
  },
  {
    id: "flutter",
    name: "Flutter & Dart",
    role: "Cross-Platform Mobile",
    domain: "mobile-geo",
    domainLabel: "Mobile & WebGIS",
    icon: "/icons/flutter.svg",
    matchTokens: ["flutter", "dart"],
    usageNote:
      "Membangun aplikasi Android dengan GetX, pemutar video terintegrasi, dan mode offline SQLite.",
  },
  {
    id: "leaflet",
    name: "Leaflet.js",
    role: "WebGIS & GeoJSON",
    domain: "mobile-geo",
    domainLabel: "Mobile & WebGIS",
    icon: "/icons/leaflet.svg",
    matchTokens: ["leaflet", "geojson"],
    usageNote:
      "Visualisasi peta interaktif dengan clustering ribuan titik sekolah dan poligon batas 6 cabang dinas.",
  },
  {
    id: "sqlite",
    name: "SQLite",
    role: "Local Offline Cache",
    domain: "mobile-geo",
    domainLabel: "Mobile & WebGIS",
    icon: "/icons/sqlite.svg",
    matchTokens: ["sqlite"],
    usageNote:
      "Penyimpanan lokal di perangkat agar katalog produk mobile tetap bisa diakses saat koneksi terputus.",
  },
  {
    id: "qgis",
    name: "QGIS",
    role: "Analisis Data Spasial",
    domain: "mobile-geo",
    domainLabel: "Mobile & WebGIS",
    icon: "/icons/qgis.svg",
    matchTokens: ["qgis"],
    usageNote:
      "Pengolahan batas wilayah, konversi shapefile ke GeoJSON, dan analisis spasial pendukung WebGIS.",
  },
  {
    id: "python",
    name: "Python & OpenCV",
    role: "Computer Vision",
    domain: "ai-ar",
    domainLabel: "AI, Vision & AR",
    icon: "/icons/python.svg",
    matchTokens: ["python", "opencv", "mediapipe"],
    usageNote:
      "Pemrosesan citra kamera ESP32-CAM dan perhitungan Eye Aspect Ratio (EAR) dengan MediaPipe FaceMesh.",
  },
  {
    id: "gemini",
    name: "Google Gemini",
    role: "LLM Integration",
    domain: "ai-ar",
    domainLabel: "AI, Vision & AR",
    icon: "/icons/googlegemini.svg",
    matchTokens: ["gemini"],
    usageNote:
      "Estimasi durasi tugas dan penyusunan matriks prioritas otomatis lewat Laravel AI SDK.",
  },
  {
    id: "unity-ar",
    name: "Unity 6 & Vuforia",
    role: "Augmented Reality (C#)",
    domain: "ai-ar",
    domainLabel: "AI, Vision & AR",
    icon: "/icons/unity.svg",
    matchTokens: ["unity", "vuforia", "augmented reality"],
    usageNote:
      "Pengembangan aplikasi AR Android dengan image target cetak, diorama 3D, animasi maskot, dan build APK ARM64.",
  },
];

const WORKFLOW_TOOLS = [
  { name: "Git", role: "Version Control", icon: "/icons/git.svg" },
  { name: "GitHub", role: "Repository & Pages", icon: "/icons/github.svg" },
  { name: "Postman", role: "API Testing", icon: "/icons/postman.svg" },
  { name: "VS Code", role: "Code Editor", icon: "/icons/visualstudiocode.svg" },
];

function matchProjectsForSkill(skill: SkillEntry): Project[] {
  return projects.filter((project) => {
    const haystack = [
      ...project.tags,
      project.techDetails?.frontend ?? "",
      project.techDetails?.backend ?? "",
      project.techDetails?.database ?? "",
      project.techDetails?.hardware ?? "",
    ]
      .join(" ")
      .toLowerCase();

    return skill.matchTokens.some((token) => haystack.includes(token.toLowerCase()));
  });
}

export default function TechStack() {
  const [activeDomain, setActiveDomain] = useState<DomainId>("all");
  const [selectedSkillId, setSelectedSkillId] = useState<string>(SKILLS[0].id);
  const [modalProject, setModalProject] = useState<Project | null>(null);

  const skillProjectMap = useMemo(() => {
    const map = new Map<string, Project[]>();
    SKILLS.forEach((skill) => {
      map.set(skill.id, matchProjectsForSkill(skill));
    });
    return map;
  }, []);

  const visibleSkills = useMemo(() => {
    if (activeDomain === "all") return SKILLS;
    return SKILLS.filter((s) => s.domain === activeDomain);
  }, [activeDomain]);

  const activeSkill = useMemo(() => {
    const inVisible = visibleSkills.find((s) => s.id === selectedSkillId);
    return inVisible ?? visibleSkills[0] ?? SKILLS[0];
  }, [visibleSkills, selectedSkillId]);

  const matchedProjects = skillProjectMap.get(activeSkill.id) ?? [];

  const handleDomainChange = (domainId: DomainId) => {
    setActiveDomain(domainId);
    const nextList =
      domainId === "all" ? SKILLS : SKILLS.filter((s) => s.domain === domainId);
    if (nextList.length > 0 && !nextList.some((s) => s.id === selectedSkillId)) {
      setSelectedSkillId(nextList[0].id);
    }
  };

  return (
    <section id="skills" className="py-20 sm:py-28 border-t border-zinc-200/90 relative bg-white">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-zinc-200 pb-6 mb-8">
          <div>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-[-0.025em] text-zinc-950">
              Teknologi &amp; Bukti Penerapan
            </h2>
            <p className="text-zinc-600 text-sm sm:text-[15px] mt-2 max-w-2xl leading-relaxed">
              Pilih teknologi di bawah untuk melihat langsung di proyek mana saja perangkat tersebut saya gunakan, lalu buka detailnya dalam satu klik.
            </p>
          </div>

          <span className="text-xs text-zinc-600 self-start md:self-auto">
            <span className="font-mono font-semibold text-zinc-900 tabular-nums">{SKILLS.length}</span> teknologi ·{" "}
            <span className="font-mono font-semibold text-zinc-900 tabular-nums">{projects.length}</span> proyek terhubung
          </span>
        </div>

        {/* Domain Filter Bar */}
        <div
          role="tablist"
          aria-label="Filter domain teknologi"
          className="flex items-center gap-2 overflow-x-auto pb-2 mb-6 -mx-4 px-4 sm:mx-0 sm:px-0 sm:flex-wrap"
        >
          {DOMAIN_TABS.map((tab) => {
            const isActive = tab.id === activeDomain;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => handleDomainChange(tab.id)}
                className={`whitespace-nowrap min-h-[44px] px-4 py-2 rounded-xl border text-xs font-semibold transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-950 focus-visible:ring-offset-2 ${
                  isActive
                    ? "bg-zinc-950 text-white border-zinc-950"
                    : "bg-white text-zinc-700 border-zinc-200 hover:border-zinc-400 hover:text-zinc-950"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* 2-Zone Interactive Skill-to-Project Workbench (flat structure, zero nested box stacks) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          {/* LEFT: Flat Interactive Skill Matrix (col-span-7) */}
          <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {visibleSkills.map((skill) => {
              const isSelected = skill.id === activeSkill.id;
              const count = (skillProjectMap.get(skill.id) ?? []).length;

              return (
                <button
                  key={skill.id}
                  type="button"
                  onClick={() => setSelectedSkillId(skill.id)}
                  onMouseEnter={() => setSelectedSkillId(skill.id)}
                  aria-pressed={isSelected}
                  className={`group flex items-center justify-between gap-2.5 min-h-[60px] px-3.5 py-3 rounded-xl border text-left transition-all duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-950 focus-visible:ring-offset-2 ${
                    isSelected
                      ? "bg-zinc-950 text-white border-zinc-950 shadow-sm"
                      : "bg-zinc-50/70 text-zinc-900 border-zinc-200/90 hover:bg-white hover:border-zinc-400"
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {skill.icon ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={skill.icon}
                        alt=""
                        aria-hidden="true"
                        width={20}
                        height={20}
                        className={`w-5 h-5 object-contain shrink-0 transition-transform duration-150 group-hover:scale-110 ${
                          isSelected ? "brightness-0 invert" : ""
                        }`}
                      />
                    ) : (
                      <span
                        aria-hidden="true"
                        className={`w-5 h-5 rounded text-[10px] font-mono font-bold inline-flex items-center justify-center shrink-0 ${
                          isSelected
                            ? "bg-white/15 text-white"
                            : "bg-zinc-200 text-zinc-800"
                        }`}
                      >
                        {skill.monogram}
                      </span>
                    )}

                    <div className="min-w-0">
                      <span className="block text-xs font-bold leading-tight truncate">
                        {skill.name}
                      </span>
                      <span
                        className={`block text-[11px] leading-tight mt-0.5 truncate ${
                          isSelected ? "text-zinc-300" : "text-zinc-600"
                        }`}
                      >
                        {skill.role}
                      </span>
                    </div>
                  </div>

                  {count > 0 && (
                    <span
                      className={`text-[11px] font-mono font-bold tabular-nums shrink-0 ${
                        isSelected ? "text-amber-400" : "text-zinc-500"
                      }`}
                    >
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* RIGHT: Live Project Proof Panel (col-span-5) */}
          <div className="lg:col-span-5 lg:sticky lg:top-24">
            <div
              aria-live="polite"
              className="rounded-2xl bg-zinc-50/70 border border-zinc-200/90 p-6"
            >
              {/* Active Skill Header */}
              <div className="flex items-start justify-between gap-3 pb-4 border-b border-zinc-200/80">
                <div className="flex items-center gap-3 min-w-0">
                  {activeSkill.icon ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={activeSkill.icon}
                      alt={activeSkill.name}
                      width={28}
                      height={28}
                      className="w-7 h-7 object-contain shrink-0"
                    />
                  ) : (
                    <span
                      aria-hidden="true"
                      className="w-7 h-7 rounded-md bg-zinc-950 text-white text-xs font-mono font-bold inline-flex items-center justify-center shrink-0"
                    >
                      {activeSkill.monogram}
                    </span>
                  )}
                  <div className="min-w-0">
                    <h3 className="text-lg font-bold text-zinc-950 tracking-tight truncate">
                      {activeSkill.name}
                    </h3>
                    <p className="text-xs text-zinc-600">
                      {activeSkill.domainLabel} · {activeSkill.role}
                    </p>
                  </div>
                </div>

                <span className="text-xs font-medium px-2.5 py-1 rounded-lg bg-white border border-zinc-200 text-zinc-900 shrink-0">
                  <span className="font-mono font-semibold tabular-nums">{matchedProjects.length}</span> proyek
                </span>
              </div>

              <p className="text-xs sm:text-sm text-zinc-700 leading-relaxed mt-4">
                {activeSkill.usageNote}
              </p>

              {/* Real Matched Projects List */}
              <div className="mt-5 pt-4 border-t border-zinc-200/80">
                <p className="text-xs font-semibold text-zinc-600 mb-3">
                  Dipakai di proyek nyata
                </p>

                {matchedProjects.length > 0 ? (
                  <div className="space-y-2">
                    {matchedProjects.map((project) => (
                      <button
                        key={project.id}
                        type="button"
                        onClick={() => setModalProject(project)}
                        className="group w-full min-h-[56px] p-3.5 rounded-xl bg-white hover:bg-zinc-950 text-left border border-zinc-200/90 hover:border-zinc-950 transition-all cursor-pointer flex items-center justify-between gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-950 focus-visible:ring-offset-2"
                      >
                        <div className="min-w-0">
                          <span className="block text-xs font-bold text-zinc-950 group-hover:text-white leading-snug truncate transition-colors">
                            {project.title}
                          </span>
                          <span className="block text-[11px] text-zinc-600 group-hover:text-zinc-300 mt-0.5 transition-colors">
                            {project.category} · <span className="font-mono tabular-nums">{project.period}</span>
                          </span>
                        </div>
                        <ArrowUpRight
                          className="w-4 h-4 text-zinc-500 group-hover:text-amber-400 shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                          aria-hidden="true"
                        />
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-zinc-600 leading-relaxed bg-white border border-zinc-200/80 rounded-xl p-3.5">
                    Digunakan sebagai perangkat inti di situs portofolio ini atau pada pengolahan data pendukung proyek yang tercantum di atas.
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Quiet Flat Workflow Strip (no nested borders) */}
        <div className="mt-8 pt-6 border-t border-zinc-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <p className="text-xs font-medium text-zinc-600">
            Alat kerja harian di seluruh repositori
          </p>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            {WORKFLOW_TOOLS.map((tool) => (
              <div key={tool.name} className="inline-flex items-center gap-2 text-xs text-zinc-700">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={tool.icon}
                  alt=""
                  aria-hidden="true"
                  width={15}
                  height={15}
                  className="w-3.5 h-3.5 object-contain shrink-0"
                />
                <span className="font-semibold text-zinc-900">{tool.name}</span>
                <span className="text-zinc-500 text-xs hidden sm:inline">
                  {tool.role}
                </span>
              </div>
            ))}
          </div>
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
