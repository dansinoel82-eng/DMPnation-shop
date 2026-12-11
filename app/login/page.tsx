"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import InstallApp from "@/components/InstallApp";

export default function Login() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setError(""); setBusy(true);
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    try {
      const body = mode === "login"
        ? { phone: f.phone, password: f.password }
        : { full_name: f.full_name, phone: f.phone, password: f.password, accept_privacy: f.accept === "on" };
      const { role } = await api<{ role: string }>(`/api/auth/${mode}`, { method: "POST", body: JSON.stringify(body) });
      router.push(role === "client" ? "/" : "/admin");
      router.refresh();
    } catch (err) { setError((err as Error).message); } finally { setBusy(false); }
  }

  return (
    <main className="wrap" style={{ maxWidth: 420 }}>
      <h1 style={{ margin: "24px 0 18px" }}>{mode === "login" ? "Connexion" : "Créer mon compte"}</h1>
      <form onSubmit={submit}>
        {mode === "register" && <label className="field">Nom complet<input name="full_name" required minLength={2} /></label>}
        <label className="field">Téléphone<input name="phone" type="tel" required inputMode="tel" /></label>
        <label className="field">Mot de passe<input name="password" type="password" required minLength={8} /></label>
        {mode === "register" && (
          <label style={{ display: "flex", gap: 8, marginBottom: 14, fontSize: 14 }}>
            <input name="accept" type="checkbox" required /> J’accepte la politique de confidentialité.
          </label>)}
        {error && <p className="err" role="alert">{error}</p>}
        <button className="btn" disabled={busy} style={{ width: "100%" }}>
          {mode === "login" ? "Me connecter" : "Créer mon compte"}
        </button>
      </form>
      <button className="btn alt" style={{ width: "100%", marginTop: 12 }}
        onClick={() => setMode(mode === "login" ? "register" : "login")}>
        {mode === "login" ? "Créer un compte" : "J’ai déjà un compte"}
      </button>
      <InstallApp />
    </main>
  );
}
