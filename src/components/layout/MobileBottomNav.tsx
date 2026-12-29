"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeftRight, BookOpen, LogIn } from "lucide-react";

interface MobileBottomNavProps {
  isLoggedIn: boolean;
  handle?: string | null;
}

export function MobileBottomNav({ isLoggedIn, handle }: MobileBottomNavProps) {
  const pathname = usePathname();

  const isMural = pathname === "/";
  const isAlbum = pathname.startsWith("/meu-album");
  const isEntrar = pathname.startsWith("/entrar");

  return (
    <nav
      aria-label="Navegação principal"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-[#181016]/95 px-2 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur-md sm:hidden"
    >
      <div className="mx-auto grid max-w-md grid-cols-2 gap-2">
        <Link
          href="/"
          className={`flex flex-col items-center justify-center gap-1 rounded-2xl py-2 text-xs font-semibold transition ${
            isMural
              ? "bg-white/10 text-[#f5ebd6]"
              : "text-[#a998a3] hover:text-[#f5ebd6]"
          }`}
        >
          <ArrowLeftRight className="h-4 w-4" />
          <span>Mural de Trocas</span>
        </Link>

        {isLoggedIn ? (
          <Link
            href="/meu-album"
            className={`flex flex-col items-center justify-center gap-1 rounded-2xl py-2 text-xs font-semibold transition ${
              isAlbum
                ? "bg-white/10 text-[#f5ebd6]"
                : "text-[#a998a3] hover:text-[#f5ebd6]"
            }`}
          >
            <BookOpen className="h-4 w-4" />
            <span className="max-w-[140px] truncate">
              {handle ? `@${handle}` : "Meu Álbum"}
            </span>
          </Link>
        ) : (
          <Link
            href="/entrar"
            className={`flex flex-col items-center justify-center gap-1 rounded-2xl py-2 text-xs font-semibold transition ${
              isEntrar
                ? "bg-white/10 text-[#f5ebd6]"
                : "text-[#a998a3] hover:text-[#f5ebd6]"
            }`}
          >
            <LogIn className="h-4 w-4" />
            <span>Entrar / Criar</span>
          </Link>
        )}
      </div>
    </nav>
  );
}
