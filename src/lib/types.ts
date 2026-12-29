export type Raridade = "classica" | "rara" | "lendaria";

export interface Figurinha {
  id: number;
  numero: number;
  nome: string;
  raridade: Raridade;
}

export interface PerfilPublico {
  id: string;
  tiktok_handle: string;
}

export interface OfertaTroca {
  user_id: string;
  tiktok_handle: string;
  figurinha_id: number;
  quantidade: number;
  repetidas: number;
}

export interface MuralData {
  configured: boolean;
  figurinhas: Figurinha[];
  ofertas: OfertaTroca[];
  userAlbum: Record<number, number>;
  currentUser: PerfilPublico | null;
  totalColecionadores: number;
}
