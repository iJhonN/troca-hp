const TURNSTILE_VERIFY_URL =
  "https://challenges.cloudflare.com/turnstile/v0/siteverify";

interface TurnstileVerifyResponse {
  success: boolean;
  "error-codes"?: string[];
}

export interface TurnstileResult {
  ok: boolean;
  error?: string;
  skipped?: boolean;
}

export async function verifyTurnstileToken(
  token: string | undefined,
  remoteIp?: string | null
): Promise<TurnstileResult> {
  const secret = process.env.TURNSTILE_SECRET_KEY;

  if (!secret) {
    if (process.env.NODE_ENV !== "production") {
      return { ok: true, skipped: true };
    }
    return {
      ok: false,
      error: "Verificação de segurança não configurada no servidor.",
    };
  }

  if (!token || token.trim().length === 0) {
    return {
      ok: false,
      error: "Complete a verificação de segurança antes de continuar.",
    };
  }

  try {
    const body = new URLSearchParams();
    body.set("secret", secret);
    body.set("response", token);
    if (remoteIp) {
      body.set("remoteip", remoteIp);
    }

    const res = await fetch(TURNSTILE_VERIFY_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: body.toString(),
      cache: "no-store",
    });

    if (!res.ok) {
      return {
        ok: false,
        error: "Não foi possível validar a verificação de segurança.",
      };
    }

    const data = (await res.json()) as TurnstileVerifyResponse;
    if (!data.success) {
      return {
        ok: false,
        error: "Verificação de segurança expirada ou inválida. Tente novamente.",
      };
    }

    return { ok: true };
  } catch {
    return {
      ok: false,
      error: "Erro ao consultar o serviço de verificação. Tente novamente.",
    };
  }
}
