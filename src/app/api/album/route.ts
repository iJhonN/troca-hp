import { revalidateTag } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { albumUpdatePayloadSchema } from "@/lib/validators/album";

export async function GET() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Supabase não configurado neste ambiente." },
      { status: 503 }
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }

  const { data, error } = await supabase
    .from("album_usuario")
    .select("figurinha_id, quantidade")
    .eq("user_id", user.id);

  if (error) {
    return NextResponse.json(
      { error: "Erro ao carregar seu álbum." },
      { status: 500 }
    );
  }

  const album: Record<number, number> = {};
  for (const row of data ?? []) {
    album[row.figurinha_id] = row.quantidade;
  }

  return NextResponse.json({ album });
}

export async function PUT(request: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Supabase não configurado neste ambiente." },
      { status: 503 }
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json(
      { error: "Faça login para atualizar seu álbum." },
      { status: 401 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Requisição inválida." },
      { status: 400 }
    );
  }

  const parsed = albumUpdatePayloadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Dados inválidos." },
      { status: 400 }
    );
  }

  const items = "items" in parsed.data ? parsed.data.items : [parsed.data];

  const toDelete = items
    .filter((item) => item.quantidade === 0)
    .map((item) => item.figurinhaId);

  const toUpsert = items
    .filter((item) => item.quantidade > 0)
    .map((item) => ({
      user_id: user.id,
      figurinha_id: item.figurinhaId,
      quantidade: item.quantidade,
      updated_at: new Date().toISOString(),
    }));

  if (toDelete.length > 0) {
    const { error: deleteError } = await supabase
      .from("album_usuario")
      .delete()
      .eq("user_id", user.id)
      .in("figurinha_id", toDelete);

    if (deleteError) {
      return NextResponse.json(
        { error: "Não foi possível remover figurinhas do álbum." },
        { status: 500 }
      );
    }
  }

  if (toUpsert.length > 0) {
    const { error: upsertError } = await supabase
      .from("album_usuario")
      .upsert(toUpsert, { onConflict: "user_id,figurinha_id" });

    if (upsertError) {
      return NextResponse.json(
        { error: "Não foi possível salvar as alterações no álbum." },
        { status: 500 }
      );
    }
  }

  // Invalida imediatamente o cache do álbum do usuário e do mural público
  revalidateTag(`album:${user.id}`, { expire: 0 });
  revalidateTag("mural", { expire: 0 });

  return NextResponse.json({ ok: true });
}
