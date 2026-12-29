import { Suspense } from "react";
import { Database } from "lucide-react";
import { getMuralData } from "@/lib/supabase/album";
import { TrocaMural } from "@/components/album/TrocaMural";

function SetupNotice() {
  return (
    <div className="mx-4 rounded-[24px] border border-[#f4c96b]/30 bg-[#2a1c26]/95 p-6 text-[#f4d48c] sm:mx-0">
      <div className="flex items-center gap-2 text-base font-bold">
        <Database className="h-5 w-5" />
        <h2>Configuração do Supabase pendente</h2>
      </div>
      <p className="mt-2 text-sm leading-relaxed text-[#e6d8e0]">
        Copie <code className="font-mono">.env.example</code> para{" "}
        <code className="font-mono">.env.local</code>, preencha as chaves do seu
        projeto Supabase e execute o script{" "}
        <code className="font-mono">supabase/schema.sql</code> no SQL Editor.
      </p>
      <p className="mt-2 text-xs text-[#b4a1ad]">
        Lembrete: desative &ldquo;Confirm email&rdquo; em Authentication &rarr;
        Providers &rarr; Email.
      </p>
    </div>
  );
}

async function MuralContent() {
  const data = await getMuralData();

  if (!data.configured) {
    return <SetupNotice />;
  }

  return <TrocaMural data={data} />;
}

export default function HomePage() {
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
      <MuralContent />
    </Suspense>
  );
}
