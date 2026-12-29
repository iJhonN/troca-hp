"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  Check,
  Copy,
  ExternalLink,
  MessageSquare,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import type { Figurinha, MuralData, OfertaTroca, Raridade } from "@/lib/types";
import {
  formatCardNumber,
  getCardMonogram,
  RARITY_META,
} from "@/lib/rarity";

interface TrocaMuralProps {
  data: MuralData;
}

type MuralFilter = "todas" | "com_oferta" | "faltam";
const RARITY_TABS: Raridade[] = ["classica", "rara", "lendaria"];

export function TrocaMural({ data }: TrocaMuralProps) {
  const { figurinhas, ofertas, userAlbum, currentUser, totalColecionadores } =
    data;

  const [activeTab, setActiveTab] = useState<Raridade>("classica");
  const [muralFilter, setMuralFilter] = useState<MuralFilter>(
    currentUser ? "faltam" : "todas"
  );
  const [query, setQuery] = useState("");
  const [selectedCard, setSelectedCard] = useState<Figurinha | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const ofertasPorFigurinha = useMemo(() => {
    const map = new Map<number, OfertaTroca[]>();
    for (const oferta of ofertas) {
      if (currentUser && oferta.user_id === currentUser.id) continue;
      const list = map.get(oferta.figurinha_id) ?? [];
      list.push(oferta);
      map.set(oferta.figurinha_id, list);
    }
    return map;
  }, [ofertas, currentUser]);

  const tabOfferCounts = useMemo(() => {
    const counts: Record<Raridade, number> = {
      classica: 0,
      rara: 0,
      lendaria: 0,
    };
    for (const fig of figurinhas) {
      if ((ofertasPorFigurinha.get(fig.id)?.length ?? 0) > 0) {
        counts[fig.raridade] += 1;
      }
    }
    return counts;
  }, [figurinhas, ofertasPorFigurinha]);

  const userDuplicateNames = useMemo(() => {
    if (!currentUser) return [];
    return figurinhas
      .filter((f) => (userAlbum[f.id] ?? 0) > 1)
      .map((f) => `${formatCardNumber(f.numero)} ${f.nome}`);
  }, [figurinhas, userAlbum, currentUser]);

  const totalMatches = useMemo(() => {
    if (!currentUser) return 0;
    return figurinhas.filter(
      (fig) =>
        (userAlbum[fig.id] ?? 0) === 0 &&
        (ofertasPorFigurinha.get(fig.id)?.length ?? 0) > 0
    ).length;
  }, [figurinhas, userAlbum, ofertasPorFigurinha, currentUser]);

  const filteredCards = useMemo(() => {
    const q = query.trim().toLowerCase();

    return figurinhas.filter((fig) => {
      if (!q && fig.raridade !== activeTab) {
        return false;
      }

      const cardOffers = ofertasPorFigurinha.get(fig.id) ?? [];

      if (muralFilter === "com_oferta" && cardOffers.length === 0) {
        return false;
      }

      if (muralFilter === "faltam" && currentUser) {
        if ((userAlbum[fig.id] ?? 0) > 0) return false;
      }

      if (q) {
        const numText = formatCardNumber(fig.numero);
        const matchCard =
          fig.nome.toLowerCase().includes(q) ||
          numText.includes(q) ||
          String(fig.numero).includes(q);
        const matchHandle = cardOffers.some((o) =>
          `@${o.tiktok_handle}`.toLowerCase().includes(q)
        );
        if (!matchCard && !matchHandle) return false;
      }

      return true;
    });
  }, [
    figurinhas,
    ofertasPorFigurinha,
    activeTab,
    muralFilter,
    currentUser,
    userAlbum,
    query,
  ]);

  async function copyText(key: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => {
        setCopiedKey((curr) => (curr === key ? null : curr));
      }, 1800);
    } catch {
      // Clipboard indisponível
    }
  }

  function buildDmMessage(
    targetHandle: string,
    cardNumero: number,
    cardNome: string
  ) {
    const cardLabel = `${formatCardNumber(cardNumero)} ${cardNome}`;
    if (userDuplicateNames.length > 0) {
      const sample = userDuplicateNames.slice(0, 3).join(", ");
      const extra =
        userDuplicateNames.length > 3
          ? ` (e mais ${userDuplicateNames.length - 3})`
          : "";
      return `Oi @${targetHandle}! Vi no Mural de Trocas que você tem a carta ${cardLabel} repetida. Tenho repetidas como ${sample}${extra}. Topa trocar?`;
    }
    return `Oi @${targetHandle}! Vi no Mural de Trocas que você tem a carta ${cardLabel} repetida. Ainda tem disponível para troca?`;
  }

  const selectedOffers = selectedCard
    ? (ofertasPorFigurinha.get(selectedCard.id) ?? [])
    : [];

  return (
    <div className="space-y-5">
      {/* Hero centralizado */}
      <section className="px-4 text-center">
        <h1 className="text-2xl font-extrabold tracking-tight text-[#fbf6ed] sm:text-3xl">
          Mural de trocas
        </h1>
        <p className="mt-1 text-sm text-[#c4b1bc]">
          <strong className="text-[#fbf6ed]">{totalColecionadores}</strong>{" "}
          {totalColecionadores === 1 ? "colecionador" : "colecionadores"}
          <span className="mx-2 opacity-40">•</span>
          <strong className="text-[#fbf6ed]">{ofertas.length}</strong>{" "}
          {ofertas.length === 1 ? "repetida" : "repetidas"}
          {currentUser && (
            <>
              <span className="mx-2 opacity-40">•</span>
              <span className="font-semibold text-[#f4d48c]">
                {totalMatches} {totalMatches === 1 ? "match" : "matches"}
              </span>
            </>
          )}
        </p>

        <div className="mt-4 flex justify-center">
          {currentUser ? (
            <Link
              href="/meu-album"
              className="inline-flex w-full max-w-xs items-center justify-center gap-2 rounded-full bg-[#f3ead6] px-5 py-2.5 text-sm font-bold text-[#1c1218] shadow-md transition active:scale-[0.98] hover:bg-white"
            >
              <BookOpen className="h-4 w-4" />
              <span>Marcar minhas cartas</span>
            </Link>
          ) : (
            <Link
              href="/entrar"
              className="inline-flex w-full max-w-xs items-center justify-center gap-2 rounded-full bg-[#f3ead6] px-5 py-2.5 text-sm font-bold text-[#1c1218] shadow-md transition active:scale-[0.98] hover:bg-white"
            >
              <Sparkles className="h-4 w-4" />
              <span>Cadastrar meu @ para trocar</span>
            </Link>
          )}
        </div>
      </section>

      {/* Painel arredondado principal */}
      <section className="rounded-t-[28px] border-t border-white/10 bg-[#2a1c26]/95 px-3.5 pt-4 pb-6 shadow-2xl sm:rounded-[28px] sm:border sm:px-6 sm:pt-5">
        {/* Abas de raridade */}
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
                  <span className={isActive ? "text-[#f4d48c]" : ""}>
                    {tabOfferCounts[rar]}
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

        {/* Busca e filtros em pills */}
        <div className="mt-4 space-y-2.5">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#9c8995]" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar carta ou @usuario..."
              className="w-full rounded-full border border-white/10 bg-[#1c1219] py-2 pr-4 pl-9 text-base text-[#fbf6ed] placeholder:text-[#8f7c88] outline-none focus:border-[#e6c999]/60 sm:text-sm"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setMuralFilter("todas")}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                muralFilter === "todas"
                  ? "bg-[#f3ead6] text-[#1c1218]"
                  : "bg-white/5 text-[#cbbac4] hover:bg-white/10"
              }`}
            >
              Todas
            </button>
            <button
              type="button"
              onClick={() => setMuralFilter("com_oferta")}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                muralFilter === "com_oferta"
                  ? "bg-[#f3ead6] text-[#1c1218]"
                  : "bg-white/5 text-[#cbbac4] hover:bg-white/10"
              }`}
            >
              Com oferta
            </button>
            {currentUser && (
              <button
                type="button"
                onClick={() => setMuralFilter("faltam")}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                  muralFilter === "faltam"
                    ? "bg-[#f4c96b] text-[#1c1218]"
                    : "bg-white/5 text-[#f4d48c] hover:bg-white/10"
                }`}
              >
                Só o que me falta
              </button>
            )}
          </div>

          <p className="text-[11px] text-[#a795a0]">
            Toque em qualquer carta para ver quem tem repetida e copiar a
            mensagem da DM.
          </p>
        </div>

        {/* Grade 3 colunas estilo TikTok */}
        {filteredCards.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-dashed border-white/15 bg-white/[0.02] p-8 text-center">
            <p className="text-sm font-medium text-[#d8c8d1]">
              Nenhuma carta encontrada neste filtro.
            </p>
            {muralFilter !== "todas" && (
              <button
                type="button"
                onClick={() => setMuralFilter("todas")}
                className="mt-3 rounded-full bg-white/10 px-4 py-1.5 text-xs font-semibold text-[#fbf6ed] hover:bg-white/15"
              >
                Ver todas as cartas
              </button>
            )}
          </div>
        ) : (
          <div className="mt-5 grid grid-cols-3 gap-x-2.5 gap-y-5 sm:gap-x-4 sm:gap-y-6">
            {filteredCards.map((fig) => {
              const cardOffers = ofertasPorFigurinha.get(fig.id) ?? [];
              const hasOffers = cardOffers.length > 0;
              const isMissingForMe =
                Boolean(currentUser) && (userAlbum[fig.id] ?? 0) === 0;
              const isMatch = hasOffers && isMissingForMe;
              const meta = RARITY_META[fig.raridade];
              const monogram = getCardMonogram(fig.nome);

              return (
                <button
                  key={fig.id}
                  type="button"
                  onClick={() => setSelectedCard(fig)}
                  className="group flex touch-manipulation select-none flex-col items-center text-left transition active:scale-[0.96]"
                >
                  <div className="relative w-full">
                    <div
                      className={`relative flex aspect-[3/4] w-full flex-col justify-between overflow-hidden rounded-xl border bg-gradient-to-b p-2 transition ${
                        meta.cardGradient
                      } ${
                        hasOffers
                          ? `${meta.cardBorderActive} opacity-100`
                          : `${meta.cardBorderIdle} opacity-45 group-hover:opacity-75`
                      }`}
                    >
                      {/* Moldura interna */}
                      <div
                        className={`pointer-events-none absolute inset-1.5 rounded-lg border ${
                          hasOffers ? meta.innerFrameActive : "border-white/10"
                        }`}
                      />

                      {/* Faixa de match estilo "RECENTE" */}
                      {isMatch && (
                        <div className="absolute top-2 -left-6 z-20 -rotate-45 bg-[#f4c96b] px-6 py-0.5 text-[8px] font-extrabold tracking-wider text-[#1c1218] uppercase shadow-sm">
                          Match
                        </div>
                      )}

                      <div className="relative z-10 flex items-center justify-between px-1 pt-0.5">
                        <span className="font-mono text-[10px] font-bold text-white/60">
                          {formatCardNumber(fig.numero)}
                        </span>
                      </div>

                      <div className="relative z-10 flex flex-1 items-center justify-center">
                        <span
                          className={`select-none font-serif text-2xl font-bold tracking-tight sm:text-3xl ${
                            hasOffers ? meta.accentText : "text-white/35"
                          }`}
                        >
                          {monogram}
                        </span>
                      </div>

                      <div className="relative z-10 mx-0.5 mb-0.5 rounded border border-white/15 bg-black/35 px-1.5 py-0.5 text-center">
                        <span className="block truncate text-[9px] font-bold tracking-wider text-[#f3ead6]/90 uppercase">
                          {hasOffers
                            ? `${cardOffers.length} ${
                                cardOffers.length === 1 ? "pessoa" : "pessoas"
                              }`
                            : "Sem oferta"}
                        </span>
                      </div>
                    </div>

                    {/* Badge flutuante de quantidade de ofertas */}
                    {hasOffers && (
                      <span
                        className={`pointer-events-none absolute -top-1.5 -right-1.5 z-20 flex h-6 min-w-6 items-center justify-center rounded-full px-1.5 text-xs font-extrabold shadow-md ring-2 ring-[#2a1c26] ${
                          isMatch
                            ? "bg-[#f4c96b] text-[#1c1218]"
                            : "bg-[#f6efe4] text-[#1c1218]"
                        }`}
                      >
                        {cardOffers.length}
                      </span>
                    )}
                  </div>

                  <span
                    className={`mt-2 line-clamp-2 text-center text-xs leading-tight font-semibold sm:text-[13px] ${
                      hasOffers ? "text-[#fbf6ed]" : "text-[#9c8995]"
                    }`}
                  >
                    {fig.nome}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Bottom Sheet de detalhes e ofertas da carta */}
      {selectedCard && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Ofertas para ${selectedCard.nome}`}
          onClick={() => setSelectedCard(null)}
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 backdrop-blur-xs sm:items-center sm:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[85dvh] w-full max-w-md flex-col overflow-hidden rounded-t-[28px] border border-white/15 bg-[#231620] shadow-2xl sm:rounded-[28px]"
          >
            {/* Alça visual mobile */}
            <div className="flex justify-center pt-3 sm:hidden">
              <div className="h-1 w-10 rounded-full bg-white/20" />
            </div>

            {/* Header do sheet */}
            <div className="flex items-start justify-between gap-3 border-b border-white/10 px-5 pt-4 pb-3.5">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold text-[#c4b1bc]">
                    {formatCardNumber(selectedCard.numero)}
                  </span>
                  <span
                    className={`rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase ${
                      RARITY_META[selectedCard.raridade].badgeClass
                    }`}
                  >
                    {RARITY_META[selectedCard.raridade].label}
                  </span>
                  {currentUser && (
                    <span className="text-xs font-medium text-[#d6c4ce]">
                      {(userAlbum[selectedCard.id] ?? 0) === 0
                        ? "• Falta no seu álbum"
                        : `• Você tem ${userAlbum[selectedCard.id]}`}
                    </span>
                  )}
                </div>
                <h2 className="mt-1 text-xl font-extrabold text-[#fbf6ed]">
                  {selectedCard.nome}
                </h2>
              </div>

              <button
                type="button"
                onClick={() => setSelectedCard(null)}
                aria-label="Fechar"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/10 text-[#f3ead6] transition hover:bg-white/20"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Lista de pessoas com repetida */}
            <div className="flex-1 space-y-3 overflow-y-auto overscroll-contain px-5 pt-4 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
              {selectedOffers.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-white/15 bg-white/[0.02] p-6 text-center">
                  <p className="text-sm font-semibold text-[#e6d8e0]">
                    Ninguém tem esta carta repetida ainda.
                  </p>
                  <p className="mt-1 text-xs text-[#a795a0]">
                    Volte mais tarde ou cadastre suas repetidas para atrair
                    colecionadores!
                  </p>
                </div>
              ) : (
                selectedOffers.map((offer) => {
                  const handleKey = `h-${selectedCard.id}-${offer.user_id}`;
                  const msgKey = `m-${selectedCard.id}-${offer.user_id}`;
                  const dmMsg = buildDmMessage(
                    offer.tiktok_handle,
                    selectedCard.numero,
                    selectedCard.nome
                  );

                  return (
                    <div
                      key={offer.user_id}
                      className="rounded-2xl border border-white/10 bg-[#191017] p-3.5"
                    >
                      <div className="flex items-center justify-between gap-2.5">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span
                            aria-hidden="true"
                            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#f4c96b]/30 bg-gradient-to-br from-[#3e2637] to-[#23151f] font-mono text-xs font-extrabold text-[#f4d48c] uppercase"
                          >
                            {offer.tiktok_handle.slice(0, 2)}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate font-mono text-sm font-bold text-[#fbf6ed]">
                              @{offer.tiktok_handle}
                            </p>
                            <span className="inline-block text-[11px] font-semibold text-[#f4d48c]">
                              +{offer.repetidas}{" "}
                              {offer.repetidas === 1 ? "repetida" : "repetidas"}
                            </span>
                          </div>
                        </div>

                        <a
                          href={`https://www.tiktok.com/@${offer.tiktok_handle}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#f4c96b]/35 bg-[#f4c96b]/10 px-3 py-1.5 text-xs font-bold text-[#f4d48c] transition active:scale-[0.97] hover:bg-[#f4c96b]/20"
                        >
                          <span>Abrir perfil</span>
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      </div>

                      <div className="mt-3 grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => copyText(msgKey, dmMsg)}
                          className="inline-flex touch-manipulation items-center justify-center gap-1.5 rounded-full bg-[#f3ead6] px-3 py-2 text-xs font-bold text-[#1c1218] transition active:scale-[0.98] hover:bg-white"
                        >
                          {copiedKey === msgKey ? (
                            <>
                              <Check className="h-3.5 w-3.5 text-emerald-700" />
                              <span>Msg copiada!</span>
                            </>
                          ) : (
                            <>
                              <MessageSquare className="h-3.5 w-3.5" />
                              <span>Copiar msg</span>
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            copyText(handleKey, `@${offer.tiktok_handle}`)
                          }
                          className="inline-flex touch-manipulation items-center justify-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-[#f3ead6] transition active:scale-[0.98] hover:bg-white/10"
                        >
                          {copiedKey === handleKey ? (
                            <>
                              <Check className="h-3.5 w-3.5 text-emerald-400" />
                              <span>@ copiado!</span>
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5" />
                              <span>Copiar @</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
