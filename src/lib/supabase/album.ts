import { createClient } from "./server";
import { isSupabaseConfigured } from "./env";
import type { Figurinha, MuralData, OfertaTroca, PerfilPublico } from "@/lib/types";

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

export async function getCurrentUserWithProfile(): Promise<PerfilPublico | null> {
  if (!isSupabaseConfigured()) {
    return null;
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return null;
  }

  const { data: perfil } = await supabase
    .from("perfis")
    .select("id, tiktok_handle")
    .eq("id", user.id)
    .maybeSingle();

  if (!perfil) {
    const fallbackHandle =
      typeof user.user_metadata?.tiktok_handle === "string"
        ? user.user_metadata.tiktok_handle
        : user.email?.split("@")[0] ?? "colecionador";
    return { id: user.id, tiktok_handle: fallbackHandle };
  }

  return perfil;
}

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

  const supabase = await createClient();

  const [figurinhasRes, ofertasRes, perfisCountRes, currentUser] =
    await Promise.all([
      supabase
        .from("figurinhas")
        .select("id, numero, nome, raridade")
        .order("numero", { ascending: true }),
      supabase
        .from("album_usuario")
        .select("user_id, figurinha_id, quantidade, perfis(tiktok_handle)")
        .gt("quantidade", 1)
        .order("updated_at", { ascending: false }),
      supabase.from("perfis").select("id", { count: "exact", head: true }),
      getCurrentUserWithProfile(),
    ]);

  const figurinhas = (figurinhasRes.data ?? []) as Figurinha[];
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

  const userAlbum: Record<number, number> = {};
  if (currentUser) {
    const { data: myRows } = await supabase
      .from("album_usuario")
      .select("figurinha_id, quantidade")
      .eq("user_id", currentUser.id);

    for (const row of myRows ?? []) {
      userAlbum[row.figurinha_id] = row.quantidade;
    }
  }

  return {
    configured: true,
    figurinhas,
    ofertas,
    userAlbum,
    currentUser,
    totalColecionadores: perfisCountRes.count ?? 0,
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

  const currentUser = await getCurrentUserWithProfile();
  if (!currentUser) {
    return {
      configured: true,
      currentUser: null,
      figurinhas: [],
      userAlbum: {},
    };
  }

  const supabase = await createClient();
  const [figurinhasRes, albumRes] = await Promise.all([
    supabase
      .from("figurinhas")
      .select("id, numero, nome, raridade")
      .order("numero", { ascending: true }),
    supabase
      .from("album_usuario")
      .select("figurinha_id, quantidade")
      .eq("user_id", currentUser.id),
  ]);

  const userAlbum: Record<number, number> = {};
  for (const row of albumRes.data ?? []) {
    userAlbum[row.figurinha_id] = row.quantidade;
  }

  return {
    configured: true,
    currentUser,
    figurinhas: (figurinhasRes.data ?? []) as Figurinha[],
    userAlbum,
  };
}
