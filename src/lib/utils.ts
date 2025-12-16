import { clsx, type ClassValue } from "clsx";
import { createJSONStorage } from "jotai/utils";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const localJsonStorage = createJSONStorage<any>(() => localStorage);
