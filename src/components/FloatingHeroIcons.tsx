import { memo, useRef, useState, type CSSProperties, type RefObject } from "react";
import saturnSvg from "@/assets/redesign/floating/saturn.svg";
import splatStarSvg from "@/assets/redesign/floating/splat-star.svg";
import sharpStarSvg from "@/assets/redesign/floating/sharp-star.svg";
import eyeTriangleSvg from "@/assets/redesign/floating/eye-triangle.svg";

interface FloatingIconConfig {
  id: string;
  src: string;
  width: number;
  height: number;
  positionClass: string;
  sizeClass: string;
  popDelay: string;
  floatDuration: string;
  floatDelay: string;
}

const FLOATING_ICONS: readonly FloatingIconConfig[] = [
  {
    id: "saturn",
    src: saturnSvg,
    width: 276,
    height: 170,
    positionClass: "left-[4%] sm:left-[7%] md:left-[10%] top-[10%] sm:top-[12%]",
    sizeClass: "w-20 sm:w-28 md:w-36",
    popDelay: "220ms",
    floatDuration: "6.4s",
    floatDelay: "0s",
  },
  {
    id: "splat-star",
    src: splatStarSvg,
    width: 152,
    height: 170,
    positionClass: "right-[5%] sm:right-[9%] md:right-[13%] top-[12%] sm:top-[14%]",
    sizeClass: "w-11 sm:w-16 md:w-20",
    popDelay: "290ms",
    floatDuration: "5.6s",
    floatDelay: "0.4s",
  },
  {
    id: "sharp-star",
    src: sharpStarSvg,
    width: 170,
    height: 170,
    positionClass: "left-[3%] sm:left-[6%] md:left-[9%] top-[34%] sm:top-[38%]",
    sizeClass: "w-12 sm:w-16 md:w-20",
    popDelay: "360ms",
    floatDuration: "6.9s",
    floatDelay: "0.8s",
  },
  {
    id: "eye-triangle",
    src: eyeTriangleSvg,
    width: 193,
    height: 170,
    positionClass: "right-[4%] sm:right-[7%] md:right-[10%] top-[32%] sm:top-[36%]",
    sizeClass: "w-14 sm:w-20 md:w-24",
    popDelay: "430ms",
    floatDuration: "6.1s",
    floatDelay: "0.2s",
  },
];

interface FloatingHeroIconsProps {
  containerRef: RefObject<HTMLElement>;
}

interface DragState {
  id: string;
  startClientX: number;
  startClientY: number;
  startOffsetX: number;
  startOffsetY: number;
  minDx: number;
  maxDx: number;
  minDy: number;
  maxDy: number;
}

const FloatingHeroIcons = ({ containerRef }: FloatingHeroIconsProps) => {
  const [offsets, setOffsets] = useState<Record<string, { x: number; y: number }>>({});
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [zOrder, setZOrder] = useState<Record<string, number>>({});
  const zCounterRef = useRef(15);
  const dragRef = useRef<DragState | null>(null);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>, id: string) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);

    const current = offsets[id] ?? { x: 0, y: 0 };
    const iconRect = e.currentTarget.getBoundingClientRect();
    const containerRect = containerRef.current?.getBoundingClientRect();

    let minDx = -300;
    let maxDx = 300;
    let minDy = -300;
    let maxDy = 300;

    if (containerRect) {
      minDx = containerRect.left - iconRect.left;
      maxDx = containerRect.right - iconRect.right;
      minDy = containerRect.top - iconRect.top;
      maxDy = containerRect.bottom - iconRect.bottom;
    }

    zCounterRef.current += 1;
    setZOrder((prev) => ({ ...prev, [id]: zCounterRef.current }));
    setDraggingId(id);

    dragRef.current = {
      id,
      startClientX: e.clientX,
      startClientY: e.clientY,
      startOffsetX: current.x,
      startOffsetY: current.y,
      minDx,
      maxDx,
      minDy,
      maxDy,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>, id: string) => {
    const drag = dragRef.current;
    if (!drag || drag.id !== id) return;

    const rawDx = e.clientX - drag.startClientX;
    const rawDy = e.clientY - drag.startClientY;
    const clampedDx = Math.max(drag.minDx, Math.min(drag.maxDx, rawDx));
    const clampedDy = Math.max(drag.minDy, Math.min(drag.maxDy, rawDy));

    setOffsets((prev) => ({
      ...prev,
      [id]: {
        x: drag.startOffsetX + clampedDx,
        y: drag.startOffsetY + clampedDy,
      },
    }));
  };

  const endDrag = (e: React.PointerEvent<HTMLDivElement>, id: string) => {
    if (dragRef.current?.id === id) {
      dragRef.current = null;
      setDraggingId(null);
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    }
  };

  return (
    <>
      {FLOATING_ICONS.map((item) => {
        const offset = offsets[item.id] ?? { x: 0, y: 0 };
        const isDragging = draggingId === item.id;
        const zIndex = isDragging ? 30 : (zOrder[item.id] ?? 15);
        const floatStyle = {
          "--float-duration": item.floatDuration,
          "--float-delay": item.floatDelay,
          animationPlayState: isDragging ? "paused" : "running",
        } as CSSProperties;

        return (
          <div
            key={item.id}
            data-floating-icon={item.id}
            onPointerDown={(e) => handlePointerDown(e, item.id)}
            onPointerMove={(e) => handlePointerMove(e, item.id)}
            onPointerUp={(e) => endDrag(e, item.id)}
            onPointerCancel={(e) => endDrag(e, item.id)}
            className={`absolute ${item.positionClass} ${item.sizeClass} select-none touch-none cursor-grab active:cursor-grabbing`}
            style={{
              zIndex,
              transform: `translate3d(${offset.x}px, ${offset.y}px, 0)`,
            }}
          >
            <div
              className="animate-hero-icon-pop"
              style={{ animationDelay: item.popDelay }}
            >
              <div
                className={
                  isDragging
                    ? "animate-hero-icon-pickup drop-shadow-[0_18px_22px_rgba(0,0,0,0.65)] drop-shadow-[0_0_20px_rgba(0,255,136,0.55)]"
                    : "transition-[transform,filter] duration-300 ease-out hover:scale-110"
                }
              >
                <div
                  className={`animate-hero-icon-float transition-opacity duration-200 ${
                    isDragging
                      ? "opacity-100"
                      : "opacity-90 hover:opacity-100 drop-shadow-[0_0_10px_rgba(0,255,136,0.22)] hover:drop-shadow-[0_0_16px_rgba(0,255,136,0.45)]"
                  }`}
                  style={floatStyle}
                >
                  <img
                    src={item.src}
                    alt=""
                    aria-hidden="true"
                    width={item.width}
                    height={item.height}
                    draggable={false}
                    loading="eager"
                    decoding="async"
                    className="w-full h-auto block pointer-events-none select-none"
                  />
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </>
  );
};

export default memo(FloatingHeroIcons);
