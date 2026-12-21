import { memo, useEffect, useRef } from "react";
import logo from "@/assets/logo.png";
import pecinPhotoCutout from "@/assets/redesign/pecin-photo-cutout.webp";
import { useSiteSettings } from "@/hooks/useSiteSettings";
import { Instagram, Linkedin } from "lucide-react";
import BehanceIcon from "@/components/icons/BehanceIcon";
import WhatsAppIcon from "@/components/icons/WhatsAppIcon";
import InfiniteCarousel from "@/components/InfiniteCarousel";
import FloatingHeroIcons from "@/components/FloatingHeroIcons";
import MatrixSymbolsRain from "@/components/MatrixSymbolsRain";
import { useLanguage } from "@/contexts/LanguageContext";

const SELECTION_HANDLES = [
  { top: "-5px", left: "-5px" },
  { top: "-5px", right: "-5px" },
  { bottom: "-5px", left: "-5px" },
  { bottom: "-5px", right: "-5px" },
  { top: "-5px", left: "calc(50% - 5px)" },
  { bottom: "-5px", left: "calc(50% - 5px)" },
  { top: "calc(50% - 5px)", left: "-5px" },
  { top: "calc(50% - 5px)", right: "-5px" },
] as const;

const Hero = () => {
  const { settings } = useSiteSettings();
  const { t } = useLanguage();
  const whatsappLink = `https://wa.me/${settings.whatsapp_number}?text=${encodeURIComponent(settings.whatsapp_message)}`;
  const heroRef = useRef<HTMLElement | null>(null);
  const boxRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const heroEl = heroRef.current;
    const hoverMq = window.matchMedia("(hover: hover) and (pointer: fine)");
    const reducedMq = window.matchMedia("(prefers-reduced-motion: reduce)");

    let targetX = 0;
    let targetY = 0;
    let targetRot = -0.5;
    let curX = 0;
    let curY = 0;
    let curRot = -0.5;
    let rafId = 0;
    let listening = false;

    const animate = () => {
      curX += (targetX - curX) * 0.12;
      curY += (targetY - curY) * 0.12;
      curRot += (targetRot - curRot) * 0.12;

      if (boxRef.current) {
        boxRef.current.style.transform = `translate3d(${curX.toFixed(2)}px, ${curY.toFixed(2)}px, 0) rotate(${curRot.toFixed(2)}deg)`;
      }

      if (
        Math.abs(targetX - curX) > 0.02 ||
        Math.abs(targetY - curY) > 0.02 ||
        Math.abs(targetRot - curRot) > 0.02
      ) {
        rafId = window.requestAnimationFrame(animate);
      } else {
        rafId = 0;
      }
    };

    const startAnim = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(animate);
      }
    };

    const handleMouseMove = (e: MouseEvent) => {
      const box = boxRef.current;
      if (!box) return;
      const rect = box.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = e.clientX - cx;
      const dy = e.clientY - cy;
      const dist = Math.hypot(dx, dy);
      const radius = 420;

      if (dist < radius) {
        const strength = 1 - dist / radius;
        targetX = Math.max(-12, Math.min(12, (dx / radius) * 28 * strength));
        targetY = Math.max(-8, Math.min(8, (dy / radius) * 20 * strength));
        targetRot = -0.5 + (targetX / 12) * 1.1;
      } else {
        targetX = 0;
        targetY = 0;
        targetRot = -0.5;
      }
      startAnim();
    };

    const handleMouseLeave = () => {
      targetX = 0;
      targetY = 0;
      targetRot = -0.5;
      startAnim();
    };

    const syncListeners = () => {
      const active = hoverMq.matches && !reducedMq.matches;
      if (active && heroEl && !listening) {
        heroEl.addEventListener("mousemove", handleMouseMove, { passive: true });
        heroEl.addEventListener("mouseleave", handleMouseLeave);
        listening = true;
      } else if ((!active || !heroEl) && listening && heroEl) {
        heroEl.removeEventListener("mousemove", handleMouseMove);
        heroEl.removeEventListener("mouseleave", handleMouseLeave);
        listening = false;
        if (rafId) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
        if (boxRef.current) {
          boxRef.current.style.transform = "rotate(-0.5deg)";
        }
      }
    };

    syncListeners();
    hoverMq.addEventListener("change", syncListeners);
    reducedMq.addEventListener("change", syncListeners);

    return () => {
      hoverMq.removeEventListener("change", syncListeners);
      reducedMq.removeEventListener("change", syncListeners);
      if (listening && heroEl) {
        heroEl.removeEventListener("mousemove", handleMouseMove);
        heroEl.removeEventListener("mouseleave", handleMouseLeave);
      }
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  const socialItems = [
    { href: settings.instagram_url, label: "Instagram", Icon: Instagram },
    { href: settings.linkedin_url, label: "LinkedIn", Icon: Linkedin },
    { href: settings.behance_url, label: "Behance", Icon: BehanceIcon },
  ];

  return (
    <section
      ref={heroRef}
      id="hero"
      className="relative overflow-hidden min-h-[100svh] sm:min-h-0 flex flex-col justify-between pt-20 sm:pt-24 md:pt-28 pb-0 bg-[#0a0c0e]"
    >
      {/* Infinite-resolution dark emerald vignette background + subtle grain */}
      <div
        className="absolute inset-0 pointer-events-none z-0"
        aria-hidden="true"
        style={{
          backgroundColor: "#020403",
          backgroundImage: [
            "radial-gradient(ellipse 58% 48% at 0% 0%, rgba(1, 56, 41, 0.72) 0%, transparent 65%)",
            "radial-gradient(ellipse 52% 45% at 100% 0%, rgba(1, 44, 32, 0.58) 0%, transparent 65%)",
            "radial-gradient(ellipse 55% 45% at 0% 100%, rgba(0, 42, 31, 0.55) 0%, transparent 65%)",
            "radial-gradient(ellipse 55% 45% at 100% 100%, rgba(0, 40, 29, 0.52) 0%, transparent 65%)",
          ].join(", "),
        }}
      >
        <div
          className="absolute inset-0 opacity-[0.045] mix-blend-screen"
          style={{
            backgroundImage:
              "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")",
          }}
        />
      </div>

      {/* Matrix Falling Symbols Rain (stars, moons, bolts, sparkles...) */}
      <MatrixSymbolsRain />

      {/* Floating Draggable SVG Icons */}
      <FloatingHeroIcons containerRef={heroRef} />

      {/* Centered Hero Identity & CTA Block */}
      <div className="max-w-3xl mx-auto px-4 sm:px-6 relative z-20 flex-1 sm:flex-none flex flex-col items-center justify-center text-center pointer-events-none">
        {/* Pecin Design Logo */}
        <div className="animate-hero-title mb-6 sm:mb-7">
          <img
            src={logo}
            alt="Pecin Design"
            width={1429}
            height={657}
            loading="eager"
            decoding="async"
            className="h-[76px] sm:h-20 md:h-24 w-auto animate-logo-pulse"
          />
        </div>

        {/* Dashed Selection Box: 2 lines */}
        <div className="animate-hero-box mb-7 sm:mb-7 pointer-events-auto">
          <div
            ref={boxRef}
            className="relative bg-black/60 border-[1.5px] sm:border-2 border-dashed border-white/80 px-7 sm:px-10 py-4 sm:py-5 will-change-transform"
            style={{ transform: "rotate(-0.5deg)" }}
          >
            {SELECTION_HANDLES.map((pos, i) => (
              <span
                key={i}
                className="w-2 h-2 sm:w-2.5 sm:h-2.5"
                style={{
                  position: "absolute",
                  background: "#020403",
                  border: "1.5px solid white",
                  ...pos,
                }}
              />
            ))}
            <h1 className="text-center">
              <span className="block font-bold text-white text-[26px] sm:text-3xl md:text-4xl leading-[1.2] tracking-tight whitespace-nowrap">
                {t("hero.box_line1")}
              </span>
              <span className="block font-bold text-[#00ff88] text-[26px] sm:text-3xl md:text-4xl leading-[1.2] tracking-tight whitespace-nowrap">
                {t("hero.box_line2")}
              </span>
            </h1>
          </div>
        </div>

        {/* Centered WhatsApp CTA */}
        <div className="animate-hero-btn mb-5 sm:mb-5 pointer-events-auto">
          <a
            href={whatsappLink}
            target="_blank"
            rel="noopener noreferrer"
            className="font-boldonse whitespace-nowrap relative overflow-hidden inline-flex items-center justify-center gap-2.5 sm:gap-3 px-8 sm:px-10 py-4 sm:py-4 bg-[#00a166] hover:bg-[#00c17a] text-white rounded-none text-lg sm:text-xl md:text-2xl shadow-[0_8px_25px_rgba(0,161,102,0.45)] hover:shadow-[0_12px_35px_rgba(0,161,102,0.65)] transition-all duration-300 hover:scale-[1.03] active:scale-95"
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-0 w-[45%] animate-btn-shiny"
              style={{
                background:
                  "linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.45) 50%, transparent 100%)",
              }}
            />
            <WhatsAppIcon className="relative z-10 w-6 h-6 sm:w-7 sm:h-7 text-white shrink-0" />
            <span className="relative z-10">{t("hero.cta_whatsapp")}</span>
          </a>
        </div>

        {/* Centered Social Icons */}
        <div className="flex items-center justify-center gap-3.5 sm:gap-4 pointer-events-auto">
          {socialItems.map(({ href, label, Icon }, idx) => (
            <a
              key={label}
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={label}
              className="animate-hero-social-item w-11 h-11 rounded-full bg-[#141517]/85 border border-white/20 flex items-center justify-center text-white/80 hover:text-white hover:border-[#00ff88] transition-all hover:scale-110 shadow-sm"
              style={{ animationDelay: `${260 + idx * 45}ms` }}
            >
              <Icon className="w-5 h-5" />
            </a>
          ))}
        </div>

        {/* Short Intro Text */}
        <p className="mt-6 sm:mt-8 max-w-[330px] sm:max-w-2xl mx-auto text-[13px] sm:text-sm md:text-[15px] text-white/85 leading-relaxed animate-hero-socials [text-wrap:balance]">
          {t("hero.intro_p1")}
          <span className="text-[#00ff88] font-bold">{t("hero.intro_highlight1")}</span>
          {t("hero.intro_p2")}
          <span className="sm:hidden"> </span>
          <br className="hidden sm:inline" />
          {t("hero.intro_p2_b")}
          <span className="text-[#00ff88] font-bold">{t("hero.intro_highlight2")}</span>
          {t("hero.intro_p3")}
        </p>
      </div>

      {/* Bottom Carousel + Right-Anchored Cutout Photo (flush at bottom edge) */}
      <div className="relative w-full mt-8 sm:mt-9 md:mt-12">
        <div className="relative z-10 w-full">
          <InfiniteCarousel />
        </div>

        <div className="absolute bottom-0 right-0 sm:right-2 md:right-6 lg:right-12 z-20 pointer-events-none animate-hero-photo">
          <img
            src={pecinPhotoCutout}
            alt="Leonardo Pecin - Brand Designer e Diretor de Arte"
            width={906}
            height={1024}
            loading="eager"
            decoding="async"
            className="h-[275px] sm:h-[325px] md:h-[415px] lg:h-[445px] w-auto max-w-[68vw] sm:max-w-none block drop-shadow-[-12px_0_28px_rgba(0,0,0,0.65)] select-none"
            draggable={false}
          />
        </div>
      </div>
    </section>
  );
};

export default memo(Hero);
