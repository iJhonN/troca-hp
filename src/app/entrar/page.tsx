import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCurrentUserWithProfile } from "@/lib/supabase/album";
import { AuthForm } from "@/components/auth/AuthForm";

export const metadata = {
  title: "Entrar ou Cadastrar — Mural de Trocas",
};

async function EntrarContent() {
  const user = await getCurrentUserWithProfile();
  if (user) {
    redirect("/meu-album");
  }

  return (
    <AuthForm turnstileSiteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY} />
  );
}

export default function EntrarPage() {
  return (
    <div className="py-4 sm:py-8">
      <Suspense
        fallback={
          <div className="mx-auto h-96 max-w-md animate-pulse rounded-[28px] bg-white/5" />
        }
      >
        <EntrarContent />
      </Suspense>
    </div>
  );
}
