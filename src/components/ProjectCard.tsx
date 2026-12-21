import { useState } from "react";
import { Skeleton } from "./ui/skeleton";
import { Loader2 } from "lucide-react";

interface ProjectCardProps {
  title: string;
  category: string;
  image: string;
  description: string;
  onClick?: () => void;
  isLoading?: boolean;
  isOpening?: boolean;
}

const ProjectCard = ({
  title,
  category,
  image,
  onClick,
  isLoading,
  isOpening = false,
}: ProjectCardProps) => {
  const [imageLoaded, setImageLoaded] = useState(false);

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onClick}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onClick?.();
        }
      }}
      aria-label={`${title} - ${category}`}
      className="group relative cursor-pointer select-none pt-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#00ff88] focus-visible:ring-offset-4 [perspective:900px]"
    >
      {/* Transform wrapper: enlarges, slightly rotates, and emits luminous glow on hover */}
      <div className="transition-all duration-300 ease-out will-change-transform group-hover:scale-[1.06] group-hover:-rotate-[2.5deg] group-hover:drop-shadow-[0_18px_30px_rgba(0,255,136,0.36)]">
        {/* Top-left Folder Tab */}
        <div
          className="w-[46%] h-5 sm:h-6 bg-[#1c2220] border-t border-l border-r border-black/20 pl-2.5 flex items-center transition-colors duration-300 group-hover:border-[#00ff88]/50"
          style={{ clipPath: "polygon(0 0, 82% 0, 100% 100%, 0 100%)" }}
        >
          <span
            className={`w-5 sm:w-6 h-[3px] transition-all duration-300 ${
              isOpening
                ? "bg-[#ccff00] shadow-[0_0_12px_#ccff00]"
                : "bg-[#00ff88] group-hover:bg-[#ccff00] group-hover:shadow-[0_0_12px_#ccff00]"
            }`}
          />
        </div>

        {/* Folder Body */}
        <div className="relative w-full aspect-[4/3]">
          {/* Back Plate */}
          <div
            className={`absolute inset-0 bg-[#171c1a] border transition-all duration-300 ${
              isOpening
                ? "border-[#00ff88]/70 brightness-110 shadow-[0_18px_36px_rgba(0,0,0,0.28)]"
                : "border-black/25 shadow-[0_10px_24px_rgba(0,0,0,0.14)] group-hover:border-[#00ff88]/70 group-hover:brightness-110 group-hover:shadow-[0_16px_32px_rgba(0,0,0,0.22)]"
            }`}
          />

        {/* Secondary Paper Sheet (depth accent behind thumbnail) */}
        <div
          aria-hidden="true"
          className={`absolute inset-x-4 top-2 bottom-6 bg-[#e8ecea] border border-black/10 transition-transform duration-300 ease-out origin-bottom ${
            isOpening
              ? "-translate-y-6 rotate-[4.5deg]"
              : "rotate-[2deg] group-hover:-translate-y-3 group-hover:rotate-[3.5deg]"
          }`}
        />

        {/* Project Thumbnail Sheet peeking out of the folder */}
        <div
          className={`absolute inset-x-2.5 sm:inset-x-3 top-1.5 bottom-4 overflow-hidden bg-neutral-900 border shadow-md transition-all duration-300 ease-out origin-bottom ${
            isOpening
              ? "-translate-y-8 sm:-translate-y-10 scale-[1.06] rotate-0 border-[#ccff00] ring-2 ring-[#ccff00] shadow-[0_18px_36px_rgba(0,0,0,0.35)]"
              : "border-white/15 group-hover:-translate-y-4 sm:group-hover:-translate-y-5 group-hover:-rotate-1 group-hover:shadow-xl"
          }`}
        >
          {!imageLoaded && (
            <Skeleton className="absolute inset-0 w-full h-full rounded-none bg-neutral-800" />
          )}
          <img
            src={image}
            alt={`${title} - ${category}`}
            className={`w-full h-full object-cover transition-opacity duration-300 ${
              !imageLoaded ? "opacity-0" : "opacity-100"
            }`}
            loading="lazy"
            decoding="async"
            width="600"
            height="450"
            onLoad={() => setImageLoaded(true)}
          />
          {isLoading && (
            <div className="absolute inset-0 bg-black/55 backdrop-blur-[2px] flex items-center justify-center">
              <Loader2 className="w-6 h-6 text-[#ccff00] animate-spin" />
            </div>
          )}
        </div>

        {/* Front Folder Flap (3D hinged pocket) */}
        <div
          className={`absolute inset-x-0 bottom-0 h-[46%] bg-[#0e1110] border-t-2 px-3 sm:px-3.5 py-2 sm:py-2.5 flex flex-col justify-end transition-all duration-300 ease-out origin-bottom shadow-[0_-6px_18px_rgba(0,0,0,0.35)] ${
            isOpening
              ? "border-[#ccff00] bg-[#131917] shadow-[0_-6px_24px_rgba(0,255,136,0.32)] [transform:rotateX(-34deg)]"
              : "border-[#00ff88]/50 group-hover:border-[#ccff00] group-hover:bg-[#131917] group-hover:shadow-[0_-6px_24px_rgba(0,255,136,0.32)] group-hover:[transform:rotateX(-16deg)]"
          }`}
        >
          <span className="text-[9px] sm:text-[10px] font-bold text-[#00ff88] tracking-wider uppercase block leading-tight mb-0.5 truncate">
            {category}
          </span>
          <h3 className="text-[11px] sm:text-xs md:text-sm font-bold text-white leading-snug line-clamp-1">
            {title}
          </h3>
        </div>
        </div>
      </div>
    </div>
  );
};

export default ProjectCard;
