import type { Raridade } from "./types";

export const RARITY_META: Record<
  Raridade,
  {
    label: string;
    pluralLabel: string;
    total: number;
    cardGradient: string;
    cardBorderActive: string;
    cardBorderIdle: string;
    innerFrameActive: string;
    badgeClass: string;
    accentText: string;
  }
> = {
  classica: {
    label: "Clássica",
    pluralLabel: "Clássicas",
    total: 21,
    cardGradient:
      "from-[#3a2824] via-[#261a1b] to-[#1a1114]",
    cardBorderActive:
      "border-[#c8a46b]/70 shadow-[0_6px_20px_-6px_rgba(200,164,107,0.35)]",
    cardBorderIdle: "border-white/10",
    innerFrameActive: "border-[#c8a46b]/45",
    badgeClass: "bg-[#c8a46b]/15 text-[#ead0a3] border-[#c8a46b]/35",
    accentText: "text-[#e6c999]",
  },
  rara: {
    label: "Rara",
    pluralLabel: "Raras",
    total: 14,
    cardGradient:
      "from-[#223047] via-[#1a2033] to-[#131522]",
    cardBorderActive:
      "border-[#7fb3f5]/70 shadow-[0_6px_20px_-6px_rgba(127,179,245,0.35)]",
    cardBorderIdle: "border-white/10",
    innerFrameActive: "border-[#7fb3f5]/45",
    badgeClass: "bg-[#7fb3f5]/15 text-[#b9d8ff] border-[#7fb3f5]/35",
    accentText: "text-[#a8ceff]",
  },
  lendaria: {
    label: "Lendária",
    pluralLabel: "Lendárias",
    total: 9,
    cardGradient:
      "from-[#4a3519] via-[#2f2014] to-[#1b120e]",
    cardBorderActive:
      "border-[#f4c96b]/85 shadow-[0_8px_24px_-6px_rgba(244,201,107,0.45)]",
    cardBorderIdle: "border-white/10",
    innerFrameActive: "border-[#f4c96b]/55",
    badgeClass: "bg-[#f4c96b]/15 text-[#ffe19c] border-[#f4c96b]/40",
    accentText: "text-[#ffd982]",
  },
};

export function formatCardNumber(numero: number): string {
  return `#${String(numero).padStart(2, "0")}`;
}

export function getCardMonogram(nome: string): string {
  if (nome.includes("(Em breve)")) return "?";
  const words = nome
    .trim()
    .split(/\s+/)
    .filter((w) => w.length > 0);
  if (words.length === 0) return "•";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[words.length - 1][0]}`.toUpperCase();
}
