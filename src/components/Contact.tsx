import { useState, useEffect, useRef } from "react";
import { Instagram, Linkedin } from "lucide-react";
import contactStripes from "@/assets/redesign/contact-stripes.svg";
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
    <section id="contact" className="relative py-16 sm:py-24 overflow-hidden bg-[#0d0f11]">
      {/* Green Stripes SVG strictly in outer margins so they NEVER sit behind text */}
      <div className="hidden lg:block absolute inset-0 pointer-events-none z-0 overflow-hidden" aria-hidden="true">
        <img
          src={contactStripes}
          alt=""
          width={112}
          height={150}
          className="absolute left-0 top-0 h-full w-auto -translate-x-[76%] xl:-translate-x-[58%] 2xl:-translate-x-[28%] opacity-85 select-none"
          loading="lazy"
          decoding="async"
        />
        <img
          src={contactStripes}
          alt=""
          width={112}
          height={150}
          className="absolute right-0 top-0 h-full w-auto translate-x-[76%] xl:translate-x-[58%] 2xl:translate-x-[28%] opacity-85 select-none"
          loading="lazy"
          decoding="async"
        />
      </div>

      <div className="max-w-4xl mx-auto px-6 relative z-10">
        <AnimatedSection>
          <div className="grid grid-cols-1 md:grid-cols-12 gap-10 md:gap-8 items-center">
            {/* Left Column: Interactive Retro CRT Computer */}
            <div className="md:col-span-6 lg:col-span-5 flex justify-center md:justify-start">
              <RetroComputerBuddy onHighlightCTA={triggerCtaPulse} />
            </div>

            {/* Right Column: Right-aligned Title, Subtitle, CTA & Socials */}
            <div className="md:col-span-6 lg:col-span-7 flex flex-col items-center md:items-end text-center md:text-right">
              {/* Title */}
              <h2 className="font-boldonse text-2xl sm:text-4xl md:text-[42px] text-white mb-6 sm:mb-7 tracking-wide flex flex-col items-center md:items-end gap-2.5 sm:gap-3.5 leading-[1.35]">
                <span className="block">{t("contact.title_line1")}</span>
                <span className="block">{t("contact.title_line2")}</span>
              </h2>

              {/* Subtitle */}
              <p className="text-neutral-400 text-sm sm:text-base md:text-lg mb-8 sm:mb-9 font-normal max-w-sm">
                {t("contact.subtitle")}
              </p>

              {/* WhatsApp CTA Button */}
              <a
                href={whatsappLink}
                target="_blank"
                rel="noopener noreferrer"
                className={`inline-flex items-center gap-3.5 px-8 sm:px-10 py-3.5 sm:py-4 bg-[#008753] hover:bg-[#009e60] text-white rounded-none text-base sm:text-lg font-bold shadow-[0_10px_30px_rgba(0,135,83,0.4)] hover:shadow-[0_15px_40px_rgba(0,135,83,0.6)] transition-all duration-300 hover:scale-105 active:scale-95 ${
                  highlightCta ? "ring-2 ring-[#ccff00] ring-offset-2 ring-offset-[#0d0f11] scale-105" : ""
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
                    className="w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-[#18191c]/90 border border-white/20 flex items-center justify-center text-white/80 hover:text-white hover:border-[#ccff00] hover:scale-110 active:scale-95 transition-all duration-200 shadow-md"
                  >
                    <Icon className="w-5 h-5" />
                  </a>
                ))}
              </div>
            </div>
          </div>
        </AnimatedSection>
      </div>
    </section>
  );
};

export default Contact;
