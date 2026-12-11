"use client";
import { useEffect, useState } from "react";

type PromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };

export default function InstallApp() {
  const [ready, setReady] = useState(false);
  const [evt, setEvt] = useState<PromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [help, setHelp] = useState(false);
  const [env, setEnv] = useState<"ios" | "inapp" | "other">("other");

  useEffect(() => {
    const ua = navigator.userAgent;
    const standalone = window.matchMedia("(display-mode: standalone)").matches || (navigator as unknown as { standalone?: boolean }).standalone === true;
    setInstalled(standalone);
    setEnv(/FBAN|FBAV|Instagram|Line\/|MicroMessenger/i.test(ua) ? "inapp" : /iphone|ipad|ipod/i.test(ua) ? "ios" : "other");
    const onPrompt = (e: Event) => { e.preventDefault(); setEvt(e as PromptEvent); };
    const onInstalled = () => { setInstalled(true); setEvt(null); };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    setReady(true);
    return () => { window.removeEventListener("beforeinstallprompt", onPrompt); window.removeEventListener("appinstalled", onInstalled); };
  }, []);

  if (!ready || installed) return null;

  async function install() {
    if (evt) { await evt.prompt(); const c = await evt.userChoice; if (c.outcome === "accepted") setInstalled(true); setEvt(null); }
    else setHelp(h => !h);
  }

  return (
    <div className="panel install">
      <div className="install-row">
        <span className="mark" aria-hidden="true">D</span>
        <div><b>Installer l’application</b><span className="muted" style={{ display: "block" }}>Accès rapide depuis ton écran d’accueil, sans passer par le navigateur.</span></div>
        <button className="btn" onClick={install} aria-expanded={!evt ? help : undefined}>Installer</button>
      </div>
      {help && !evt && (
        <ol className="muted install-help">
          {env === "inapp" && <li>Ouvre cette page dans <b>Chrome</b> ou <b>Safari</b> (menu du navigateur actuel, « Ouvrir dans le navigateur »).</li>}
          {env === "ios"
            ? <><li>Touche le bouton <b>Partager</b> de Safari.</li><li>Choisis <b>Sur l’écran d’accueil</b>.</li><li>Valide avec <b>Ajouter</b>.</li></>
            : <><li>Ouvre le menu du navigateur (⋮ ou ⋯).</li><li>Choisis <b>Installer l’application</b> ou <b>Ajouter à l’écran d’accueil</b>.</li></>}
        </ol>
      )}
    </div>
  );
}
