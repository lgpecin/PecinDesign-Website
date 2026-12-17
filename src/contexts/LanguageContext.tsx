import { createContext, useContext, useState, useEffect, ReactNode } from "react";

type Language = "pt" | "en";

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string) => string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

// Detect user preferred language (default to pt)
const detectLanguage = (): Language => {
  try {
    const saved = localStorage.getItem("preferred-language");
    if (saved === "pt" || saved === "en") return saved;
  } catch {}

  return "pt";
};

const translations: Record<Language, Record<string, string>> = {
  pt: {
    // Navigation
    "nav.projects": "Portfólio",
    "nav.back_home": "Voltar ao Início",

    // Hero
    "hero.greeting": "Opa, tudo bom?",
    "hero.box_line1": "Se você precisa de",
    "hero.box_line2": "design, autoridade",
    "hero.box_line3": "e posicionamento...",
    "hero.cta_whatsapp": "Fale comigo!",
    "hero.ribbon": "designer & diretor de arte",
    "hero.intro_p1": "Prazer, eu me chamo Leo!",
    "hero.intro_p2": "Sou apaixonado por dar vida a projetos através da arte e do design.",
    "hero.outro_p1": "Graduado em Design e pós graduado em Direção de arte, atuo no visual desde 2019 e ",
    "hero.outro_p2": "trabalho desenvolvendo projetos de todo tipo que possa imaginar:",

    // Projects / Portfolio
    "projects.title": "Portfólio",
    "projects.filter_all": "Todos",
    "projects.view_full": "Conheça meu portfólio completo",
    "projects.loading": "Carregando projetos...",
    "projects.empty": "Nenhum projeto disponível nesta categoria.",
    "projects.about_project": "Sobre o Projeto",
    "projects.software_used": "Softwares Utilizados",
    "projects.notes": "Observações e Autoria",
    "projects.detail": "Detalhe",

    // Contact
    "contact.title": "Vamos Conversar?",
    "contact.subtitle": "Tem um projeto em mente? Fale comigo por WhatsApp.",
    "contact.cta_whatsapp": "Chamar no WhatsApp",

    // Footer & Floating
    "footer.rights": "© 2025 Pecin Design. Todos os direitos reservados.",
    "floating.whatsapp": "Fale no WhatsApp",
  },
  en: {
    // Navigation
    "nav.projects": "Portfolio",
    "nav.back_home": "Back to Home",

    // Hero
    "hero.greeting": "Hey, what's up?",
    "hero.box_line1": "If you need",
    "hero.box_line2": "design, authority",
    "hero.box_line3": "and positioning...",
    "hero.cta_whatsapp": "Let's talk!",
    "hero.ribbon": "designer & art director",
    "hero.intro_p1": "Nice to meet you, I'm Leo!",
    "hero.intro_p2": "I'm passionate about bringing projects to life through art and design.",
    "hero.outro_p1": "Graduated in Design with a post-grad in Art Direction, I've been in the visual arts since 2019 and ",
    "hero.outro_p2": "develop all kinds of creative projects you can imagine:",

    // Projects / Portfolio
    "projects.title": "Portfolio",
    "projects.filter_all": "All",
    "projects.view_full": "Explore full portfolio",
    "projects.loading": "Loading projects...",
    "projects.empty": "No projects available in this category.",
    "projects.about_project": "About the Project",
    "projects.software_used": "Software Used",
    "projects.notes": "Notes & Credits",
    "projects.detail": "Detail",

    // Contact
    "contact.title": "Let's Talk?",
    "contact.subtitle": "Have a project in mind? Reach me on WhatsApp.",
    "contact.cta_whatsapp": "Chat on WhatsApp",

    // Footer & Floating
    "footer.rights": "© 2025 Pecin Design. All rights reserved.",
    "floating.whatsapp": "Chat on WhatsApp",
  },
};

export const LanguageProvider = ({ children }: { children: ReactNode }) => {
  const [language, setLanguageState] = useState<Language>(() => {
    try {
      return detectLanguage();
    } catch {
      return "pt";
    }
  });

  const setLanguage = (lang: Language) => {
    const validLang = lang === "en" ? "en" : "pt";
    setLanguageState(validLang);
    try {
      localStorage.setItem("preferred-language", validLang);
      document.documentElement.lang = validLang;
    } catch {}
  };

  useEffect(() => {
    try {
      document.documentElement.lang = language;
    } catch {}
  }, [language]);

  const t = (key: string): string => {
    try {
      return translations[language]?.[key] ?? translations.pt?.[key] ?? key;
    } catch {
      return key;
    }
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) throw new Error("useLanguage must be used within LanguageProvider");
  return context;
};
