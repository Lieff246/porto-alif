"use client";

import { useState, useRef } from "react";
import { personalInfo } from "@/data/portfolio";
import { Mail, Send, Copy, Check, MapPin, Clock, ArrowUpRight } from "lucide-react";
import { GithubIcon, InstagramIcon } from "@/components/Icons";
import Magnetic from "@/components/Magnetic";

interface TopicPreset {
  id: string;
  label: string;
  subject: string;
  starter: string;
}

const TOPIC_PRESETS: TopicPreset[] = [
  {
    id: "proyek",
    label: "Kolaborasi Proyek",
    subject: "Diskusi Kolaborasi Proyek Web / Mobile",
    starter:
      "Halo Alif, saya ingin mengajak berkolaborasi untuk proyek pengembangan aplikasi. Berikut rincian singkat kebutuhannya:\n\n",
  },
  {
    id: "mentoring",
    label: "Mentoring & Sharing",
    subject: "Undangan Mentoring / Sharing Session",
    starter:
      "Halo Alif, kami ingin mengundang Anda untuk sesi mentoring atau berbagi pengalaman teknis. Detail kegiatan:\n\n",
  },
  {
    id: "teknis",
    label: "Diskusi Teknis",
    subject: "Diskusi Teknis (WebGIS / Go / Flutter / AR)",
    starter:
      "Halo Alif, saya melihat salah satu proyek di portofolio Anda dan ingin berdiskusi lebih lanjut mengenai implementasinya:\n\n",
  },
];

const ALL_STARTERS = new Set(TOPIC_PRESETS.map((t) => t.starter));

