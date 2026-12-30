"use client";
import { useEffect, useRef } from "react";
/** Plays the animations inside it when it scrolls into view. Without JavaScript everything is simply there. */
export function Seen({ children, className = "", as: Tag = "div" }: { children: React.ReactNode; className?: string; as?: "div" | "ol" | "ul" }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current; if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches || el.getBoundingClientRect().top < innerHeight * 0.9) return;
    el.dataset.seen = "no";
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { el.dataset.seen = "yes"; io.disconnect(); } }, { rootMargin: "0px 0px -14% 0px" });
    io.observe(el); return () => io.disconnect();
  }, []);
  return <Tag ref={ref as never} className={className}>{children}</Tag>;
}
