"use client";
import { useEffect, useRef, useState } from "react";
/** Shows the still picture at once; the 3D pack loads only when it scrolls near. */
export function Viewer({ shape, src, alt, hint, eager }: { shape: "none" | "jar" | "bottle"; src: string; alt: string; hint: string; eager?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [live, setLive] = useState(false);
  useEffect(() => {
    const c = ref.current; if (!c || shape === "none") return;
    let off = () => {}, gone = false;
    const io = new IntersectionObserver(async ([e]) => {
      if (!e.isIntersecting) return; io.disconnect();
      try { const { mountViewer } = await import("@/lib/viewer3d"); if (gone) return; const v = await mountViewer(c, shape); if (gone) v.dispose(); else { off = v.dispose; setLive(true); } } catch { /* no WebGL: the picture stays */ }
    }, { rootMargin: "120px" });
    io.observe(c);
    return () => { gone = true; io.disconnect(); off(); };
  }, [shape]);
  return (
    <div className={"viewer" + (live ? " live" : "")} data-shape={shape}>
      <img src={src} alt={alt} loading={eager ? "eager" : "lazy"} decoding="async" />
      {shape !== "none" && <><canvas ref={ref} tabIndex={live ? 0 : -1} role="img" aria-label={`${alt} – ${hint}`} /><span className="hint" aria-hidden="true">{hint}</span></>}
    </div>
  );
}
