"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeftRight,
  Check,
  Loader2,
  Minus,
  Search,
  Sparkles,
} from "lucide-react";
import type { Figurinha, Raridade } from "@/lib/types";
import {
  formatCardNumber,
  getCardMonogram,
  RARITY_META,
} from "@/lib/rarity";

interface CardGridProps {
  figurinhas: Figurinha[];
  initialAlbum: Record<number, number>;
  tiktokHandle: string;
}

type StatusFilter = "todas" | "faltam" | "tenho" | "repetidas";
const RARITY_TABS: Raridade[] = ["classica", "rara", "lendaria"];

export function CardGrid({
  figurinhas,
  initialAlbum,
  tiktokHandle,
}: CardGridProps) {
  const [album, setAlbum] = useState<Record<number, number>>(initialAlbum);
  const [savingIds, setSavingIds] = useState<Record<number, boolean>>({});
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);

  const [activeTab, setActiveTab] = useState<Raridade>("classica");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("todas");
  const [query, setQuery] = useState("");

  const stats = useMemo(() => {
    let totalTenho = 0;
    let totalRepetidas = 0;
    const byRarity: Record<Raridade, number> = {
      classica: 0,
      rara: 0,
      lendaria: 0,
    };

    for (const fig of figurinhas) {
      const qty = album[fig.id] ?? 0;
      if (qty >= 1) {
        totalTenho += 1;
        byRarity[fig.raridade] += 1;
      }
      if (qty > 1) {
        totalRepetidas += qty - 1;
      }
    }

    return { totalTenho, totalRepetidas, byRarity };
  }, [album, figurinhas]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return figurinhas.filter((fig) => {
      // Se o usuário digitou busca, busca em todas as raridades; caso contrário filtra pela aba ativa
      if (!q && fig.raridade !== activeTab) {
        return false;
      }

      const qty = album[fig.id] ?? 0;
      if (statusFilter === "faltam" && qty > 0) return false;
      if (statusFilter === "tenho" && qty === 0) return false;
      if (statusFilter === "repetidas" && qty <= 1) return false;

      if (q) {
        const numText = formatCardNumber(fig.numero);
        const matchName = fig.nome.toLowerCase().includes(q);
        const matchNum =
          numText.includes(q) || String(fig.numero).includes(q);
        if (!matchName && !matchNum) return false;
      }

      return true;
    });
  }, [figurinhas, album, activeTab, statusFilter, query]);

  async function updateQuantity(figurinhaId: number, nextQty: number) {
    const clamped = Math.max(0, Math.min(99, nextQty));
    const prevQty = album[figurinhaId] ?? 0;
    if (clamped === prevQty) return;

    setErrorMsg(null);
    setAlbum((curr) => {
      const copy = { ...curr };
      if (clamped === 0) {
        delete copy[figurinhaId];
      } else {
        copy[figurinhaId] = clamped;
      }
      return copy;
    });

    setSavingIds((curr) => ({ ...curr, [figurinhaId]: true }));

    try {
      const res = await fetch("/api/album", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ figurinhaId, quantidade: clamped }),
      });

      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(data.error ?? "Erro ao salvar carta.");
      }

      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 1400);
    } catch (err) {
      setAlbum((curr) => {
        const copy = { ...curr };
        if (prevQty === 0) {
          delete copy[figurinhaId];
        } else {
          copy[figurinhaId] = prevQty;
        }
        return copy;
      });
      setErrorMsg(
        err instanceof Error ? err.message : "Erro ao atualizar sua coleção."
      );
    } finally {
      setSavingIds((curr) => {
        const copy = { ...curr };
        delete copy[figurinhaId];
        return copy;
      });
    }
  }

  const totalCards = figurinhas.length || 44;

  return (
    <div className="space-y-5">
      {/* Cabeçalho centralizado estilo coleção mobile */}
      <section className="px-4 text-center">
        <p className="font-mono text-xs font-medium text-[#c9b4c0]">
          @{tiktokHandle}
        </p>
        <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-[#fbf6ed] sm:text-3xl">
          Coleção de cartas
        </h1>
        <p className="mt-1 text-sm text-[#c4b1bc]">
          Coletados:{" "}
          <strong className="font-bold text-[#fbf6ed]">
            {stats.totalTenho}
          </strong>
          /{totalCards}
          <span className="mx-2 opacity-40">•</span>
          <span className="text-[#f4d48c]">
            {stats.totalRepetidas}{" "}
            {stats.totalRepetidas === 1 ? "repetida" : "repetidas"}
          </span>
        </p>

        <div className="mt-4 flex justify-center">
          <Link
            href="/"
            className="inline-flex w-full max-w-xs items-center justify-center gap-2 rounded-full bg-[#f3ead6] px-5 py-2.5 text-sm font-bold text-[#1c1218] shadow-md transition active:scale-[0.98] hover:bg-white"
          >
            <ArrowLeftRight className="h-4 w-4" />
            <span>Ver trocas no mural</span>
          </Link>
        </div>
      </section>

      {/* Painel arredondado principal */}
      <section className="rounded-t-[28px] border-t border-white/10 bg-[#2a1c26]/95 px-3.5 pt-4 pb-6 shadow-2xl sm:rounded-[28px] sm:border sm:px-6 sm:pt-5">
        {/* Abas de raridade (Clássica / Rara / Lendária) */}
        <div className="grid grid-cols-3 border-b border-white/10 pb-3">
          {RARITY_TABS.map((rar) => {
            const meta = RARITY_META[rar];
            const isActive = activeTab === rar && !query.trim();
            return (
              <button
                key={rar}
                type="button"
                onClick={() => {
                  setActiveTab(rar);
                  setQuery("");
                }}
                className={`relative flex flex-col items-center py-1 transition ${
                  isActive
                    ? "text-[#fbf6ed]"
                    : "text-[#9c8995] hover:text-[#d9cad3]"
                }`}
              >
                <span className="text-sm font-bold sm:text-base">
                  {meta.label}
                </span>
                <span className="mt-0.5 text-xs font-semibold">
                  <span className={isActive ? "text-[#fbf6ed]" : ""}>
                    {stats.byRarity[rar]}
                  </span>
                  <span className="opacity-60">/{meta.total}</span>
                </span>
                {isActive && (
                  <span className="absolute -bottom-3 h-0.5 w-12 rounded-full bg-[#f3ead6]" />
                )}
              </button>
            );
          })}
        </div>

        {/* Busca + filtros rápidos em pills */}
        <div className="mt-4 space-y-2.5">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#9c8995]" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar carta por nome ou #..."
              className="w-full rounded-full border border-white/10 bg-[#1c1219] py-2 pr-4 pl-9 text-base text-[#fbf6ed] placeholder:text-[#8f7c88] outline-none focus:border-[#e6c999]/60 sm:text-sm"
            />
          </div>

          <div className="flex items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  ["todas", "Todas"],
                  ["faltam", "Faltam"],
                  ["tenho", "Tenho"],
                  ["repetidas", "Repetidas"],
                ] as [StatusFilter, string][]
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setStatusFilter(key)}
                  className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                    statusFilter === key
                      ? "bg-[#f3ead6] text-[#1c1218]"
                      : "bg-white/5 text-[#cbbac4] hover:bg-white/10"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <p className="text-[11px] text-[#a795a0]">
            Toque na carta para somar <strong>+1</strong> (2+ vira repetida no
            mural). Use o botão <strong>−</strong> para diminuir.
          </p>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="mt-3 rounded-xl border border-red-400/30 bg-red-950/50 px-3.5 py-2.5 text-xs text-red-200"
          >
            {errorMsg}
          </div>
        )}

        {/* Grade 3 colunas estilo TikTok */}
        {filtered.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-dashed border-white/15 bg-white/[0.02] p-8 text-center text-sm text-[#a795a0]">
            Nenhuma carta encontrada neste filtro.
          </div>
        ) : (
          <div className="mt-5 grid grid-cols-3 gap-x-2.5 gap-y-5 sm:gap-x-4 sm:gap-y-6">
            {filtered.map((fig) => {
              const qty = album[fig.id] ?? 0;
              const isOwned = qty >= 1;
              const isDuplicate = qty >= 2;
              const isSaving = Boolean(savingIds[fig.id]);
              const meta = RARITY_META[fig.raridade];
              const monogram = getCardMonogram(fig.nome);

              return (
                <div key={fig.id} className="flex flex-col items-center">
                  <div className="relative w-full">
                    {/* Botão principal da carta: toque para +1 */}
                    <button
                      type="button"
                      disabled={isSaving || qty >= 99}
                      onClick={() => updateQuantity(fig.id, qty + 1)}
                      aria-label={`Adicionar 1 unidade de ${fig.nome} (atual: ${qty})`}
                      className={`group relative flex aspect-[3/4] w-full touch-manipulation select-none flex-col justify-between overflow-hidden rounded-xl border bg-gradient-to-b p-2 text-left transition duration-150 active:scale-[0.96] ${
                        meta.cardGradient
                      } ${
                        isOwned
                          ? `${meta.cardBorderActive} opacity-100`
                          : `${meta.cardBorderIdle} opacity-45 hover:opacity-75`
                      }`}
                    >
                      {/* Moldura interna decorativa */}
                      <div
                        className={`pointer-events-none absolute inset-1.5 rounded-lg border ${
                          isOwned ? meta.innerFrameActive : "border-white/10"
                        }`}
                      />

                      {/* Topo da carta: número */}
                      <div className="relative z-10 flex items-center justify-between px-1 pt-0.5">
                        <span className="font-mono text-[10px] font-bold tracking-wider text-white/60">
                          {formatCardNumber(fig.numero)}
                        </span>
                      </div>

                      {/* Centro: monograma tipográfico */}
                      <div className="relative z-10 flex flex-1 items-center justify-center">
                        {isSaving ? (
                          <Loader2 className="h-6 w-6 animate-spin text-[#f3ead6]" />
                        ) : (
                          <span
                            className={`select-none font-serif text-2xl font-bold tracking-tight sm:text-3xl ${
                              isOwned ? meta.accentText : "text-white/35"
                            }`}
                          >
                            {monogram}
                          </span>
                        )}
                      </div>

                      {/* Placa inferior com raridade ou repetida */}
                      <div className="relative z-10 mx-0.5 mb-0.5 rounded border border-white/15 bg-black/35 px-1.5 py-0.5 text-center">
                        <span className="block truncate text-[9px] font-bold tracking-wider text-[#f3ead6]/90 uppercase">
                          {isDuplicate
                            ? `+${qty - 1} rep.`
                            : meta.label}
                        </span>
                      </div>
                    </button>

                    {/* Badge flutuante de quantidade no canto superior direito */}
                    {isOwned && (
                      <span
                        className={`pointer-events-none absolute -top-1.5 -right-1.5 z-20 flex h-6 min-w-6 items-center justify-center rounded-full px-1.5 text-xs font-extrabold shadow-md ${
                          isDuplicate
                            ? "bg-[#f4c96b] text-[#1c1218] ring-2 ring-[#2a1c26]"
                            : "bg-[#f6efe4] text-[#1c1218] ring-2 ring-[#2a1c26]"
                        }`}
                      >
                        {qty}
                      </span>
                    )}

                    {/* Botão flutuante de diminuir (-) no canto superior esquerdo */}
                    {isOwned && (
                      <button
                        type="button"
                        disabled={isSaving}
                        onClick={(e) => {
                          e.stopPropagation();
                          updateQuantity(fig.id, qty - 1);
                        }}
                        aria-label={`Diminuir quantidade de ${fig.nome}`}
                        className="absolute -top-2 -left-2 z-20 flex h-7 w-7 touch-manipulation items-center justify-center rounded-full border border-white/25 bg-[#1a1017] text-[#f3ead6] shadow-md transition active:scale-90 hover:bg-[#3a2534]"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>

                  {/* Nome da carta abaixo */}
                  <span
                    className={`mt-2 line-clamp-2 text-center text-xs leading-tight font-semibold sm:text-[13px] ${
                      isOwned ? "text-[#fbf6ed]" : "text-[#9c8995]"
                    }`}
                  >
                    {fig.nome}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Toast discreto de salvo */}
      {savedNotice && (
        <div className="fixed bottom-20 left-1/2 z-50 inline-flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-[#f3ead6] px-4 py-2 text-xs font-bold text-[#1c1218] shadow-xl sm:bottom-6">
          <Check className="h-3.5 w-3.5 text-emerald-700" />
          <span>Coleção salva</span>
        </div>
      )}

      {/* Aviso se o usuário ainda tem 0 cartas */}
      {stats.totalTenho === 0 && (
        <div className="mx-4 flex items-center gap-2 rounded-2xl border border-[#e6c999]/25 bg-[#f3ead6]/5 px-4 py-3 text-xs text-[#e6d5c1] sm:mx-0">
          <Sparkles className="h-4 w-4 shrink-0 text-[#f4c96b]" />
          <span>
            Dica: toque em cada carta que você já tem no TikTok para montar seu
            álbum em segundos!
          </span>
        </div>
      )}
    </div>
  );
}
