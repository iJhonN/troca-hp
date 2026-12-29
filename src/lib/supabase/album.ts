import { cache } from "react";
import { cacheLife, cacheTag } from "next/cache";
import { cookies } from "next/headers";
import { createClient } from "./server";
import { createPublicClient } from "./public";
import { isSupabaseConfigured } from "./env";
import type {
  Figurinha,
  MuralData,
  OfertaTroca,
  PerfilPublico,
} from "@/lib/types";

interface AlbumWithPerfilRow {
  user_id: string;
  figurinha_id: number;
  quantidade: number;
  perfis:
    | { tiktok_handle: string }
    | Array<{ tiktok_handle: string }>
    | null;
}

function extractHandle(perfis: AlbumWithPerfilRow["perfis"]): string | null {
  if (!perfis) return null;
  if (Array.isArray(perfis)) {
    return perfis[0]?.tiktok_handle ?? null;
  }
  return perfis.tiktok_handle ?? null;
}

// Catálogo fixo das 44 cartas: fica em cache até revalidação manual
export async function getFigurinhasCatalog(): Promise<Figurinha[]> {
  "use cache";
  cacheLife("max");
  cacheTag("figurinhas");

  if (!isSupabaseConfigured()) {
    return [];
  }

  const supabase = createPublicClient();
  const { data } = await supabase
    .from("figurinhas")
    .select("id, numero, nome, raridade")
    .order("numero", { ascending: true });

  return (data ?? []) as Figurinha[];
}

// Mural público (ofertas + total de colecionadores): fica em cache até alguém atualizar álbum ou cadastrar conta
export async function getPublicMuralSnapshot(): Promise<{
  ofertas: OfertaTroca[];
  totalColecionadores: number;
}> {
  "use cache";
  cacheLife("max");
  cacheTag("mural");

  if (!isSupabaseConfigured()) {
    return { ofertas: [], totalColecionadores: 0 };
  }

  const supabase = createPublicClient();

  const [ofertasRes, perfisCountRes] = await Promise.all([
    supabase
      .from("album_usuario")
      .select("user_id, figurinha_id, quantidade, perfis(tiktok_handle)")
      .gt("quantidade", 1)
      .order("updated_at", { ascending: false }),
    supabase.from("perfis").select("id", { count: "exact", head: true }),
  ]);

  const rawOfertas = (ofertasRes.data ?? []) as unknown as AlbumWithPerfilRow[];
  const ofertas: OfertaTroca[] = [];

  for (const row of rawOfertas) {
    const handle = extractHandle(row.perfis);
    if (!handle) continue;
    ofertas.push({
      user_id: row.user_id,
      tiktok_handle: handle,
      figurinha_id: row.figurinha_id,
      quantidade: row.quantidade,
      repetidas: row.quantidade - 1,
    });
  }

  return {
    ofertas,
    totalColecionadores: perfisCountRes.count ?? 0,
  };
}

// Álbum individual do usuário: fica em cache até esse usuário editar uma carta
export async function getUserAlbumCached(
  userId: string
): Promise<Record<number, number>> {
  "use cache";
  cacheLife("max");
  cacheTag(`album:${userId}`);

  if (!isSupabaseConfigured()) {
    return {};
  }

  const supabase = createPublicClient();
  const { data } = await supabase
    .from("album_usuario")
    .select("figurinha_id, quantidade")
    .eq("user_id", userId);

  const album: Record<number, number> = {};
  for (const row of data ?? []) {
    album[row.figurinha_id] = row.quantidade;
  }

  return album;
}

// React.cache() deduplica a verificação de sessão entre Header, BottomNav e Página na mesma requisição
export const getCurrentUserWithProfile = cache(
  async (): Promise<PerfilPublico | null> => {
    if (!isSupabaseConfigured()) {
      return null;
    }

    // Evita round-trip ao Supabase Auth se não houver cookie de sessão
    const cookieStore = await cookies();
    const hasSupabaseCookie = cookieStore
      .getAll()
      .some((cookie) => cookie.name.startsWith("sb-"));

    if (!hasSupabaseCookie) {
      return null;
    }

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return null;
    }

    // Evita query extra na tabela perfis quando o handle já está nos metadados da sessão
    const metaHandle = user.user_metadata?.tiktok_handle;
    if (typeof metaHandle === "string" && metaHandle.length >= 2) {
      return { id: user.id, tiktok_handle: metaHandle };
    }

    const { data: perfil } = await supabase
      .from("perfis")
      .select("id, tiktok_handle")
      .eq("id", user.id)
      .maybeSingle();

    if (!perfil) {
      const fallbackHandle = user.email?.split("@")[0] ?? "colecionador";
      return { id: user.id, tiktok_handle: fallbackHandle };
    }

    return perfil;
  }
);

export async function getMuralData(): Promise<MuralData> {
  if (!isSupabaseConfigured()) {
    return {
      configured: false,
      figurinhas: [],
      ofertas: [],
      userAlbum: {},
      currentUser: null,
      totalColecionadores: 0,
    };
  }

  const [figurinhas, snapshot, currentUser] = await Promise.all([
    getFigurinhasCatalog(),
    getPublicMuralSnapshot(),
    getCurrentUserWithProfile(),
  ]);

  const userAlbum = currentUser
    ? await getUserAlbumCached(currentUser.id)
    : {};

  return {
    configured: true,
    figurinhas,
    ofertas: snapshot.ofertas,
    userAlbum,
    currentUser,
    totalColecionadores: snapshot.totalColecionadores,
  };
}

export async function getMeuAlbumData(): Promise<{
  configured: boolean;
  currentUser: PerfilPublico | null;
  figurinhas: Figurinha[];
  userAlbum: Record<number, number>;
}> {
  if (!isSupabaseConfigured()) {
    return {
      configured: false,
      currentUser: null,
      figurinhas: [],
      userAlbum: {},
    };
  }

  const [figurinhas, currentUser] = await Promise.all([
    getFigurinhasCatalog(),
    getCurrentUserWithProfile(),
  ]);

  if (!currentUser) {
    return {
      configured: true,
      currentUser: null,
      figurinhas: [],
      userAlbum: {},
    };
  }

  const userAlbum = await getUserAlbumCached(currentUser.id);

  return {
    configured: true,
    currentUser,
    figurinhas,
    userAlbum,
  };
}
