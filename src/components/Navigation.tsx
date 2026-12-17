import { useState, useEffect, memo } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import logo from "@/assets/logo.png";
import { useLanguage } from "@/contexts/LanguageContext";

const Navigation = () => {
  const [isScrolled, setIsScrolled] = useState(false);

  const { language, setLanguage } = useLanguage();
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    let rafId = 0;
    let ticking = false;

    const updateOnScroll = () => {
      ticking = false;
      setIsScrolled(window.scrollY > 40);
    };

    const handleScroll = () => {
      if (!ticking) {
        ticking = true;
        rafId = window.requestAnimationFrame(updateOnScroll);
      }
    };

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", handleScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  const handleLogoClick = () => {
    if (location.pathname !== "/") {
      navigate("/");
    } else {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 pt-5 pb-3 px-4 sm:py-4 sm:px-12 transition-all duration-300">
      <div className="max-w-7xl mx-auto flex items-center justify-center sm:justify-between relative">
        {/* Logo — Centralizada e maior no mobile (< 640px), esquerda no sm+/desktop */}
        <button
          onClick={handleLogoClick}
          className={`hover:opacity-80 transition-all duration-500 active:scale-95 flex items-center ${
            isScrolled ? "max-md:opacity-0 max-md:pointer-events-none max-md:scale-90" : "opacity-100 pointer-events-auto scale-100"
          }`}
        >
          <img
            src={logo}
            alt="Pecin Design"
            width={1429}
            height={657}
            decoding="async"
            className="h-[46px] sm:h-8 w-auto drop-shadow-md"
          />
        </button>

        {/* Mobile (< 640px): Seletor discreto no canto superior direito para manter logo centralizada em destaque */}
        <button
          type="button"
          onClick={() => setLanguage(language === "pt" ? "en" : "pt")}
          aria-label="Alternar idioma"
          className={`sm:hidden absolute right-0 top-1/2 -translate-y-1/2 px-2 py-1 rounded-full text-[10px] font-semibold tracking-wider uppercase bg-white/[0.06] border border-white/10 text-white/55 hover:text-white transition-all duration-500 ${
            isScrolled ? "opacity-0 pointer-events-none scale-90" : "opacity-100 pointer-events-auto scale-100"
          }`}
        >
          {language.toUpperCase()}
        </button>

        {/* Right: Language Switcher (PT / EN) — sm+ / desktop */}
        <div
          className={`hidden sm:flex items-center gap-1 bg-[#141517]/80 backdrop-blur-md border border-white/20 rounded-full p-1 shadow-md transition-all duration-500 ${
            isScrolled ? "max-md:opacity-0 max-md:pointer-events-none max-md:scale-90" : "opacity-100 pointer-events-auto scale-100"
          }`}
        >
          <button
            onClick={() => setLanguage("pt")}
            className={`px-2.5 py-1 rounded-full text-xs font-bold transition-all duration-200 ${
              language === "pt"
                ? "bg-[#ccff00] text-black shadow-sm"
                : "text-white/70 hover:text-white"
            }`}
          >
            PT
          </button>
          <button
            onClick={() => setLanguage("en")}
            className={`px-2.5 py-1 rounded-full text-xs font-bold transition-all duration-200 ${
              language === "en"
                ? "bg-[#ccff00] text-black shadow-sm"
                : "text-white/70 hover:text-white"
            }`}
          >
            EN
          </button>
        </div>
      </div>
    </nav>
  );
};

export default memo(Navigation);
