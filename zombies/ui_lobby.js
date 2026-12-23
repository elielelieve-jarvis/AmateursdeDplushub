import { WEAPONS, renderArsenalPanel } from "../../estetik/zombies_models.js";
import { MAPS } from "../../estetik/zombies_maps.js";
import { DIFFICULTIES, DIFF_ORDER } from "./config.js";

export const ZOMBIE_STYLES = `
  .zm-fs-shell { display: flex; flex-direction: column; gap: 12px; width: 100%; }
  .zm-fs-shell:fullscreen { background: #05070e; padding: 12px 16px; overflow-y: auto; }
  .zm-fs-shell:fullscreen .zm-wrap { height: calc(100vh - 68px); min-height: 0; border-radius: 10px; }
  #zm-root { display: flex; flex-direction: column; gap: 14px; width: 100%; }
  .zm-card { display: flex; flex-direction: column; gap: 14px; }
  .zm-map-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 12px; }
  .zm-map-btn {
    padding: 14px; border-radius: 12px; text-align: left;
    background: rgba(12, 16, 30, 0.92); border: 1.5px solid rgba(255,255,255,0.16);
    color: #f8fafc; transition: 0.15s;
  }
  .zm-map-btn.active {
    border-color: #fb5607; background: rgba(251, 86, 7, 0.18);
    box-shadow: 0 0 18px rgba(251, 86, 7, 0.3);
  }
  .zm-map-btn strong { display: block; font-size: 1rem; margin-bottom: 4px; }
  .zm-map-btn small { color: #94a3b8; font-size: 0.8rem; }

  .zm-diff-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(175px, 1fr)); gap: 10px; }
  .zm-diff-btn {
    padding: 12px; border-radius: 12px; text-align: left;
    background: rgba(10, 14, 26, 0.92); border: 1.5px solid rgba(255,255,255,0.14);
    color: #f8fafc; transition: 0.15s;
  }
  .zm-diff-btn.active {
    border-color: var(--dc);
    background: color-mix(in srgb, var(--dc) 18%, rgba(10, 14, 26, 0.95));
    box-shadow: 0 0 16px color-mix(in srgb, var(--dc) 35%, transparent);
  }
  .zm-diff-btn strong { display: block; font-size: 0.96rem; margin-bottom: 4px; color: var(--dc); }
  .zm-diff-btn small { color: #cbd5e1; font-size: 0.76rem; line-height: 1.3; display: block; }

  .zm-records-box {
    background: rgba(8, 12, 24, 0.88); border: 1px solid rgba(255, 183, 3, 0.35);
    border-radius: 12px; padding: 12px 14px; display: flex; flex-direction: column; gap: 10px;
  }
  .zm-rec-tabs { display: flex; flex-wrap: wrap; gap: 6px; }
  .zm-rec-tab {
    padding: 5px 11px; border-radius: 99px; font-size: 0.78rem; font-weight: 800;
    background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.16);
    color: #cbd5e1; transition: 0.15s;
  }
  .zm-rec-tab.active {
    border-color: var(--dc); color: #ffffff;
    background: color-mix(in srgb, var(--dc) 25%, rgba(10, 14, 26, 0.9));
    box-shadow: 0 0 12px color-mix(in srgb, var(--dc) 30%, transparent);
  }
  .zm-rec-row {
    display: flex; justify-content: space-between; align-items: center; gap: 10px;
    font-size: 0.84rem; padding: 6px 10px; border-radius: 8px;
    background: rgba(255,255,255,0.04);
  }

  .zm-toolbar { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px; }
  .zm-keys { display: flex; flex-wrap: wrap; gap: 6px; font-size: 0.76rem; color: #cbd5e1; }
  .zm-key { padding: 3px 8px; border-radius: 7px; background: rgba(255,255,255,0.08); border: 1px solid rgba(255,255,255,0.16); }
  .zm-key strong { color: #ffb703; }

  .zm-wrap {
    position: relative; width: 100%; height: 68vh; min-height: 460px;
    border-radius: 16px; overflow: hidden; background: #070a12;
    border: 2px solid rgba(255,255,255,0.2); user-select: none;
  }
  .zm-canvas-host { width: 100%; height: 100%; }
  .zm-canvas-host canvas { display: block; width: 100%; height: 100%; }

  .zm-hud { position: absolute; inset: 0; pointer-events: none; font-family: 'Segoe UI', system-ui, sans-serif; }
  .zm-aim-vig { position: absolute; inset: 0; background: radial-gradient(circle at center, transparent 50%, rgba(0,0,0,0.62) 100%); opacity: 0; transition: opacity 0.1s; }
  .zm-aim-vig.show { opacity: 1; }
  .zm-hurt-vig { position: absolute; inset: 0; box-shadow: inset 0 0 110px rgba(220, 38, 38, 0.9); opacity: 0; transition: opacity 0.15s; }
  .zm-hurt-vig.show { opacity: 1; }
  .zm-screen-flash { position: absolute; inset: 0; opacity: 0; pointer-events: none; transition: opacity 0.9s ease-out; }
  .zm-screen-flash.nuke { background: radial-gradient(circle at center, rgba(255,255,255,0.96), rgba(74,222,128,0.85)); opacity: 0.95; transition: none; }
  .zm-screen-flash.power { background: radial-gradient(circle at center, transparent 35%, var(--fl-col, rgba(250,204,21,0.45)) 100%); opacity: 0.85; transition: none; }

  .zm-crosshair { position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); width: 30px; height: 30px; transition: transform 0.12s; }
  .zm-ch-dot { position: absolute; top: 50%; left: 50%; width: 4px; height: 4px; background: #ffffff; border-radius: 50%; transform: translate(-50%, -50%); box-shadow: 0 0 3px #000; }
  .zm-ch-l { position: absolute; background: #ffffff; box-shadow: 0 0 3px #000; }
  .zm-ch-ring { position: absolute; inset: 3px; border-radius: 50%; border: 2px solid transparent; opacity: 0; transition: 0.12s; }
  .zm-crosshair.aiming .zm-ch-dot, .zm-crosshair.aiming .zm-ch-l { background: #facc15; }
  .zm-crosshair.ret-holo .zm-ch-dot { background: #e879f9; box-shadow: 0 0 8px #e879f9; width: 5px; height: 5px; }
  .zm-crosshair.ret-holo .zm-ch-ring { opacity: 0.85; border-color: #e879f9; box-shadow: 0 0 8px #e879f9; }
  .zm-crosshair.ret-prism .zm-ch-dot { background: #00f5ff; box-shadow: 0 0 10px #00f5ff; width: 5px; height: 5px; }
  .zm-crosshair.ret-prism .zm-ch-l { background: #00f5ff; }
  .zm-crosshair.ret-prism .zm-ch-ring { opacity: 0.9; border-radius: 3px; transform: rotate(45deg); border-color: #00f5ff; box-shadow: 0 0 10px #00f5ff; }
  .zm-crosshair.ret-cosmic .zm-ch-dot { background: #facc15; box-shadow: 0 0 12px #ff2a6d; width: 6px; height: 6px; }
  .zm-crosshair.ret-cosmic .zm-ch-l { background: #ff2a6d; box-shadow: 0 0 8px #ff2a6d; }
  .zm-crosshair.ret-cosmic .zm-ch-ring { opacity: 1; border-color: #ff2a6d; border-style: dashed; box-shadow: 0 0 12px #ff2a6d; }

  .zm-hitm { position: absolute; top: 50%; left: 50%; width: 24px; height: 24px; transform: translate(-50%, -50%) scale(0.8); opacity: 0; transition: 0.1s; }
  .zm-hitm.show { opacity: 1; transform: translate(-50%, -50%) scale(1.1); }
  .zm-hitm::before, .zm-hitm::after { content: ""; position: absolute; top: 50%; left: 50%; width: 22px; height: 3px; background: #fff; }
  .zm-hitm.crit::before, .zm-hitm.crit::after { background: #ef4444; }
  .zm-hitm::before { transform: translate(-50%, -50%) rotate(45deg); }
  .zm-hitm::after { transform: translate(-50%, -50%) rotate(-45deg); }

  .zm-sb { position: absolute; top: 12px; left: 12px; background: rgba(10, 14, 24, 0.86); backdrop-filter: blur(5px); border: 1px solid rgba(255,255,255,0.2); border-radius: 12px; padding: 9px 12px; min-width: 235px; display: flex; flex-direction: column; gap: 6px; }
  .zm-wave-row { display: flex; justify-content: space-between; align-items: center; gap: 8px; border-bottom: 1px solid rgba(255,255,255,0.12); padding-bottom: 5px; }
  .zm-wave-num { font-size: 1.32rem; font-weight: 900; color: #ef4444; text-shadow: 0 0 10px rgba(239,68,68,0.6); }
  .zm-diff-tag { font-size: 0.68rem; font-weight: 900; padding: 2px 7px; border-radius: 99px; border: 1px solid var(--dc); color: var(--dc); background: rgba(0,0,0,0.45); letter-spacing: 0.4px; text-transform: uppercase; }
  .zm-sb-row { display: flex; justify-content: space-between; align-items: center; gap: 8px; font-size: 0.78rem; font-weight: 700; padding: 2px 5px; border-radius: 5px; }
  .zm-sb-row.me { background: rgba(0, 212, 255, 0.16); }
  .zm-sb-pts { color: #facc15; font-weight: 900; }

  .zm-buffs { position: absolute; top: 12px; left: 50%; transform: translateX(-50%); display: flex; gap: 8px; flex-wrap: wrap; justify-content: center; }
  .zm-buff-pill { padding: 5px 12px; border-radius: 99px; font-size: 0.82rem; font-weight: 900; background: rgba(15, 23, 42, 0.9); border: 1.5px solid var(--bc); box-shadow: 0 0 12px var(--bc); }

  .zm-boss-hud { position: absolute; top: 52px; left: 50%; transform: translateX(-50%); width: min(420px, 60vw); background: rgba(24, 6, 10, 0.9); border: 1.5px solid #ef4444; border-radius: 10px; padding: 7px 12px; box-shadow: 0 0 22px rgba(239, 68, 68, 0.45); display: none; flex-direction: column; gap: 4px; }
  .zm-boss-hud.show { display: flex; }
  .zm-boss-top { display: flex; justify-content: space-between; align-items: center; gap: 8px; font-size: 0.78rem; font-weight: 900; color: #fecaca; letter-spacing: 0.4px; }
  .zm-boss-track { width: 100%; height: 10px; border-radius: 99px; overflow: hidden; background: rgba(255,255,255,0.14); }
  .zm-boss-fill { height: 100%; width: 100%; background: linear-gradient(90deg, #991b1b, #ef4444, #f97316); transition: width 0.12s linear; }

  .zm-prompt { position: absolute; bottom: 112px; left: 50%; transform: translateX(-50%); background: rgba(10, 14, 26, 0.92); color: #f8fafc; border: 1.5px solid #facc15; border-radius: 11px; padding: 8px 16px; font-size: 0.92rem; font-weight: 800; text-align: center; display: none; flex-direction: column; gap: 5px; min-width: 260px; }
  .zm-prompt.show { display: flex; }
  .zm-prog-bar { width: 100%; height: 8px; background: rgba(255,255,255,0.18); border-radius: 99px; overflow: hidden; }
  .zm-prog-fill { height: 100%; width: 0%; background: #38bdf8; }

  .zm-toast { position: absolute; top: 20%; left: 50%; transform: translateX(-50%); background: rgba(10, 14, 26, 0.92); color: #facc15; max-width: 82%; padding: 7px 16px; border-radius: 99px; font-weight: 900; font-size: 0.94rem; border: 1px solid rgba(250, 204, 21, 0.55); opacity: 0; transition: opacity 0.18s; text-align: center; }
  .zm-toast.show { opacity: 1; }

  .zm-bottom-left { position: absolute; bottom: 14px; left: 14px; background: rgba(10, 14, 26, 0.86); padding: 10px 14px; border-radius: 12px; border: 1px solid rgba(255,255,255,0.2); min-width: 210px; display: flex; flex-direction: column; gap: 6px; }
  .zm-hp-bar { width: 100%; height: 10px; background: rgba(255,255,255,0.16); border-radius: 99px; overflow: hidden; }
  .zm-hp-fill { height: 100%; width: 100%; background: #22c55e; transition: width 0.1s; }
  .zm-perks-row { display: flex; gap: 5px; flex-wrap: wrap; min-height: 22px; }
  .zm-perk-ic { font-size: 0.78rem; font-weight: 800; padding: 2px 7px; border-radius: 6px; background: rgba(255,255,255,0.1); border: 1px solid var(--pc); }

  .zm-bottom-right { position: absolute; bottom: 14px; right: 14px; background: rgba(10, 14, 26, 0.88); padding: 10px 14px; border-radius: 12px; border: 1px solid rgba(255,255,255,0.2); min-width: 265px; text-align: right; display: flex; flex-direction: column; gap: 4px; }
  .zm-wname { font-size: 0.98rem; font-weight: 900; color: #f8fafc; }
  .zm-wmeta { font-size: 0.72rem; color: #94a3b8; font-weight: 700; }
  .zm-ammo { font-size: 1.55rem; font-weight: 900; color: #facc15; line-height: 1.1; }
  .zm-slots { display: flex; justify-content: flex-end; gap: 6px; font-size: 0.74rem; color: #94a3b8; }
  .zm-slot-pill { padding: 2px 7px; border-radius: 6px; background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.12); }
  .zm-slot-pill.active { border-color: #00d4ff; color: #ffffff; background: rgba(0,212,255,0.16); }

  .zm-overlay { position: absolute; inset: 0; background: rgba(6, 9, 18, 0.82); backdrop-filter: blur(5px); display: flex; align-items: center; justify-content: center; padding: 16px; z-index: 5; overflow-y: auto; }
  .zm-overlay.hidden { display: none; }
  .zm-ov-box { background: rgba(14, 19, 34, 0.96); border: 1.5px solid rgba(255,255,255,0.22); border-radius: 16px; padding: 20px 24px; max-width: 540px; width: 100%; display: flex; flex-direction: column; gap: 11px; text-align: center; }
  .zm-ov-box.wide { max-width: 820px; text-align: left; }

  .zm-rematch-cd { position: absolute; inset: 0; z-index: 15; pointer-events: none; background: rgba(5, 7, 15, 0.65); backdrop-filter: blur(4px); display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; }
  .zm-rematch-cd.hidden { display: none; }
  .zm-cd-label { font-size: 1.05rem; font-weight: 900; letter-spacing: 2px; color: #ffb703; text-shadow: 0 2px 12px #000; }
  .zm-cd-num { font-size: 5.5rem; font-weight: 900; line-height: 1; color: #ef4444; text-shadow: 0 0 32px rgba(239, 68, 68, 0.85), 0 4px 16px #000; animation: zmCdPop 0.4s ease-out; }
  @keyframes zmCdPop { from { transform: scale(1.45); opacity: 0.35; } to { transform: scale(1); opacity: 1; } }
`;

