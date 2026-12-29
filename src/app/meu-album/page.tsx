import { Suspense } from "react";
import { redirect } from "next/navigation";
import { Database } from "lucide-react";
import { getMeuAlbumData } from "@/lib/supabase/album";
import { CardGrid } from "@/components/album/CardGrid";

export const metadata = {
  title: "Minha Coleção — Mural de Trocas",
};

async function MeuAlbumContent() {
  const data = await getMeuAlbumData();

  if (!data.configured) {
    return (
      <div className="mx-4 rounded-[24px] border border-[#f4c96b]/30 bg-[#2a1c26]/95 p-6 text-[#f4d48c] sm:mx-0">
        <div className="flex items-center gap-2 text-base font-bold">
          <Database className="h-5 w-5" />
          <h2>Configuração do Supabase pendente</h2>
        </div>
        <p className="mt-2 text-sm text-[#e6d8e0]">
          Configure <code className="font-mono">.env.local</code> com as chaves
          do Supabase para gerenciar sua coleção.
        </p>
      </div>
    );
  }

  if (!data.currentUser) {
    redirect("/entrar");
  }

  return (
    <CardGrid
      figurinhas={data.figurinhas}
      initialAlbum={data.userAlbum}
      tiktokHandle={data.currentUser.tiktok_handle}
    />
  );
}

export default function MeuAlbumPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-5 px-4 sm:px-0">
          <div className="mx-auto h-28 max-w-xs animate-pulse rounded-2xl bg-white/5" />
          <div className="grid grid-cols-3 gap-3 rounded-[28px] bg-white/5 p-5">
            <div className="aspect-[3/4] animate-pulse rounded-xl bg-white/10" />
            <div className="aspect-[3/4] animate-pulse rounded-xl bg-white/10" />
            <div className="aspect-[3/4] animate-pulse rounded-xl bg-white/10" />
          </div>
        </div>
      }
    >
      <MeuAlbumContent />
    </Suspense>
  );
}
