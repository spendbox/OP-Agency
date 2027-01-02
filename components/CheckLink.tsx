"use client";
import { usePathname } from "next/navigation";
/** Goes to the form on this page, or to the one on the home page when this page has none. */
export function CheckLink() { return <a href={["/about", "/privacy", "/terms"].includes(usePathname()) ? "/#check" : "#check"} className="btn max-sm:px-3 max-sm:text-sm max-[359px]:hidden">Free map check</a>; }
