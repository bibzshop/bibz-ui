import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/** clsx + tailwind-merge — the shadcn class combiner (FRONTEND_SPEC §3). */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