export default function ContactSection() {
  const [selectedTopicId, setSelectedTopicId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    subject: "",
    message: "",
  });
  const [errorText, setErrorText] = useState("");
  const [copied, setCopied] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const messageRef = useRef<HTMLTextAreaElement>(null);

  const handleSelectTopic = (preset: TopicPreset) => {
    setErrorText("");
    if (selectedTopicId === preset.id) {
      setSelectedTopicId(null);
      setFormData((prev) => ({
        ...prev,
        subject: prev.subject === preset.subject ? "" : prev.subject,
        message: ALL_STARTERS.has(prev.message) ? "" : prev.message,
      }));
      return;
    }

    setSelectedTopicId(preset.id);
    setFormData((prev) => {
      const shouldReplaceMessage =
        prev.message.trim() === "" || ALL_STARTERS.has(prev.message);
      return {
        ...prev,
        subject: preset.subject,
        message: shouldReplaceMessage ? preset.starter : prev.message,
      };
    });

    window.requestAnimationFrame(() => {
      const el = messageRef.current;
      if (el) {
        el.focus();
        el.setSelectionRange(el.value.length, el.value.length);
      }
    });
  };

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(personalInfo.email);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = personalInfo.email;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    }
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmedName = formData.name.trim();
    const trimmedEmail = formData.email.trim();
    const trimmedMessage = formData.message.trim();

    if (!trimmedName || !trimmedEmail || !trimmedMessage) {
      setErrorText("Lengkapi nama, alamat email, dan pesan Anda terlebih dahulu.");
      return;
    }

    setErrorText("");

    const emailSubject = encodeURIComponent(
      formData.subject.trim()
        ? `[Portofolio] ${formData.subject.trim()} - dari ${trimmedName}`
        : `[Portofolio] Pesan Baru dari ${trimmedName}`
    );

    const emailBody = encodeURIComponent(
      `Halo Alif,\n\nNama: ${trimmedName}\nEmail: ${trimmedEmail}\n\nPesan:\n${trimmedMessage}\n\n--\nDikirim via formulir kontak portofolio`
    );

    const gmailWebUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${personalInfo.email}&su=${emailSubject}&body=${emailBody}`;

    setSubmitted(true);
    window.open(gmailWebUrl, "_blank", "noopener,noreferrer");

    window.setTimeout(() => {
      setSubmitted(false);
    }, 4000);
  };

  return (
    <section
      id="contact"
      className="py-20 sm:py-28 border-t border-zinc-200/90 relative bg-zinc-50/70"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        {/* Clean Editorial Section Header (no duplicate pulsing status pills) */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-zinc-200 pb-6 mb-10">
          <div>
            <h2 className="text-3xl sm:text-4xl font-black tracking-tight text-zinc-950">
              Mari Terhubung &amp; Berkolaborasi
            </h2>
            <p className="text-zinc-600 text-xs sm:text-sm mt-1.5 max-w-2xl leading-relaxed">
              Punya peluang magang, rencana kolaborasi proyek, atau ingin berdiskusi teknis? Pilih topik cepat di bawah atau langsung tulis pesan Anda.
            </p>
          </div>
          <p className="text-xs font-mono text-zinc-600 self-start md:self-auto">
            Palu, Sulawesi Tengah (WITA)
          </p>
        </div>

        {/* Split Layout: Form (7 cols) & Direct Contact (5 cols) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* LEFT: Interactive Form with Quick Topic Chips */}
          <div className="lg:col-span-7 rounded-2xl bg-white border border-zinc-200/90 p-6 sm:p-8">
            <div className="border-b border-zinc-100 pb-5 mb-6">
              <h3 className="text-lg font-black text-zinc-950 tracking-tight">
                Kirim Pesan Langsung
              </h3>
              <p className="text-xs text-zinc-600 mt-1">
                Pilih topik untuk mengisi subjek dan pembuka pesan otomatis, lalu kirim lewat Gmail.
              </p>

              {/* Quick Topic Chips */}
              <div
                role="group"
                aria-label="Pilih topik pesan cepat"
                className="flex flex-wrap gap-2 mt-4"
              >
                {TOPIC_PRESETS.map((preset) => {
                  const isSelected = selectedTopicId === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => handleSelectTopic(preset)}
                      aria-pressed={isSelected}
                      className={`min-h-[44px] px-3.5 py-2 rounded-xl border text-xs font-mono font-semibold transition-all active:scale-95 cursor-pointer inline-flex items-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-950 focus-visible:ring-offset-2 ${isSelected
                          ? "bg-zinc-950 text-white border-zinc-950"
                          : "bg-zinc-50 text-zinc-700 border-zinc-200 hover:border-zinc-400 hover:text-zinc-950"
                        }`}
                    >
                      {isSelected && (
                        <span
                          aria-hidden="true"
                          className="w-1.5 h-1.5 rounded-full bg-amber-400"
                        />
                      )}
                      <span>{preset.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="contact-name"
                    className="block text-xs font-mono font-semibold text-zinc-700 mb-1.5"
                  >
                    Nama Lengkap <span className="text-zinc-500">*</span>
                  </label>
                  <input
                    id="contact-name"
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => {
                      setErrorText("");
                      setFormData({ ...formData, name: e.target.value });
                    }}
                    placeholder="Nama Anda"
                    className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-zinc-200 bg-zinc-50/50 text-zinc-900 text-xs placeholder:text-zinc-500 focus:bg-white focus:outline-none focus:border-zinc-950 focus:ring-2 focus:ring-zinc-950/15 transition-all font-mono"
                  />
                </div>

                <div>
                  <label
                    htmlFor="contact-email"
                    className="block text-xs font-mono font-semibold text-zinc-700 mb-1.5"
                  >
                    Alamat Email <span className="text-zinc-500">*</span>
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    required
                    value={formData.email}
                    onChange={(e) => {
                      setErrorText("");
                      setFormData({ ...formData, email: e.target.value });
                    }}
                    placeholder="email@domain.com"
                    className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-zinc-200 bg-zinc-50/50 text-zinc-900 text-xs placeholder:text-zinc-500 focus:bg-white focus:outline-none focus:border-zinc-950 focus:ring-2 focus:ring-zinc-950/15 transition-all font-mono"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="contact-subject"
                  className="block text-xs font-mono font-semibold text-zinc-700 mb-1.5"
                >
                  Subjek Diskusi
                </label>
                <input
                  id="contact-subject"
                  type="text"
                  value={formData.subject}
                  onChange={(e) =>
                    setFormData({ ...formData, subject: e.target.value })
                  }
                  placeholder="Topik singkat pesan Anda"
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-zinc-200 bg-zinc-50/50 text-zinc-900 text-xs placeholder:text-zinc-500 focus:bg-white focus:outline-none focus:border-zinc-950 focus:ring-2 focus:ring-zinc-950/15 transition-all font-mono"
                />
              </div>

              <div>
                <label
                  htmlFor="contact-message"
                  className="block text-xs font-mono font-semibold text-zinc-700 mb-1.5"
                >
                  Pesan Anda <span className="text-zinc-500">*</span>
                </label>
                <textarea
                  ref={messageRef}
                  id="contact-message"
                  required
                  rows={5}
                  value={formData.message}
                  onChange={(e) => {
                    setErrorText("");
                    setFormData({ ...formData, message: e.target.value });
                  }}
                  placeholder="Tuliskan pesan, rincian proyek, atau pertanyaan Anda..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 bg-zinc-50/50 text-zinc-900 text-xs placeholder:text-zinc-500 focus:bg-white focus:outline-none focus:border-zinc-950 focus:ring-2 focus:ring-zinc-950/15 transition-all font-mono resize-none leading-relaxed"
                />
              </div>

              {errorText && (
                <p role="alert" className="text-xs font-mono text-red-700">
                  {errorText}
                </p>
              )}

              <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <Magnetic strength={0.22} className="self-start sm:self-auto">
                  <button
                    type="submit"
                    className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-zinc-950 hover:bg-zinc-800 text-white font-mono text-xs font-semibold transition-all active:scale-95 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-950 focus-visible:ring-offset-2"
                  >
                    <Send className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Buka di Gmail</span>
                  </button>
                </Magnetic>

                {submitted && (
                  <span
                    role="status"
                    className="text-xs font-mono text-zinc-700 inline-flex items-center gap-1.5"
                  >
                    <Check className="w-3.5 h-3.5 text-zinc-950" aria-hidden="true" />
                    <span>Membuka draf pesan di Gmail...</span>
                  </span>
                )}
              </div>
            </form>
          </div>

          {/* RIGHT: Direct Email Copy & Channels (flat clean surface, no nested box clutter) */}
          <div className="lg:col-span-5 rounded-2xl bg-white border border-zinc-200/90 p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div>
              <h3 className="text-lg font-black text-zinc-950 tracking-tight">
                Kontak Langsung
              </h3>
              <p className="text-xs text-zinc-600 mt-1">
                Salin alamat email secara instan atau hubungi lewat kanal di bawah.
              </p>

              {/* Email Copy Block */}
              <div className="mt-5 pt-5 border-t border-zinc-100">
                <span className="text-[11px] font-mono uppercase tracking-wider text-zinc-600 font-semibold flex items-center gap-1.5 mb-2">
                  <Mail className="w-3.5 h-3.5 text-zinc-700" aria-hidden="true" />
                  <span>Email Utama</span>
                </span>

                <p className="text-xs sm:text-sm font-mono font-bold text-zinc-950 break-all mb-3 select-all">
                  {personalInfo.email}
                </p>

                <button
                  type="button"
                  onClick={handleCopyEmail}
                  className="w-full min-h-[44px] flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-zinc-50 hover:bg-zinc-950 border border-zinc-200 hover:border-zinc-950 text-xs font-mono font-semibold text-zinc-900 hover:text-white transition-all active:scale-95 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-950 focus-visible:ring-offset-2"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Email Tersalin</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Salin Alamat Email</span>
                    </>
                  )}
                </button>
              </div>

              {/* Location & Response Info */}
              <div className="mt-6 pt-5 border-t border-zinc-100 space-y-4">
                <div className="flex items-start gap-3 text-xs">
                  <MapPin
                    className="w-4 h-4 text-zinc-700 shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="font-semibold text-zinc-950">Domisili</p>
                    <p className="text-zinc-600 mt-0.5">
                      Palu, Sulawesi Tengah, Indonesia (WITA / UTC+8)
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 text-xs">
                  <Clock
                    className="w-4 h-4 text-zinc-700 shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="font-semibold text-zinc-950">Waktu Respons</p>
                    <p className="text-zinc-600 mt-0.5">
                      Biasanya membalas dalam 1×24 jam
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Direct Channel Links */}
            <div className="pt-5 border-t border-zinc-100 flex flex-wrap items-center gap-2">
              <a
                href={personalInfo.github}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[44px] inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-zinc-50 hover:bg-zinc-100 border border-zinc-200 text-xs font-mono font-semibold text-zinc-900 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-950"
              >
                <GithubIcon className="w-4 h-4" />
                <span>GitHub</span>
                <ArrowUpRight className="w-3.5 h-3.5 text-zinc-500" aria-hidden="true" />
              </a>

              {personalInfo.instagram && (
                <a
                  href={personalInfo.instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-zinc-50 hover:bg-zinc-100 border border-zinc-200 text-xs font-mono font-semibold text-zinc-900 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-950"
                >
                  <InstagramIcon className="w-4 h-4" />
                  <span>Instagram</span>
                  <ArrowUpRight className="w-3.5 h-3.5 text-zinc-500" aria-hidden="true" />
                </a>
              )}

              <a
                href={`mailto:${personalInfo.email}`}
                className="min-h-[44px] inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-zinc-50 hover:bg-zinc-100 border border-zinc-200 text-xs font-mono font-semibold text-zinc-900 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-950"
              >
                <Mail className="w-4 h-4" aria-hidden="true" />
                <span>Mailto</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
