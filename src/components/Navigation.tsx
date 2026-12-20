import { memo } from "react";
import { useLanguage } from "@/contexts/LanguageContext";

const Navigation = () => {
  const { language, setLanguage } = useLanguage();

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 pt-4 px-4 sm:py-4 sm:px-10 pointer-events-none">
      <div className="max-w-7xl mx-auto flex items-center justify-end">
        {/* Language Switcher (PT / EN) */}
        <div className="animate-hero-nav pointer-events-auto flex items-center gap-1 bg-[#141517]/85 backdrop-blur-md border border-white/20 rounded-full p-1 shadow-md">
          <button
            type="button"
            onClick={() => setLanguage("pt")}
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
    </nav>
  );
};

export default memo(Navigation);
