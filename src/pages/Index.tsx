import { useState, useEffect, useRef, useMemo } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useSiteSettings } from "@/hooks/useSiteSettings";
import Navigation from "@/components/Navigation";
import BehanceIcon from "@/components/icons/BehanceIcon";
import Hero from "@/components/Hero";
import ProjectCard from "@/components/ProjectCard";
import FloatingWhatsApp from "@/components/FloatingWhatsApp";
import FloatingAdminButton from "@/components/FloatingAdminButton";
import PecePeekBuddy from "@/components/PecePeekBuddy";
import Lightbox from "@/components/Lightbox";
import { useIsMobile } from "@/hooks/use-mobile";
import { AnimatedSection } from "@/components/AnimatedSection";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import placeholderProject from "@/assets/placeholder-project.jpg";
import { resolveOptimizedMedia } from "@/lib/optimizedMedia";
import { useQuery } from "@tanstack/react-query";
import { useLanguage } from "@/contexts/LanguageContext";

// Vector SVG assets
import vectorFlower from "@/assets/redesign/Vector.svg";
import vectorAsterisk from "@/assets/redesign/Vector-1.svg";
import sketchGridBg from "@/assets/redesign/sketch-grid-bg.svg";
import contactMetalDivider from "@/assets/redesign/contact-metal-divider.webp";

import Contact from "@/components/Contact";

interface GridMetadata {
  backgroundColor?: string;
  images?: string[];
  columns?: number;
}

interface RawProjectImage {
  image_url: string;
  display_order: number | null;
  file_type: string;
  metadata: unknown;
}

interface RawProjectRow {
  id: string;
  title: string;
  category: string;
  banner_image: string | null;
  description: string;
  full_description: string;
  year: number;
  image_spacing: number | null;
  hide_banner: boolean | null;
  notes: string | null;
  project_images: RawProjectImage[] | null;
  project_technologies: Array<{ technology: string }> | null;
}

interface ProjectMedia {
  url: string;
  type: 'image' | 'video' | 'grid';
  metadata?: unknown;
  gridData?: { backgroundColor: string; images: string[]; columns?: number };
}

interface Project {
  id: string;
  title: string;
  category: string;
  image: string;
  bannerImage: string;
  detailMedia: ProjectMedia[];
  description: string;
  fullDescription: string;
  technologies: string[];
  year: string;
  imageSpacing: number;
  hideBanner?: boolean;
  notes?: string;
}

