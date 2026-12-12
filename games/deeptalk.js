/**
 * Cartouche Hub Amateurs de D+ — DeepTalk · Le Refuge
 *
 * Emplacement attendu dans ton dépôt GitHub :
 *   - Cette cartouche : ./games/deeptalk.js
 *   - Le jeu 3D complet : ./deeptalk/index.html
 *
 * Rôle :
 *   1. Monte l'expérience 3D DeepTalk en plein cadre (avec bouton Plein Écran + ouverture onglet).
 *   2. Transmet automatiquement l'identité du joueur (roomCode, id, pseudo, couleur, avatar PNG)
 *      ainsi que la liste des joueurs du salon au jeu via URL + postMessage.
 */

let onMessageHandler = null;
let iframeEl = null;
let wrapperEl = null;

/**
 * Construit l'URL de lancement de ./deeptalk/index.html avec le contexte du salon.
 */
function buildDeepTalkUrl(ctx) {
  const params = new URLSearchParams({
    room: ctx.roomCode || localStorage.getItem("dplus_room") || "DPLUS",
    pid: ctx.myId || "",
    pseudo: ctx.myPseudo || "Invité",
    color: ctx.myColor || "#f5b942",
    host: ctx.isHost() ? "1" : "0",
    v: String(Date.now())
  });
  return `./deeptalk/index.html?${params.toString()}`;
}

/**
 * Envoie les infos temps réel du Hub (identité + joueurs présents + avatars) vers l'iframe DeepTalk.
 */
function postHubState(ctx) {
  if (!iframeEl || !iframeEl.contentWindow) return;
  try {
    iframeEl.contentWindow.postMessage(
      {
        type: "dplus:hub-state",
        roomCode: ctx.roomCode || localStorage.getItem("dplus_room") || "DPLUS",
        me: {
          id: ctx.myId,
          name: ctx.myPseudo,
          color: ctx.myColor,
          avatar: ctx.myAvatar,
          isHost: ctx.isHost()
        },
        players: ctx.getPlayers ? ctx.getPlayers() : {}
      },
      window.location.origin
    );
  } catch {
    // Fallback si ouvert en local (file://)
    try {
      iframeEl.contentWindow.postMessage(
        {
          type: "dplus:hub-state",
          roomCode: ctx.roomCode || "DPLUS",
          me: {
            id: ctx.myId,
            name: ctx.myPseudo,
            color: ctx.myColor,
            avatar: ctx.myAvatar,
            isHost: ctx.isHost()
          },
          players: ctx.getPlayers ? ctx.getPlayers() : {}
        },
        "*"
      );
    } catch {}
  }
}

