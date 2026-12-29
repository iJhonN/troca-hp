import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowLeftRight, BookOpen, LogIn } from "lucide-react";
import { getCurrentUserWithProfile } from "@/lib/supabase/album";
import { LogoutButton } from "./LogoutButton";
import { MobileBottomNav } from "./MobileBottomNav";

function BrandMark() {
  return (
    <Image
      src="/icone_300x300.png"
      alt="Mural de Trocas"
      width={28}
      height={28}
      priority
      className="h-7 w-7 shrink-0 rounded-lg object-cover ring-1 ring-white/15"
    />
  );
}

async function HeaderAuthActions() {
  const user = await getCurrentUserWithProfile();

  return (
    <div className="flex min-w-0 items-center gap-2">
      {user ? (
        <>
          <Link
            href="/meu-album"
            className="hidden items-center gap-1.5 rounded-full bg-[#f3ead6] px-3.5 py-1.5 text-xs font-bold text-[#1c1218] transition hover:bg-white sm:inline-flex"
          >
            <BookOpen className="h-3.5 w-3.5" />
            <span>Meu Álbum</span>
          </Link>
          <span className="max-w-[105px] truncate rounded-full border border-white/10 bg-white/5 px-2.5 py-1 font-mono text-xs text-[#e7d8be] sm:max-w-[150px]">
            @{user.tiktok_handle}
          </span>
          <LogoutButton />
        </>
      ) : (
        <Link
          href="/entrar"
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#f3ead6] px-3.5 py-1.5 text-xs font-bold text-[#1c1218] transition hover:bg-white"
        >
          <LogIn className="h-3.5 w-3.5" />
          <span>Entrar</span>
        </Link>
      )}
    </div>
  );
}

async function MobileBottomNavSlot() {
  const user = await getCurrentUserWithProfile();

  return (
    <MobileBottomNav
      isLoggedIn={Boolean(user)}
      handle={user?.tiktok_handle}
    />
  );
}

export function SiteHeader() {
  return (
    <>
      <header className="sticky top-0 z-30 border-b border-white/5 bg-[#1a1017]/85 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-2xl items-center justify-between px-4">
          <div className="flex items-center gap-4">
            <Link
              href="/"
              className="flex items-center gap-2 text-sm font-bold tracking-tight text-[#f6efe4]"
            >
              <BrandMark />
              <span>Mural de Trocas</span>
            </Link>

            <nav className="hidden items-center gap-3 text-xs font-semibold text-[#bbaab5] sm:flex">
              <Link
                href="/"
                className="inline-flex items-center gap-1 transition hover:text-[#f6efe4]"
              >
                <ArrowLeftRight className="h-3.5 w-3.5" />
                <span>Mural</span>
              </Link>
            </nav>
          </div>

          <Suspense
            fallback={
              <div className="h-7 w-20 animate-pulse rounded-full bg-white/10" />
            }
          >
            <HeaderAuthActions />
          </Suspense>
        </div>
      </header>

      {/* Renderizado fora do <header> porque backdrop-blur cria containing block para position:fixed */}
      <Suspense fallback={null}>
        <MobileBottomNavSlot />
      </Suspense>
    </>
  );
}
