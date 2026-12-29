"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Turnstile, type TurnstileInstance } from "@marsidev/react-turnstile";
import { AlertCircle, KeyRound, ShieldCheck, UserPlus } from "lucide-react";

type Mode = "login" | "cadastro";

interface AuthFormProps {
  turnstileSiteKey?: string;
}

export function AuthForm({ turnstileSiteKey }: AuthFormProps) {
  const router = useRouter();
  const turnstileRef = useRef<TurnstileInstance | null>(null);

  const [mode, setMode] = useState<Mode>("login");
  const [handle, setHandle] = useState("");
  const [password, setPassword] = useState("");
  const [website, setWebsite] = useState("");
  const [turnstileToken, setTurnstileToken] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const cleanPreview = handle.trim().replace(/^@+/, "").toLowerCase();

  function switchMode(nextMode: Mode) {
    setMode(nextMode);
    setError(null);
    setTurnstileToken("");
    turnstileRef.current?.reset();
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    if (turnstileSiteKey && !turnstileToken) {
      setError("Complete a verificação de segurança antes de continuar.");
      return;
    }

    setLoading(true);
    try {
      const endpoint =
        mode === "cadastro" ? "/api/auth/cadastro" : "/api/auth/login";

      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          handle,
          password,
          turnstileToken,
          website,
        }),
      });

      const data = (await response.json()) as { ok?: boolean; error?: string };

      if (!response.ok) {
        setError(data.error ?? "Ocorreu um erro. Tente novamente.");
        setTurnstileToken("");
        turnstileRef.current?.reset();
        return;
      }

      router.push("/meu-album");
      router.refresh();
    } catch {
      setError("Falha de conexão com o servidor. Tente novamente.");
      setTurnstileToken("");
      turnstileRef.current?.reset();
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-md px-3 sm:px-0">
      <div className="rounded-[28px] border border-white/10 bg-[#2a1c26]/95 p-5 shadow-2xl sm:p-8">
        <div className="mb-6 grid grid-cols-2 rounded-full bg-[#1a1017] p-1">
          <button
            type="button"
            onClick={() => switchMode("login")}
            className={`flex items-center justify-center gap-1.5 rounded-full py-2 text-sm font-bold transition ${
              mode === "login"
                ? "bg-[#f3ead6] text-[#1c1218]"
                : "text-[#a998a3] hover:text-[#fbf6ed]"
            }`}
          >
            <KeyRound className="h-4 w-4" />
            <span>Entrar</span>
          </button>
          <button
            type="button"
            onClick={() => switchMode("cadastro")}
            className={`flex items-center justify-center gap-1.5 rounded-full py-2 text-sm font-bold transition ${
              mode === "cadastro"
                ? "bg-[#f3ead6] text-[#1c1218]"
                : "text-[#a998a3] hover:text-[#fbf6ed]"
            }`}
          >
            <UserPlus className="h-4 w-4" />
            <span>Criar conta</span>
          </button>
        </div>

        <div className="mb-5 space-y-1 text-center">
          <h1 className="text-xl font-extrabold text-[#fbf6ed]">
            {mode === "cadastro"
              ? "Cadastre seu @ do TikTok"
              : "Acesse sua coleção"}
          </h1>
          <p className="text-xs text-[#bfaebb]">
            {mode === "cadastro"
              ? "Seu @ aparece no mural apenas para quem quiser combinar trocas pela DM."
              : "Entre com o @ do TikTok e a senha criados neste site."}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Campo honeypot oculto contra bots simples */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -left-[9999px] opacity-0"
          >
            <label htmlFor="website">Website</label>
            <input
              id="website"
              name="website"
              type="text"
              tabIndex={-1}
              autoComplete="off"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
            />
          </div>

          <div>
            <label
              htmlFor="tiktok-handle"
              className="mb-1.5 block text-xs font-semibold text-[#dfd2da]"
            >
              Usuário do TikTok
            </label>
            <div className="relative">
              <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-sm font-bold text-[#9c8995]">
                @
              </span>
              <input
                id="tiktok-handle"
                name="handle"
                type="text"
                required
                autoComplete="username"
                placeholder="seu.usuario"
                value={handle}
                onChange={(e) => setHandle(e.target.value)}
                className="w-full rounded-2xl border border-white/10 bg-[#1a1017] py-3 pr-4 pl-8 text-base text-[#fbf6ed] placeholder:text-[#7e6d77] outline-none transition focus:border-[#e6c999]/60 sm:text-sm"
              />
            </div>
            {cleanPreview ? (
              <p className="mt-1.5 text-[11px] text-[#b4a1ad]">
                Exibido no mural como{" "}
                <span className="font-mono font-bold text-[#f4d48c]">
                  @{cleanPreview}
                </span>
              </p>
            ) : (
              <p className="mt-1.5 text-[11px] text-[#9c8995]">
                De 2 a 24 caracteres (letras, números, ponto ou underline).
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="password"
              className="mb-1.5 block text-xs font-semibold text-[#dfd2da]"
            >
              Senha{" "}
              <span className="font-normal text-[#9c8995]">
                (exclusiva para este site)
              </span>
            </label>
            <input
              id="password"
              name="password"
              type="password"
              required
              minLength={8}
              maxLength={72}
              autoComplete={
                mode === "cadastro" ? "new-password" : "current-password"
              }
              placeholder="Mínimo 8 caracteres"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-2xl border border-white/10 bg-[#1a1017] px-4 py-3 text-base text-[#fbf6ed] placeholder:text-[#7e6d77] outline-none transition focus:border-[#e6c999]/60 sm:text-sm"
            />
            {mode === "cadastro" && (
              <p className="mt-1.5 text-[11px] text-[#9c8995]">
                Nunca use a mesma senha da sua conta real do TikTok.
              </p>
            )}
          </div>

          {turnstileSiteKey ? (
            <div className="w-full overflow-hidden pt-1">
              <Turnstile
                ref={turnstileRef}
                siteKey={turnstileSiteKey}
                options={{ theme: "dark", size: "flexible" }}
                onSuccess={(token) => setTurnstileToken(token)}
                onExpire={() => setTurnstileToken("")}
                onError={() => {
                  setTurnstileToken("");
                  setError(
                    "Erro ao carregar a verificação Cloudflare Turnstile."
                  );
                }}
              />
            </div>
          ) : (
            <div className="flex items-center gap-2 rounded-2xl border border-[#f4c96b]/25 bg-[#f4c96b]/10 px-3.5 py-2.5 text-xs text-[#f4d48c]">
              <ShieldCheck className="h-4 w-4 shrink-0" />
              <span>
                Modo dev: Turnstile opcional sem{" "}
                <code className="font-mono">NEXT_PUBLIC_TURNSTILE_SITE_KEY</code>
                .
              </span>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-2xl border border-red-400/30 bg-red-950/50 px-3.5 py-2.5 text-xs text-red-200"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-full bg-[#f3ead6] px-4 py-3 text-sm font-extrabold text-[#1c1218] shadow-md transition active:scale-[0.98] hover:bg-white disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading
              ? mode === "cadastro"
                ? "Criando conta..."
                : "Entrando..."
              : mode === "cadastro"
                ? "Criar conta e abrir coleção"
                : "Entrar na minha coleção"}
          </button>
        </form>
      </div>
    </div>
  );
}