const Index = () => {
  const [selectedProject, setSelectedProject] = useState<number | null>(null);
  const [openingProjectId, setOpeningProjectId] = useState<string | null>(null);
  const [loadingProjectId, setLoadingProjectId] = useState<string | null>(null);
  const [lightboxImage, setLightboxImage] = useState<{ src: string; alt: string; projectIndex: number; mediaIndex: number } | null>(null);
  const flowerRef = useRef<HTMLDivElement>(null);
  const asteriskRef = useRef<HTMLDivElement>(null);
  const isMobile = useIsMobile();
  const { isAdmin } = useAuth();
  const { settings } = useSiteSettings();
  const { t } = useLanguage();

  useEffect(() => {
    const desktopMq = window.matchMedia("(min-width: 640px)");
    const reducedMq = window.matchMedia("(prefers-reduced-motion: reduce)");

    let rafId = 0;
    let ticking = false;
    let listening = false;

    const applyRotation = () => {
      ticking = false;
      const y = window.scrollY;
      if (flowerRef.current) {
        flowerRef.current.style.transform = `rotate(${y * 0.05}deg)`;
      }
      if (asteriskRef.current) {
        asteriskRef.current.style.transform = `rotate(${-y * 0.05}deg)`;
      }
    };

    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        rafId = window.requestAnimationFrame(applyRotation);
      }
    };

    const syncListener = () => {
      const shouldAnimate = desktopMq.matches && !reducedMq.matches;
      if (shouldAnimate && !listening) {
        window.addEventListener("scroll", onScroll, { passive: true });
        listening = true;
        if (window.scrollY > 0) onScroll();
      } else if (!shouldAnimate && listening) {
        window.removeEventListener("scroll", onScroll);
        listening = false;
        if (rafId) window.cancelAnimationFrame(rafId);
      }
    };

    syncListener();
    desktopMq.addEventListener("change", syncListener);
    reducedMq.addEventListener("change", syncListener);

    return () => {
      desktopMq.removeEventListener("change", syncListener);
      reducedMq.removeEventListener("change", syncListener);
      if (listening) window.removeEventListener("scroll", onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  const { data: projects = [], isLoading: loading } = useQuery({
    queryKey: ["projects"],
    queryFn: async () => {
      const { data, error } = await supabase.from('projects').select(`
          *,
          project_images (image_url, display_order, file_type, metadata),
          project_technologies (technology)
        `).order('display_order', { ascending: true }).limit(20);
      if (error) throw error;
      const formattedProjects: Project[] = ((data || []) as RawProjectRow[]).map((project) => {
        const sortedMedia = [...(project.project_images || [])].sort(
          (a, b) => (a.display_order ?? 0) - (b.display_order ?? 0)
        );
        const bannerUrl = resolveOptimizedMedia(project.banner_image) || placeholderProject;
        return {
          id: project.id,
          title: project.title,
          category: project.category,
          image: bannerUrl,
          bannerImage: bannerUrl,
          detailMedia: sortedMedia.map((img) => {
            const ft = img.file_type || 'image';
            if (ft === 'grid') {
              const meta = (img.metadata as GridMetadata | null) ?? null;
              return {
                url: 'grid',
                type: 'grid' as const,
                gridData: {
                  backgroundColor: meta?.backgroundColor || '#000000',
                  images: (meta?.images || []).map((imgUrl) => resolveOptimizedMedia(imgUrl)).filter(Boolean),
                  columns: meta?.columns || 3,
                },
              };
            }
            return {
              url: ft === 'image' ? resolveOptimizedMedia(img.image_url) : img.image_url,
              type: ft as 'image' | 'video',
              metadata: img.metadata,
            };
          }),
          description: project.description,
          fullDescription: project.full_description,
          technologies: project.project_technologies?.map((tech) => tech.technology) || [],
          year: (project.year ?? "").toString(),
          imageSpacing: project.image_spacing ?? 16,
          hideBanner: project.hide_banner ?? false,
          notes: project.notes ?? undefined
        };
      });
      return formattedProjects;
    },
    enabled: true,
    staleTime: 2 * 60 * 1000,
    gcTime: 5 * 60 * 1000
  });

  // Play folder-open animation and preload project images before opening modal dialog
  const handleProjectClick = async (proj: Project, originalIndex: number) => {
    setOpeningProjectId(proj.id);
    setLoadingProjectId(proj.id);
    const urls: string[] = [];
    if (proj.bannerImage) urls.push(proj.bannerImage);
    if (proj.detailMedia) {
      proj.detailMedia.forEach(m => {
        if (m.type === 'image' && m.url && m.url !== 'grid') urls.push(m.url);
        if (m.gridData?.images) urls.push(...m.gridData.images);
      });
    }

    const promises = urls.map(url => {
      return new Promise(resolve => {
        const img = new Image();
        img.src = url;
        img.onload = () => resolve(url);
        img.onerror = () => resolve(url);
      });
    });

    const preloadRace = Promise.race([
      Promise.all(promises),
      new Promise(resolve => setTimeout(resolve, 900)),
    ]);
    const minAnim = new Promise(resolve => setTimeout(resolve, 280));
    await Promise.all([preloadRace, minAnim]);

    setLoadingProjectId(null);
    setSelectedProject(originalIndex);
    setOpeningProjectId(null);
  };

  const project = selectedProject !== null ? projects[selectedProject] : null;

  // Limite responsivo: 9 no desktop (3x3), 6 no mobile (2x3)
  const maxProjects = isMobile ? 6 : 9;
  const displayedProjects = useMemo(
    () => projects.slice(0, maxProjects),
    [projects, maxProjects]
  );

  const handleLightboxPrevious = () => {
    if (!lightboxImage) return;
    const currentProject = projects[lightboxImage.projectIndex];
    const images = currentProject.detailMedia.filter(m => m.type === 'image');
    const currentImageIndex = images.findIndex(m => m.url === lightboxImage.src);
    if (currentImageIndex > 0) {
      const prevImage = images[currentImageIndex - 1];
      setLightboxImage({ src: prevImage.url, alt: `${currentProject.title} - ${t("projects.detail")} ${currentImageIndex}`, projectIndex: lightboxImage.projectIndex, mediaIndex: currentImageIndex - 1 });
    }
  };

  const handleLightboxNext = () => {
    if (!lightboxImage) return;
    const currentProject = projects[lightboxImage.projectIndex];
    const images = currentProject.detailMedia.filter(m => m.type === 'image');
    const currentImageIndex = images.findIndex(m => m.url === lightboxImage.src);
    if (currentImageIndex < images.length - 1) {
      const nextImage = images[currentImageIndex + 1];
      setLightboxImage({ src: nextImage.url, alt: `${currentProject.title} - ${t("projects.detail")} ${currentImageIndex + 2}`, projectIndex: lightboxImage.projectIndex, mediaIndex: currentImageIndex + 1 });
    }
  };

  const getLightboxNavigationInfo = () => {
    if (!lightboxImage) return { hasPrevious: false, hasNext: false };
    const currentProject = projects[lightboxImage.projectIndex];
    const images = currentProject.detailMedia.filter(m => m.type === 'image');
    const currentImageIndex = images.findIndex(m => m.url === lightboxImage.src);
    return { hasPrevious: currentImageIndex > 0, hasNext: currentImageIndex < images.length - 1 };
  };

  return (
    <div className="min-h-screen">
      <header>
        <Navigation />
        {isAdmin && <FloatingAdminButton />}
      </header>
      
      <main>
        <Hero />

        {/* Realistic Riveted Industrial Metal Divider between Hero carousel and Portfolio */}
        <div
          aria-hidden="true"
          className="relative z-20 w-full h-[38px] sm:h-[46px] md:h-[54px] pointer-events-none select-none bg-[#0a0c0e] shadow-[0_10px_24px_rgba(0,0,0,0.28)]"
          style={{
            backgroundImage: `url(${contactMetalDivider})`,
            backgroundRepeat: "repeat-x",
            backgroundSize: "auto 100%",
            backgroundPosition: "center top",
          }}
        />

        {/* Portfolio Section */}
        <section
          id="projects"
          className="py-16 sm:py-24 relative overflow-hidden"
          aria-label={t("nav.projects")}
          style={{
            backgroundColor: "#ffffff",
            backgroundImage: `url("${sketchGridBg}")`,
            backgroundSize: "160px 160px",
            backgroundRepeat: "repeat",
          }}
        >
          {/* Decorative Vector Flower (Topo Direito) com rotação suave no scroll - Oculto no mobile para legibilidade */}
          <div
            ref={flowerRef}
            className="hidden sm:block absolute -right-12 sm:-right-16 md:-right-20 top-10 sm:top-20 w-40 sm:w-56 md:w-72 h-auto pointer-events-none z-0 will-change-transform invert opacity-[0.07]"
          >
            <img src={vectorFlower} alt="" loading="lazy" decoding="async" className="w-full h-auto" />
          </div>

          {/* Decorative Vector Asterisk (Baixo Esquerdo) com rotação suave no scroll - Oculto no mobile para legibilidade */}
          <div
            ref={asteriskRef}
            className="hidden sm:block absolute -left-12 sm:-left-16 md:-left-20 bottom-24 sm:bottom-36 w-36 sm:w-52 md:w-64 h-auto pointer-events-none z-0 will-change-transform invert opacity-[0.07]"
          >
            <img src={vectorAsterisk} alt="" loading="lazy" decoding="async" className="w-full h-auto" />
          </div>

          <div className="container mx-auto px-4 sm:px-6 relative z-10">
            <div className="text-center mb-10 sm:mb-14">
              <h2 className="flex flex-col items-center">
                <span className="text-lg sm:text-2xl md:text-[32px] font-bold tracking-[0.28em] uppercase text-[#0a0c0e]/75 leading-none mb-5 sm:mb-7 md:mb-8">
                  {t("projects.title_small")}
                </span>
                <span className="font-boldonse text-4xl sm:text-6xl md:text-8xl text-[#0a0c0e] tracking-wider leading-[1.15]">
                  {t("projects.title_large")}
                </span>
              </h2>
            </div>
            
            {loading ? (
              <div className="text-center py-12 text-neutral-600">{t("projects.loading")}</div>
            ) : displayedProjects.length === 0 ? (
              <div className="text-center py-12 text-neutral-600">{t("projects.empty")}</div>
            ) : (
              <>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-5 sm:gap-7 md:gap-9 max-w-5xl mx-auto px-2 sm:px-6">
                  {displayedProjects.map((proj, index) => {
                    const originalIndex = projects.findIndex(p => p.id === proj.id);
                    return (
                      <AnimatedSection key={proj.id} index={index}>
                        <ProjectCard
                          {...proj}
                          isLoading={loadingProjectId === proj.id}
                          isOpening={openingProjectId === proj.id}
                          onClick={() => handleProjectClick(proj, originalIndex)}
                        />
                      </AnimatedSection>
                    );
                  })}
                </div>

                {/* Botão Portfólio Completo (Behance) */}
                <div className="text-center mt-12 sm:mt-16">
                  <a
                    href={settings.behance_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-3.5 px-7 sm:px-9 py-3 sm:py-3.5 rounded-none font-boldonse text-sm sm:text-lg md:text-xl bg-[#0a0c0e] hover:bg-[#181b1f] text-[#ccff00] shadow-[0_10px_30px_rgba(0,0,0,0.22)] hover:shadow-[0_15px_40px_rgba(0,0,0,0.32)] transition-all duration-300 hover:scale-105 active:scale-95"
                  >
                    <span className="w-8 h-8 sm:w-9 sm:h-9 rounded-full border-2 border-[#ccff00] flex items-center justify-center shrink-0">
                      <BehanceIcon className="w-4 h-4 sm:w-[18px] sm:h-[18px]" />
                    </span>
                    <span>{t("projects.view_full")}</span>
                  </a>
                </div>
              </>
            )}
          </div>
        </section>

        <Contact />
      </main>

      <FloatingWhatsApp />
      <PecePeekBuddy hasAdminButton={isAdmin} />

      <Dialog open={selectedProject !== null} onOpenChange={() => setSelectedProject(null)}>
        <DialogContent className="max-w-7xl max-h-[90vh] overflow-y-auto duration-300">
          {project && (
            <div className="space-y-12 animate-folder-content-reveal">
              <div>
                <DialogTitle className="text-4xl md:text-5xl lg:text-6xl font-bold mb-6">
                  {project.title}
                </DialogTitle>
                <div className="flex flex-wrap gap-3">
                  <span className="inline-block px-4 py-2 bg-primary/90 text-primary-foreground rounded-full text-sm font-medium">{project.category}</span>
                  <span className="inline-block px-4 py-2 bg-secondary text-secondary-foreground rounded-full text-sm font-medium">{project.year}</span>
                </div>
              </div>

              {!project.hideBanner && (
                <div className="relative w-full overflow-hidden rounded-2xl shadow-2xl">
                  <img src={project.bannerImage} alt={`${project.title} - Banner`} className="w-full h-auto" style={{ maxWidth: '1920px', margin: '0 auto', display: 'block' }} loading="eager" decoding="sync" />
                </div>
              )}

              <div>
                <h2 className="text-2xl md:text-3xl font-bold mb-4">{t("projects.about_project")}</h2>
                <p className="text-lg text-muted-foreground leading-relaxed">{project.fullDescription}</p>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: `${project.imageSpacing}px` }}>
                {project.detailMedia.map((media, index) => {
                  if (media.type === 'grid' && media.gridData) {
                    const cols = media.gridData.columns || 3;
                    return (
                      <div
                        key={index}
                        className="w-full overflow-hidden shadow-xl"
                        style={{
                          backgroundColor: media.gridData.backgroundColor,
                          borderRadius: project.imageSpacing === 0 ? '0' : '1rem',
                          display: 'grid',
                          gridTemplateColumns: `repeat(${cols}, 1fr)`,
                          gap: '4px',
                          padding: '4px',
                        }}
                      >
                        {media.gridData.images.map((imgUrl, imgIdx) => (
                          <img
                            key={imgIdx}
                            src={imgUrl}
                            alt={`${project.title} - Grid ${index + 1} - ${imgIdx + 1}`}
                            className="w-full h-auto object-contain cursor-pointer hover:opacity-90 transition-opacity"
                            onClick={() => setLightboxImage({
                              src: imgUrl,
                              alt: `${project.title} - Grid ${index + 1}`,
                              projectIndex: selectedProject!,
                              mediaIndex: index,
                            })}
                            loading="lazy"
                          />
                        ))}
                      </div>
                    );
                  }
                  return (
                    <div key={index} className="relative w-full overflow-hidden shadow-xl" style={{ borderRadius: project.imageSpacing === 0 ? '0' : '1rem' }}>
                      {media.type === 'video' ? (
                        <video src={media.url} controls className="w-full h-auto" style={{ maxWidth: '1920px', margin: '0 auto', display: 'block' }} preload="metadata" />
                      ) : (
                        <img src={media.url} alt={`${project.title} - ${t("projects.detail")} ${index + 1}`} className="w-full h-auto cursor-pointer hover:opacity-95 transition-opacity" style={{ maxWidth: '1920px', margin: '0 auto', display: 'block' }} onClick={() => setLightboxImage({ src: media.url, alt: `${project.title} - ${t("projects.detail")} ${index + 1}`, projectIndex: selectedProject!, mediaIndex: index })} loading="eager" decoding="sync" />
                      )}
                    </div>
                  );
                })}
              </div>

              <div>
                <h2 className="text-2xl md:text-3xl font-bold mb-4">{t("projects.software_used")}</h2>
                <div className="flex flex-wrap gap-3">
                  {project.technologies.map(tech => (
                    <span key={tech} className="inline-block px-6 py-3 bg-primary/10 text-primary rounded-full text-base font-medium hover:bg-primary/20 transition-colors">{tech}</span>
                  ))}
                </div>
              </div>

              {project.notes && (
                <div className="pt-6 border-t border-border">
                  <h2 className="text-2xl md:text-3xl font-bold mb-4">{t("projects.notes")}</h2>
                  <p className="text-lg text-muted-foreground leading-relaxed whitespace-pre-line">{project.notes}</p>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {lightboxImage && <Lightbox src={lightboxImage.src} alt={lightboxImage.alt} onClose={() => setLightboxImage(null)} onPrevious={handleLightboxPrevious} onNext={handleLightboxNext} hasPrevious={getLightboxNavigationInfo().hasPrevious} hasNext={getLightboxNavigationInfo().hasNext} />}
    </div>
  );
};

export default Index;
