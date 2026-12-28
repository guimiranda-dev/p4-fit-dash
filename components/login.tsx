"use client";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { getApps, initializeApp } from "firebase/app";
import {
  type Auth,
  initializeAuth,
  browserPopupRedirectResolver,
  GoogleAuthProvider,
  inMemoryPersistence,
  getRedirectResult,
  signInWithPopup,
  signOut,
} from "firebase/auth";
import { firebaseConfig } from "@/lib/firebase-config";
export function Login() {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [auth, setAuth] = useState<Auth | null>(null);
  const [blocked, setBlocked] = useState(false);
  const [diagnosticEnabled, setDiagnosticEnabled] = useState(false);
  const preparation = useRef("pending");
  function diagnostic(event: string, details: Record<string, unknown>) {
    if (
      new URLSearchParams(window.location.search).get("diagnostico") !== "login"
    )
      return;
    console.info("[P4 login]", event, details);
  }
  useEffect(() => {
    setDiagnosticEnabled(
      new URLSearchParams(window.location.search).get("diagnostico") ===
        "login",
    );
    try {
      if (!firebaseConfig.apiKey) throw new Error("missing-config");
      const app = getApps()[0] ?? initializeApp(firebaseConfig);
      const instance = initializeAuth(app, {
        persistence: inMemoryPersistence,
        popupRedirectResolver: browserPopupRedirectResolver,
      });
      // Initialize Firebase's popup resolver before the user clicks. Firefox
      // can otherwise discard the user gesture while the iframe loads.
      void getRedirectResult(instance)
        .then(() => {
          preparation.current = "ok";
          diagnostic("preparacao", { resultado: "ok" });
        })
        .catch((error: unknown) => {
          preparation.current = "erro";
          const code = (error as { code?: unknown })?.code;
          diagnostic("preparacao", {
            resultado: "erro",
            codigo:
              typeof code === "string" && /^auth\/[a-z-]+$/.test(code)
                ? code
                : "desconhecido",
          });
        })
        .finally(() => setAuth(instance));
    } catch {
      setMessage("Login indisponível. Confira a configuração do Firebase.");
    }
  }, []);

  async function login(event: React.MouseEvent<HTMLButtonElement>) {
    if (!auth || busy) return;
    const started = performance.now();
    const isDiagnostic =
      new URLSearchParams(window.location.search).get("diagnostico") ===
      "login";
    const originalOpen = window.open;
    const trackedOpen: typeof window.open = function (...args) {
      diagnostic("abertura", {
        ativacao: navigator.userActivation?.isActive ?? null,
        tempoMs: Math.round(performance.now() - started),
        popupSolicitado:
          typeof args[2] === "string" && args[2].includes("width="),
      });
      try {
        const popup = originalOpen.apply(window, args);
        diagnostic("abertura-resultado", { janelaCriada: popup !== null });
        return popup;
      } catch (error) {
        diagnostic("abertura-resultado", {
          janelaCriada: false,
          excecao: error instanceof DOMException ? error.name : "desconhecida",
        });
        throw error;
      }
    };
    if (isDiagnostic) window.open = trackedOpen;
    diagnostic("clique", {
      preparacao: preparation.current,
      eventoConfiavel: event.nativeEvent.isTrusted,
      ativacao: navigator.userActivation?.isActive ?? null,
      foco: document.hasFocus(),
      janelaPrincipal: window.top === window.self,
    });
    setBlocked(false);
    setBusy(true);
    setMessage("");
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: "select_account" });
      const { user } = await signInWithPopup(auth, provider);
      try {
        const res = await fetch("/api/session", {
          method: "POST",
          headers: {
            "x-p4-action": "session",
            Authorization: "Bearer " + (await user.getIdToken()),
          },
        });
        if (res.ok) location.reload();
        else
          setMessage(
            res.status === 403
              ? "Esta conta não tem acesso administrativo. Tente outro e-mail."
              : res.status === 401
                ? "Sessão inválida. Entre novamente."
                : "Não foi possível verificar a permissão. Confira a configuração do servidor.",
          );
      } finally {
        await signOut(auth);
      }
    } catch (e) {
      const code = (e as { code?: string }).code;
      diagnostic("falha", {
        codigo:
          typeof code === "string" && /^auth\/[a-z-]+$/.test(code)
            ? code
            : "desconhecido",
        duracaoMs: Math.round(performance.now() - started),
        ativacao: navigator.userActivation?.isActive ?? null,
        foco: document.hasFocus(),
      });
      setBlocked(code === "auth/popup-blocked");
      setMessage(
        code === "auth/popup-closed-by-user"
          ? "Login cancelado."
          : code === "auth/popup-blocked"
            ? "O navegador bloqueou a janela do Google. Clique no ícone de pop-up bloqueado na barra de endereços, permita janelas apenas para este site e tente novamente."
            : code === "auth/unauthorized-domain"
              ? "Domínio não autorizado no Firebase."
              : "Não foi possível entrar com o Google. Tente novamente.",
      );
    } finally {
      if (isDiagnostic && window.open === trackedOpen)
        window.open = originalOpen;
      setBusy(false);
    }
  }
  return (
    <div className="grid min-h-dvh place-items-center p-5">
      <article className="w-full max-w-sm text-center">
        <Image
          src="/logo.svg"
          alt="P4 Fit"
          className="mx-auto my-6"
          width={130}
          height={78}
        />
        <h2>Painel administrativo</h2>
        <p>Use sua conta Google autorizada.</p>
        <button
          disabled={!auth || busy}
          onClick={login}
          className="my-6 flex items-center justify-center gap-3 bg-white text-black font-semibold rounded-lg w-full py-4"
        >
          <Image src="/google.svg" alt="" width={20} height={20} />
          {busy
            ? "Verificando…"
            : blocked
              ? "Tentar novamente"
              : "Entrar com Google"}
        </button>
        {message && (
          <div role="alert" className="text-primary">
            {message}
          </div>
        )}
        {diagnosticEnabled && (
          <button
            type="button"
            className="mt-4 underline"
            onClick={() => {
              const active = navigator.userActivation?.isActive ?? null;
              const popup = window.open(
                "about:blank",
                "p4_popup_teste",
                "width=500,height=600,scrollbars=yes",
              );
              console.info("[P4 login] teste-direto", {
                ativacao: active,
                janelaCriada: popup !== null,
              });
              if (popup) popup.close();
              setMessage(
                popup
                  ? "O teste direto abriu uma janela."
                  : "O teste direto não conseguiu abrir uma janela.",
              );
            }}
          >
            Testar abertura de janela
          </button>
        )}
      </article>
    </div>
  );
}
