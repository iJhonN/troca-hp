import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { authPayloadSchema } from "@/lib/validators/auth";
import { handleToSyntheticEmail } from "@/lib/security/tiktok";
import { verifyTurnstileToken } from "@/lib/security/turnstile";

function getClientIp(request: NextRequest): string | null {
  const cfIp = request.headers.get("cf-connecting-ip");
  if (cfIp) return cfIp;
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() ?? null;
  return null;
}

export async function POST(request: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Supabase não configurado neste ambiente." },
      { status: 503 }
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

  const parsed = authPayloadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Dados inválidos." },
      { status: 400 }
    );
  }

  const { handle, password, turnstileToken, website } = parsed.data;

  // Honeypot anti-bot
  if (website.trim().length > 0) {
    return NextResponse.json(
      { error: "Não foi possível entrar." },
      { status: 400 }
    );
  }

  const turnstile = await verifyTurnstileToken(
    turnstileToken,
    getClientIp(request)
  );
  if (!turnstile.ok) {
    return NextResponse.json(
      { error: turnstile.error ?? "Falha na verificação de segurança." },
      { status: 400 }
    );
  }

  const supabase = await createClient();
  const email = handleToSyntheticEmail(handle);

  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error || !data.user) {
    return NextResponse.json(
      { error: "@ do TikTok ou senha incorretos." },
      { status: 401 }
    );
  }

  // Garante que o perfil exista na tabela pública
  const { data: existingProfile } = await supabase
    .from("perfis")
    .select("id, tiktok_handle")
    .eq("id", data.user.id)
    .maybeSingle();

  if (!existingProfile) {
    await supabase.from("perfis").insert({
      id: data.user.id,
      tiktok_handle: handle,
    });
  }

  return NextResponse.json({
    ok: true,
    user: {
      id: data.user.id,
      tiktok_handle: existingProfile?.tiktok_handle ?? handle,
    },
  });
}
