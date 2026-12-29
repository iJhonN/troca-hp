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
      { error: "Não foi possível processar o cadastro." },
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

  const { data: existingProfile } = await supabase
    .from("perfis")
    .select("id")
    .eq("tiktok_handle", handle)
    .maybeSingle();

  if (existingProfile) {
    return NextResponse.json(
      { error: "Este @ do TikTok já está cadastrado. Tente fazer login." },
      { status: 409 }
    );
  }

  const email = handleToSyntheticEmail(handle);
  const { data, error: signUpError } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { tiktok_handle: handle },
    },
  });

  if (signUpError) {
    const msg = signUpError.message.toLowerCase();
    if (msg.includes("already registered") || msg.includes("already exists")) {
      return NextResponse.json(
        { error: "Este @ do TikTok já está cadastrado. Tente fazer login." },
        { status: 409 }
      );
    }
    return NextResponse.json(
      { error: "Não foi possível criar a conta. Tente novamente." },
      { status: 400 }
    );
  }

  if (!data.user) {
    return NextResponse.json(
      { error: "Não foi possível concluir o cadastro." },
      { status: 500 }
    );
  }

  if (!data.session) {
    return NextResponse.json(
      {
        error:
          "Configuração pendente no Supabase: desative 'Confirm email' em Authentication -> Providers -> Email.",
      },
      { status: 500 }
    );
  }

  const { error: profileError } = await supabase.from("perfis").insert({
    id: data.user.id,
    tiktok_handle: handle,
  });

  if (profileError && profileError.code !== "23505") {
    return NextResponse.json(
      { error: "Conta criada, mas houve erro ao salvar seu perfil." },
      { status: 500 }
    );
  }

  return NextResponse.json(
    {
      ok: true,
      user: {
        id: data.user.id,
        tiktok_handle: handle,
      },
    },
    { status: 201 }
  );
}
