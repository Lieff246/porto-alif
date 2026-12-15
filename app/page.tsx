import Navbar from "@/components/Navbar";
import Hero from "@/components/Hero";
import ProjectsSection from "@/components/ProjectsSection";
import ActivityHeatmap from "@/components/ActivityHeatmap";
import ExperienceSection from "@/components/ExperienceSection";
import TechStack from "@/components/TechStack";
import ContactSection from "@/components/ContactSection";
import Footer from "@/components/Footer";
import CursorSpotlight from "@/components/CursorSpotlight";
import ScrollReveal from "@/components/ScrollReveal";
import Preloader from "@/components/Preloader";

export default function Home() {
  return (
    <div className="relative min-h-screen bg-white text-zinc-900 flex flex-col justify-between selection:bg-zinc-900 selection:text-white">
      {/* Cinematic Multilingual Intro Curtain Preloader */}
      <Preloader />

      {/* Interactive Mouse Hover Spotlight & Custom Follower */}
      <CursorSpotlight />

      <Navbar />

      <main className="flex-1">
        <Hero />
        <ProjectsSection />
        <ActivityHeatmap />
        <ExperienceSection />
        <TechStack />
        <ContactSection />
      </main>

      <ScrollReveal>
        <Footer />
      </ScrollReveal>
    </div>
  );
}
