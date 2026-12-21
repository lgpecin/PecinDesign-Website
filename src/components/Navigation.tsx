import { memo, useEffect, useState } from "react";
import { useLanguage } from "@/contexts/LanguageContext";

const Navigation = () => {
  const { language, setLanguage } = useLanguage();
  const [isHeroVisible, setIsHeroVisible] = useState(true);

  useEffect(() => {
    const heroEl = document.getElementById("hero");
    if (!heroEl) {
      setIsHeroVisible(true);
      return;
    }

    if (typeof IntersectionObserver !== "undefined") {
      const observer = new IntersectionObserver(
        ([entry]) => {
          setIsHeroVisible(entry.isIntersecting);
        },
        { threshold: 0.08 }
      );
      observer.observe(heroEl);
      return () => observer.disconnect();
    }

    const onScroll = () => {
      const rect = heroEl.getBoundingClientRect();
      setIsHeroVisible(rect.bottom > rect.height * 0.08);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 pt-4 px-4 sm:py-4 sm:px-10 pointer-events-none">
      <div className="max-w-7xl mx-auto flex items-center justify-end">
        {/* Language Switcher (PT / EN) — visible only while inside Hero section */}
        <div
          data-testid="language-switcher"
          className={`transition-[opacity,transform] duration-300 ease-out ${
            isHeroVisible
              ? "opacity-100 translate-y-0 pointer-events-auto"
              : "opacity-0 -translate-y-3 pointer-events-none"
          }`}
        >
          <div className="animate-hero-nav flex items-center gap-1 bg-[#141517]/85 backdrop-blur-md border border-white/20 rounded-full p-1 shadow-md">
            <button
              type="button"
              onClick={() => setLanguage("pt")}
              tabIndex={isHeroVisible ? 0 : -1}
              className={`px-2.5 py-1 rounded-full text-xs font-bold transition-all duration-200 ${
                language === "pt"
                  ? "bg-[#ccff00] text-black shadow-sm"
                  : "text-white/75 hover:text-white"
              }`}
            >
              PT
            </button>
            <button
              type="button"
              onClick={() => setLanguage("en")}
              tabIndex={isHeroVisible ? 0 : -1}
              className={`px-2.5 py-1 rounded-full text-xs font-bold transition-all duration-200 ${
                language === "en"
                  ? "bg-[#ccff00] text-black shadow-sm"
                  : "text-white/75 hover:text-white"
              }`}
            >
              EN
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
};

export default memo(Navigation);
