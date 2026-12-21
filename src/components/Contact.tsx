import { useState, useEffect, useRef } from "react";
import { Instagram, Linkedin } from "lucide-react";
import contactStripes from "@/assets/redesign/contact-stripes.svg";
import contactRoomBg from "@/assets/redesign/contact-room-bg.webp";
import contactMetalDivider from "@/assets/redesign/contact-metal-divider.webp";
import BehanceIcon from "@/components/icons/BehanceIcon";
import WhatsAppIcon from "@/components/icons/WhatsAppIcon";
import RetroComputerBuddy from "@/components/RetroComputerBuddy";
import { useSiteSettings } from "@/hooks/useSiteSettings";
import { AnimatedSection } from "@/components/AnimatedSection";
import { useLanguage } from "@/contexts/LanguageContext";

const Contact = () => {
  const { settings } = useSiteSettings();
  const { t } = useLanguage();
  const whatsappLink = `https://wa.me/${settings.whatsapp_number}?text=${encodeURIComponent(settings.whatsapp_message)}`;
  const [highlightCta, setHighlightCta] = useState(false);
  const pulseTimerRef = useRef<number | null>(null);

  const triggerCtaPulse = () => {
    setHighlightCta(true);
    if (pulseTimerRef.current) window.clearTimeout(pulseTimerRef.current);
    pulseTimerRef.current = window.setTimeout(() => setHighlightCta(false), 1800);
  };

  useEffect(() => {
    return () => {
      if (pulseTimerRef.current) window.clearTimeout(pulseTimerRef.current);
    };
  }, []);

  return (
    <section
      id="contact"
      className="relative pt-24 sm:pt-28 md:pt-40 lg:pt-44 pb-16 sm:pb-20 md:pb-0 md:min-h-[820px] lg:min-h-[860px] flex flex-col justify-end overflow-hidden bg-[#060908]"
    >
      {/* Realistic Riveted Industrial Metal Divider flush along top border */}
      <div
        aria-hidden="true"
        className="absolute top-0 inset-x-0 z-[15] h-[40px] sm:h-[48px] md:h-[56px] pointer-events-none select-none shadow-[0_14px_30px_rgba(0,0,0,0.88)]"
        style={{
          backgroundImage: `url(${contactMetalDivider})`,
          backgroundRepeat: "repeat-x",
          backgroundSize: "auto 100%",
          backgroundPosition: "center top",
        }}
      >
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(90deg, rgba(4,7,6,0.48) 0%, transparent 10%, transparent 90%, rgba(4,7,6,0.48) 100%)",
          }}
        />
      </div>

      {/* Realistic studio cables looping seamlessly from slot to slot across wide/ultrawide viewports */}
      <svg
        aria-hidden="true"
        viewBox="0 0 3200 240"
        className="hidden md:block pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-[3200px] h-[240px] z-[18]"
      >
        <defs>
          <filter id="slot-cable-shadow" x="-15%" y="-15%" width="130%" height="130%">
            <feDropShadow dx="0" dy="6" stdDeviation="5" floodColor="#000000" floodOpacity="0.82" />
          </filter>
        </defs>

        {/* Left slot-to-slot hanging catenary loops (exact hollow slot centers anchored to center x=1600) */}
        <g filter="url(#slot-cable-shadow)" fill="none" strokeLinecap="round">
          {/* Thick gunmetal loop: -445px -> -719px */}
          <path d="M 1155 34 C 1140 132, 896 132, 881 34" stroke="#080c0b" strokeWidth="13" />
          <path d="M 1155 34 C 1140 132, 896 132, 881 34" stroke="#1f2a26" strokeWidth="8.5" />
          <path d="M 1153 34 C 1138 130, 898 130, 883 34" stroke="#4d6d60" strokeWidth="1.6" opacity="0.65" />

          {/* Secondary emerald-sheen loop: -378px -> -789px */}
          <path d="M 1222 36 C 1196 172, 837 172, 811 36" stroke="#070a09" strokeWidth="9" />
          <path d="M 1222 36 C 1196 172, 837 172, 811 36" stroke="#00ff88" strokeOpacity="0.34" strokeWidth="1.6" />

          {/* Medium inner loop: -515px -> -652px */}
          <path d="M 1085 35 C 1072 102, 961 102, 948 35" stroke="#090d0c" strokeWidth="10" />
          <path d="M 1085 35 C 1072 102, 961 102, 948 35" stroke="#24302c" strokeWidth="6" />

          {/* Outer wide-screen loop: -856px -> -1131px */}
          <path d="M 744 34 C 724 128, 489 128, 469 34" stroke="#080c0b" strokeWidth="12" />
          <path d="M 744 34 C 724 128, 489 128, 469 34" stroke="#1d2824" strokeWidth="7.5" />
          <path d="M 742 34 C 722 126, 491 126, 471 34" stroke="#476659" strokeWidth="1.5" opacity="0.55" />

          {/* Outer emerald-sheen wide-screen loop: -926px -> -1268px */}
          <path d="M 674 36 C 640 156, 366 156, 332 36" stroke="#070a09" strokeWidth="8.5" />
          <path d="M 674 36 C 640 156, 366 156, 332 36" stroke="#00ff88" strokeOpacity="0.28" strokeWidth="1.5" />
        </g>

        {/* Right slot-to-slot hanging catenary loops (mirror symmetry around x=1600) */}
        <g filter="url(#slot-cable-shadow)" fill="none" strokeLinecap="round">
          {/* Thick gunmetal loop: +446px -> +720px */}
          <path d="M 2046 34 C 2060 132, 2305 132, 2320 34" stroke="#080c0b" strokeWidth="13" />
          <path d="M 2046 34 C 2060 132, 2305 132, 2320 34" stroke="#1e2925" strokeWidth="8.5" />
          <path d="M 2048 34 C 2062 130, 2303 130, 2318 34" stroke="#4d6d60" strokeWidth="1.6" opacity="0.62" />

          {/* Secondary emerald-sheen loop: +378px -> +790px */}
          <path d="M 1978 36 C 2004 172, 2364 172, 2390 36" stroke="#070a09" strokeWidth="8.5" />
          <path d="M 1978 36 C 2004 172, 2364 172, 2390 36" stroke="#00ff88" strokeOpacity="0.32" strokeWidth="1.5" />

          {/* Medium inner loop: +516px -> +653px */}
          <path d="M 2116 35 C 2129 102, 2240 102, 2253 35" stroke="#090d0c" strokeWidth="9.5" />
          <path d="M 2116 35 C 2129 102, 2240 102, 2253 35" stroke="#222e2a" strokeWidth="5.5" />

          {/* Outer wide-screen loop: +857px -> +1132px */}
          <path d="M 2457 34 C 2477 128, 2712 128, 2732 34" stroke="#080c0b" strokeWidth="12" />
          <path d="M 2457 34 C 2477 128, 2712 128, 2732 34" stroke="#1d2824" strokeWidth="7.5" />
          <path d="M 2459 34 C 2479 126, 2710 126, 2730 34" stroke="#476659" strokeWidth="1.5" opacity="0.55" />

          {/* Outer emerald-sheen wide-screen loop: +927px -> +1269px */}
          <path d="M 2527 36 C 2561 156, 2835 156, 2869 36" stroke="#070a09" strokeWidth="8.5" />
          <path d="M 2527 36 C 2561 156, 2835 156, 2869 36" stroke="#00ff88" strokeOpacity="0.28" strokeWidth="1.5" />
        </g>
      </svg>
      {/* Dark cluttered analog room background */}
      <div className="absolute inset-0 pointer-events-none z-0 overflow-hidden" aria-hidden="true">
        <img
          src={contactRoomBg}
          alt=""
          width={1344}
          height={756}
          loading="lazy"
          decoding="async"
          className="w-full h-full object-cover object-center opacity-85"
        />
        {/* Moody vignette + right-side darkening so typography stays razor-sharp */}
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(90deg, rgba(4,9,7,0.38) 0%, rgba(4,9,7,0.52) 48%, rgba(4,8,6,0.78) 100%)",
          }}
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(180deg, rgba(3,7,5,0.55) 0%, transparent 18%, transparent 82%, rgba(3,7,5,0.65) 100%)",
          }}
        />
      </div>

      {/* Subtle Green Stripes SVG strictly in outer margins on wide screens (never behind text) */}
      <div className="hidden xl:block absolute inset-0 pointer-events-none z-[2] overflow-hidden" aria-hidden="true">
        <img
          src={contactStripes}
          alt=""
          width={112}
          height={150}
          className="absolute left-0 top-0 h-full w-auto -translate-x-[74%] 2xl:-translate-x-[48%] opacity-50 select-none"
          loading="lazy"
          decoding="async"
        />
        <img
          src={contactStripes}
          alt=""
          width={112}
          height={150}
          className="absolute right-0 top-0 h-full w-auto translate-x-[74%] 2xl:translate-x-[48%] opacity-50 select-none"
          loading="lazy"
          decoding="async"
        />
      </div>

      {/* Draped dark studio cables across the 4 corners */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1440 640"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 w-full h-full z-[5] hidden sm:block"
      >
        <defs>
          <filter id="cable-shadow" x="-10%" y="-10%" width="120%" height="120%">
            <feDropShadow dx="0" dy="6" stdDeviation="6" floodColor="#000000" floodOpacity="0.75" />
          </filter>
        </defs>

        {/* Bottom-left cables */}
        <g filter="url(#cable-shadow)" fill="none" strokeLinecap="round">
          <path d="M -20 492 C 92 508, 172 560, 260 660" stroke="#0a0f0e" strokeWidth="15" />
          <path d="M -20 492 C 92 508, 172 560, 260 660" stroke="#1d2723" strokeWidth="9.5" />
          <path d="M -20 490 C 92 506, 172 558, 260 658" stroke="#39574b" strokeWidth="1.6" opacity="0.6" />

          <path d="M -20 554 C 68 570, 126 595, 190 660" stroke="#0a0e0d" strokeWidth="9" />
          <path d="M -20 554 C 68 570, 126 595, 190 660" stroke="#00ff88" strokeOpacity="0.22" strokeWidth="1.4" />
        </g>

        {/* Bottom-right cables */}
        <g filter="url(#cable-shadow)" fill="none" strokeLinecap="round">
          <path d="M 1460 472 C 1338 492, 1268 552, 1188 660" stroke="#0a0f0e" strokeWidth="16" />
          <path d="M 1460 472 C 1338 492, 1268 552, 1188 660" stroke="#1c2622" strokeWidth="10" />
          <path d="M 1460 470 C 1338 490, 1268 550, 1188 658" stroke="#3b5b4e" strokeWidth="1.8" opacity="0.62" />

          <path d="M 1460 544 C 1368 558, 1316 594, 1262 660" stroke="#080c0b" strokeWidth="8.5" />
          <path d="M 1460 544 C 1368 558, 1316 594, 1262 660" stroke="#00ff88" strokeOpacity="0.24" strokeWidth="1.4" />
        </g>
      </svg>

      <div className="w-full max-w-[1020px] mx-auto px-6 relative z-10">
        <AnimatedSection>
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 sm:gap-6 md:gap-6 items-center md:items-end">
            {/* Left Column: Dual-Monitor Retro PC Desk Setup */}
            <div className="md:col-span-6 lg:col-span-7 flex justify-center md:justify-start">
              <RetroComputerBuddy onHighlightCTA={triggerCtaPulse} />
            </div>

            {/* Right Column: Right-aligned Title, Subtitle, CTA & Socials */}
            <div className="md:col-span-6 lg:col-span-5 md:self-center md:pb-24 lg:pb-28 flex flex-col items-center md:items-end text-center md:text-right">
              {/* Title */}
              <h2 className="font-boldonse text-2xl sm:text-3xl lg:text-[36px] text-white mb-6 sm:mb-7 tracking-wide flex flex-col items-center md:items-end gap-3 sm:gap-4 leading-[1.35] drop-shadow-[0_4px_18px_rgba(0,0,0,0.85)]">
                <span className="block md:whitespace-nowrap">{t("contact.title_line1")}</span>
                <span className="block md:whitespace-nowrap">{t("contact.title_line2")}</span>
              </h2>

              {/* Subtitle */}
              <p className="text-neutral-200/90 text-sm sm:text-base md:text-lg mb-8 sm:mb-9 font-normal max-w-md drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)] leading-relaxed">
                <span className="block font-semibold text-[#00ff88] drop-shadow-[0_0_12px_rgba(0,255,136,0.6)]">
                  {t("contact.subtitle_line1")}
                </span>
                <span className="block">{t("contact.subtitle_line2")}</span>
              </p>

              {/* WhatsApp CTA Button */}
              <a
                href={whatsappLink}
                target="_blank"
                rel="noopener noreferrer"
                className={`inline-flex items-center gap-3.5 px-8 sm:px-10 py-3.5 sm:py-4 bg-[#008753] hover:bg-[#009e60] text-white rounded-none text-base sm:text-lg font-bold shadow-[0_10px_30px_rgba(0,135,83,0.45)] hover:shadow-[0_15px_40px_rgba(0,135,83,0.65)] transition-all duration-300 hover:scale-105 active:scale-95 ${
                  highlightCta ? "ring-2 ring-[#ccff00] ring-offset-2 ring-offset-[#060908] scale-105" : ""
                }`}
              >
                <WhatsAppIcon className="w-6 h-6 sm:w-7 sm:h-7 text-white shrink-0" />
                <span>{t("contact.cta_whatsapp")}</span>
              </a>

              {/* Social Media Icons directly below WhatsApp button */}
              <div className="flex items-center justify-center md:justify-end gap-4 sm:gap-5 mt-6 sm:mt-8">
                {[
                  { href: settings.instagram_url, label: "Instagram", Icon: Instagram },
                  { href: settings.linkedin_url, label: "LinkedIn", Icon: Linkedin },
                  { href: settings.behance_url, label: "Behance", Icon: BehanceIcon },
                ].map(({ href, label, Icon }) => (
                  <a
                    key={label}
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={label}
                    className="w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-[#0a0f0d]/90 border border-white/25 flex items-center justify-center text-white/85 hover:text-white hover:border-[#ccff00] hover:scale-110 active:scale-95 transition-all duration-200 shadow-lg backdrop-blur-sm"
                  >
                    <Icon className="w-5 h-5" />
                  </a>
                ))}
              </div>
            </div>
          </div>
        </AnimatedSection>
      </div>
      {/* Mobile-only bottom fade gradient */}
      <div
        aria-hidden="true"
        className="md:hidden pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black via-black/60 to-transparent z-[4]"
      />
    </section>
  );
};

export default Contact;
