"use client";
import Image from "next/image";
import { useState } from "react";
import { getApps, initializeApp } from "firebase/app";
import {
  getAuth,
  GoogleAuthProvider,
  inMemoryPersistence,
  setPersistence,
  signInWithPopup,
  signOut,
} from "firebase/auth";
import { firebaseConfig } from "@/lib/firebase-config";
export function Login() {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  async function login() {
    if (!firebaseConfig.apiKey) {
      setMessage(
        "Login indisponível. Configure NEXT_PUBLIC_FIREBASE_API_KEY e reinicie a dashboard.",
      );
      return;
    }
    setBusy(true);
    setMessage("");
    try {
      const auth = getAuth(getApps()[0] ?? initializeApp(firebaseConfig));
      await setPersistence(auth, inMemoryPersistence);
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
      setMessage(
        code === "auth/popup-closed-by-user"
          ? "Login cancelado."
          : code === "auth/popup-blocked"
            ? "Permita pop-ups para entrar."
            : code === "auth/unauthorized-domain"
              ? "Domínio não autorizado no Firebase."
              : "Não foi possível entrar com o Google. Tente novamente.",
      );
    } finally {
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
          disabled={busy}
          onClick={login}
          className="my-6 flex items-center justify-center gap-3 bg-white text-black font-semibold rounded-lg w-full py-4"
        >
          <Image src="/google.svg" alt="" width={20} height={20} />
          {busy ? "Verificando…" : "Entrar com Google"}
        </button>
        {message && (
          <div role="alert" className="text-primary">
            {message}
          </div>
        )}
      </article>
    </div>
  );
}