export function renderZombieLobby({
  root,
  ctx,
  selMap,
  selDiff,
  recordTabDiff,
  allRecords,
  showLobbyArsenal,
  onToggleArsenal,
  onToggleFullscreen,
  onSelectRecordTab,
  onSelectMap,
  onSelectDiff,
  onLaunch
}) {
  const isHost = ctx.isHost();
  const activeRecTab = DIFFICULTIES[recordTabDiff] ? recordTabDiff : selDiff;
  const nbPlayers = Object.keys(ctx.getPlayers()).length;

  const recordsByDiff = { facile: [], moyen: [], difficile: [], impossible: [] };
  Object.values(allRecords || {}).forEach((r) => {
    const dKey = DIFFICULTIES[r?.difficulty] ? r.difficulty : "facile";
    recordsByDiff[dKey].push(r);
  });
  DIFF_ORDER.forEach((k) => {
    recordsByDiff[k].sort((a, b) => (b.sortValue || 0) - (a.sortValue || 0));
  });

  const activeRecList = recordsByDiff[activeRecTab] || [];
  const tabDiffCfg = DIFFICULTIES[activeRecTab];
  const selDiffCfg = DIFFICULTIES[selDiff];

  root.innerHTML = `
    <div class="card zm-card">
      <div class="zm-toolbar">
        <div class="zm-keys">
          <span class="zm-key"><strong>${WEAPONS.length} armes</strong> 3D + Tactiques</span>
          <span class="zm-key"><strong>✨ PaP I / II / III</strong> Mutations</span>
          <span class="zm-key"><strong>🏔️ Relief 3D</strong> Organique & Météo</span>
          <span class="zm-key"><strong>💾 Record</strong> Auto-sauvé</span>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" id="zm-setup-arsenal" class="btn-ghost btn-mini">${showLobbyArsenal ? "✕ Fermer Arsenal" : `📊 Graphique des ${WEAPONS.length} armes`}</button>
          <button type="button" id="zm-setup-fs" class="btn-ghost btn-mini">⛶ Plein écran</button>
        </div>
      </div>

      <div id="zm-lobby-arsenal-host" class="${showLobbyArsenal ? "" : "hidden"}"></div>

      <h3 style="color:#ffb703;">🗺️ 1. Choisis la carte (${nbPlayers} survivant${nbPlayers > 1 ? "s" : ""})</h3>

      <div class="zm-map-grid">
        ${Object.values(MAPS).map((m) => `
          <button type="button" class="zm-map-btn ${selMap === m.id ? "active" : ""}" data-map="${m.id}" ${isHost ? "" : "disabled"}>
            <strong>${m.icon} ${m.name}</strong>
            <small>${m.desc}</small>
          </button>
        `).join("")}
      </div>

      <h3 style="color:#ffb703;">🔥 2. Choisis la difficulté</h3>

      <div class="zm-diff-grid">
        ${DIFF_ORDER.map((id) => {
          const d = DIFFICULTIES[id];
          return `
            <button type="button" class="zm-diff-btn ${selDiff === d.id ? "active" : ""}" style="--dc:${d.color};" data-diff="${d.id}" ${isHost ? "" : "disabled"}>
              <strong>${d.icon} ${d.label}</strong>
              <small>${d.desc}</small>
            </button>
          `;
        }).join("")}
      </div>

      <div class="zm-records-box">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
          <strong style="color:#ffb703;font-size:0.92rem;">🏆 Records All-Time par difficulté</strong>
          <div class="zm-rec-tabs">
            ${DIFF_ORDER.map((id) => {
              const d = DIFFICULTIES[id];
              const cnt = recordsByDiff[id].length;
              return `
                <button type="button" class="zm-rec-tab ${activeRecTab === id ? "active" : ""}" style="--dc:${d.color};" data-rectab="${id}">
                  ${d.icon} ${d.label} (${cnt})
                </button>
              `;
            }).join("")}
          </div>
        </div>

        ${activeRecList.length > 0 ? activeRecList.slice(0, 6).map((r, i) => `
          <div class="zm-rec-row">
            <span>${i === 0 ? "🥇" : (i === 1 ? "🥈" : (i === 2 ? "🥉" : `#${i + 1}`))} <strong>${ctx.esc(r.title || "Partie")}</strong></span>
            <span style="color:${tabDiffCfg.color};font-weight:900;">${ctx.esc(r.scoreLabel || "")}</span>
          </div>
        `).join("") : `
          <div style="font-size:0.82rem;color:#94a3b8;">
            Aucun record en mode <strong style="color:${tabDiffCfg.color};">${tabDiffCfg.icon} ${tabDiffCfg.label}</strong> pour l'instant — à toi d'inaugurer le classement !
          </div>
        `}
      </div>

      ${isHost ? `
        <button type="button" id="zm-launch" class="btn-primary">
          🧟 LANCER : ${MAPS[selMap].name.toUpperCase()} (${selDiffCfg.icon} ${selDiffCfg.label.toUpperCase()})
        </button>
      ` : `<p class="hint" style="text-align:center;">En attente que l'hôte (👑) lance la survie (${MAPS[selMap].name} — ${selDiffCfg.icon} ${selDiffCfg.label})...</p>`}
    </div>
  `;

  if (showLobbyArsenal) {
    const host = root.querySelector("#zm-lobby-arsenal-host");
    if (host) renderArsenalPanel(host, { onClose: () => onToggleArsenal(false) });
  }

  root.querySelector("#zm-setup-arsenal")?.addEventListener("click", () => onToggleArsenal());
  root.querySelector("#zm-setup-fs")?.addEventListener("click", onToggleFullscreen);

  root.querySelectorAll("[data-rectab]").forEach((btn) => {
    btn.addEventListener("click", () => onSelectRecordTab(btn.dataset.rectab));
  });

  if (isHost) {
    root.querySelectorAll("[data-map]").forEach((btn) => {
      btn.addEventListener("click", () => onSelectMap(btn.dataset.map));
    });
    root.querySelectorAll("[data-diff]").forEach((btn) => {
      btn.addEventListener("click", () => onSelectDiff(btn.dataset.diff));
    });
    root.querySelector("#zm-launch")?.addEventListener("click", () => onLaunch(selMap, selDiff));
  }
}