export async function mount(stage, ctx) {
  const launchUrl = buildDeepTalkUrl(ctx);

  // Stockage en session pour un accès instantané depuis ./deeptalk/index.html
  try {
    sessionStorage.setItem(
      "dplus_deeptalk_session",
      JSON.stringify({
        roomCode: ctx.roomCode || localStorage.getItem("dplus_room") || "DPLUS",
        myId: ctx.myId,
        myPseudo: ctx.myPseudo,
        myColor: ctx.myColor,
        myAvatar: ctx.myAvatar
      })
    );
  } catch {}

  stage.innerHTML = `
    <div id="deeptalk-shell" style="
      position: relative;
      width: 100%;
      display: flex;
      flex-direction: column;
      gap: 10px;
    ">
      <!-- Barre discrète de contrôle d'affichage -->
      <div style="
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding: 10px 14px;
        border-radius: 14px;
        background: rgba(15, 23, 42, 0.72);
        border: 1px solid rgba(255, 255, 255, 0.12);
        backdrop-filter: blur(12px);
      ">
        <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
          <span style="font-size:1.15rem;">🏔️</span>
          <div>
            <div style="font-weight:800;font-size:0.92rem;color:#f8fafc;">
              DeepTalk · Le Refuge Alpin
            </div>
            <div style="font-size:0.75rem;color:#94a3b8;">
              Salon <strong style="color:#fbbf24;">${ctx.esc(ctx.roomCode || "DPLUS")}</strong> · Espace chill & discussions (non classé)
            </div>
          </div>
        </div>

        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
          <button id="dt-btn-fullscreen" type="button" style="
            padding: 7px 12px;
            border-radius: 10px;
            border: 1px solid rgba(251, 191, 36, 0.45);
            background: rgba(251, 191, 36, 0.16);
            color: #fde68a;
            font-weight: 700;
            font-size: 0.78rem;
            cursor: pointer;
          ">⛶ Plein écran</button>
          <a id="dt-btn-newtab" href="${ctx.esc(launchUrl)}" target="_blank" rel="noopener" style="
            padding: 7px 12px;
            border-radius: 10px;
            border: 1px solid rgba(255, 255, 255, 0.16);
            background: rgba(255, 255, 255, 0.06);
            color: #e2e8f0;
            font-weight: 600;
            font-size: 0.78rem;
            text-decoration: none;
          ">↗️ Onglet dédié</a>
        </div>
      </div>

      <!-- Zone d'intégration WebGL 3D -->
      <div id="deeptalk-viewport" style="
        position: relative;
        width: 100%;
        height: min(78vh, 820px);
        min-height: 480px;
        border-radius: 18px;
        overflow: hidden;
        background: #0a121e;
        border: 1px solid rgba(255, 255, 255, 0.14);
        box-shadow: 0 20px 50px rgba(0, 0, 0, 0.45);
      ">
        <div id="deeptalk-status" style="
          position: absolute;
          inset: 0;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 10px;
          padding: 24px;
          text-align: center;
          color: #cbd5e1;
          font-size: 0.9rem;
          pointer-events: none;
        ">
          <div style="font-size:2rem;">🏔️</div>
          <div>Chargement du Refuge 3D...</div>
        </div>
      </div>
    </div>
  `;

  wrapperEl = stage.querySelector("#deeptalk-viewport");
  const statusEl = stage.querySelector("#deeptalk-status");
  const btnFs = stage.querySelector("#dt-btn-fullscreen");

  // Vérification douce de la présence de ./deeptalk/index.html
  let fileExists = true;
  try {
    const res = await fetch("./deeptalk/index.html", { method: "HEAD", cache: "no-store" });
    if (!res.ok) fileExists = false;
  } catch {
    // En cas d'environnement restrictif, on tente quand même le chargement iframe
    fileExists = true;
  }

  if (!fileExists) {
    statusEl.style.pointerEvents = "auto";
    statusEl.innerHTML = `
      <div style="font-size:2.4rem;">📦</div>
      <div style="font-weight:800;font-size:1.05rem;color:#fbbf24;">Emplacement DeepTalk prêt !</div>
      <div style="max-width:460px;line-height:1.5;color:#cbd5e1;">
        Glisse ton fichier du chalet renommé en <code style="color:#fde68a;background:rgba(255,255,255,0.08);padding:2px 6px;border-radius:6px;">index.html</code>
        dans le dossier <code style="color:#fde68a;background:rgba(255,255,255,0.08);padding:2px 6px;border-radius:6px;">/deeptalk/</code> de ton dépôt GitHub, puis recharge la page.
      </div>
    `;
    return;
  }

  // Création de l'iframe WebGL avec permissions PointerLock + Fullscreen + Autoplay
  iframeEl = document.createElement("iframe");
  iframeEl.src = launchUrl;
  iframeEl.title = "DeepTalk — Le Refuge Alpin 3D";
  iframeEl.allow = "pointer-lock; fullscreen; autoplay";
  iframeEl.allowFullscreen = true;
  iframeEl.style.cssText = "position:relative;z-index:2;width:100%;height:100%;border:0;display:block;";

  iframeEl.addEventListener("load", () => {
    if (statusEl) statusEl.style.display = "none";
    postHubState(ctx);
  });

  wrapperEl.appendChild(iframeEl);

  // Plein écran natif sur le conteneur 3D
  btnFs.addEventListener("click", async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else if (wrapperEl.requestFullscreen) {
        await wrapperEl.requestFullscreen();
      }
    } catch {}
  });

  // Synchronisation continue si des joueurs rejoignent ou quittent le salon
  if (typeof ctx.onPlayersChange === "function") {
    ctx.onPlayersChange(() => postHubState(ctx));
  }

  // Écoute des demandes éventuelles provenant de l'iframe (ex: demande d'identité ou retour lobby)
  onMessageHandler = (event) => {
    const data = event?.data;
    if (!data || typeof data !== "object") return;
    if (data.type === "deeptalk:ready") {
      postHubState(ctx);
    } else if (data.type === "deeptalk:back-lobby" && typeof ctx.backToLobby === "function") {
      ctx.backToLobby();
    }
  };
  window.addEventListener("message", onMessageHandler);
}

export function unmount() {
  if (onMessageHandler) {
    window.removeEventListener("message", onMessageHandler);
    onMessageHandler = null;
  }
  if (document.fullscreenElement && document.fullscreenElement === wrapperEl) {
    try { document.exitFullscreen(); } catch {}
  }
  if (iframeEl) {
    iframeEl.src = "about:blank";
    iframeEl = null;
  }
  wrapperEl = null;
}
