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

    // Hero
    "hero.box_line1": "brand designer,",
    "hero.box_line2": "diretor de arte.",
    "hero.cta_whatsapp": "Fale comigo!",
    "hero.intro_p1": "Opa, tudo bom? ",
    "hero.intro_highlight1": "Leonardo Pecin",
    "hero.intro_p2": " aqui, sou apaixonado em dar vida",
    "hero.intro_p2_b": "a ",
    "hero.intro_highlight2": "todo tipo de projeto",
    "hero.intro_p3": ", dá uma olhada na minha bagagem:",

    // Projects / Portfolio
    "projects.title": "Portfólio",
    "projects.title_small": "MEUS",
    "projects.title_large": "TRABALHOS",
    "projects.view_full": "Portfólio Completo",
    "projects.loading": "Carregando projetos...",
    "projects.empty": "Nenhum projeto disponível.",
    "projects.about_project": "Sobre o Projeto",
    "projects.software_used": "Softwares Utilizados",
    "projects.notes": "Observações e Autoria",
    "projects.detail": "Detalhe",

    // Contact
    "contact.title_line1": "Estou disponível",
    "contact.title_line2": "para trabalho",
    "contact.subtitle_line1": "Tem um projeto em mente?",
    "contact.subtitle_line2": "Fale comigo por WhatsApp.",
    "contact.cta_whatsapp": "Chamar no WhatsApp",

    // Floating
    "floating.whatsapp": "Fale no WhatsApp",
    "floating.peek_cta": "Converse comigo\npara saber mais!",
    "floating.peek_aria": "Ir até o Pecê na seção de contato",
  },
  en: {
    // Navigation
    "nav.projects": "Portfolio",

    // Hero
    "hero.box_line1": "brand designer,",
    "hero.box_line2": "art director.",
    "hero.cta_whatsapp": "Let's talk!",
    "hero.intro_p1": "Hey, what's up? ",
    "hero.intro_highlight1": "Leonardo Pecin",
    "hero.intro_p2": " here, I'm passionate about bringing",
    "hero.intro_p2_b": "",
    "hero.intro_highlight2": "all kinds of projects",
    "hero.intro_p3": " to life — take a look at my work:",

    // Projects / Portfolio
    "projects.title": "Portfolio",
    "projects.title_small": "MY",
    "projects.title_large": "WORKS",
    "projects.view_full": "Full Portfolio",
    "projects.loading": "Loading projects...",
    "projects.empty": "No projects available.",
    "projects.about_project": "About the Project",
    "projects.software_used": "Software Used",
    "projects.notes": "Notes & Credits",
    "projects.detail": "Detail",

    // Contact
    "contact.title_line1": "I'm available",
    "contact.title_line2": "for work",
    "contact.subtitle_line1": "Have a project in mind?",
    "contact.subtitle_line2": "Reach me on WhatsApp.",
    "contact.cta_whatsapp": "Chat on WhatsApp",

    // Floating
    "floating.whatsapp": "Chat on WhatsApp",
    "floating.peek_cta": "Chat with me\nto learn more!",
    "floating.peek_aria": "Jump down to Pecê in the contact section",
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
