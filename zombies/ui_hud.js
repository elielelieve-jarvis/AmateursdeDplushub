import {
  WEAPONS,
  WEAPON_BY_ID,
  PAP_TIERS,
  getWeaponStats,
  renderArsenalPanel
} from "../estetik/zombies_models.js";
import { BLEEDOUT_MS } from "./config.js";

export function createZombieHud(root, G) {
  const { ctx, mapCfg, diffCfg } = G;

  root.innerHTML = `
    <div class="zm-toolbar">
      <div class="zm-keys">
        <span class="zm-key"><strong>ZQSD</strong> Bouger / Échelle</span>
        <span class="zm-key"><strong>Espace</strong> Sauter</span>
        <span class="zm-key"><strong>Clic G / D</strong> Tirer / Viser</span>
        <span class="zm-key"><strong>Molette / 1-2</strong> Armes</span>
        <span class="zm-key"><strong>R</strong> Recharger</span>
        <span class="zm-key"><strong>E</strong> Acheter / PaP I-III / Déplacer Tourelle</span>
        <span class="zm-key"><strong>V</strong> Cut 🔪</span>
      </div>
      <div style="display:flex; gap:8px; flex-wrap:wrap;">
        <button type="button" id="zm-tb-arsenal" class="btn-ghost btn-mini">📊 Arsenal (${WEAPONS.length})</button>
        <button type="button" id="zm-fullscreen" class="btn-ghost btn-mini">⛶ Plein écran</button>
        <button type="button" id="zm-tb-rematch" class="btn-ghost btn-mini ${ctx.isHost() ? "" : "hidden"}">🔄 Relancer (3-2-1)</button>
        <button type="button" id="zm-tb-setup" class="btn-ghost btn-mini ${ctx.isHost() ? "" : "hidden"}">🗺️ Cartes & Mode</button>
      </div>
    </div>

    <div class="zm-wrap">
      <div id="zm-canvas-host" class="zm-canvas-host"></div>

      <div class="zm-hud">
        <div id="zm-aim-vig" class="zm-aim-vig"></div>
        <div id="zm-hurt-vig" class="zm-hurt-vig"></div>
        <div id="zm-screen-flash" class="zm-screen-flash"></div>

        <div class="zm-sb" id="zm-sb"></div>
        <div class="zm-buffs" id="zm-buffs"></div>
        <div class="zm-boss-hud" id="zm-boss-hud">
          <div class="zm-boss-top">
            <span id="zm-boss-lbl">👹 BOSS BLINDÉ</span>
            <span style="color:#facc15;font-size:0.68rem;">🛡️ IMMUNISÉ BOMBE & MORT INSTANT.</span>
          </div>
          <div class="zm-boss-track"><div id="zm-boss-fill" class="zm-boss-fill"></div></div>
        </div>

        <div class="zm-crosshair ret-classic" id="zm-ch">
          <div class="zm-ch-ring"></div>
          <div class="zm-ch-dot"></div>
          <div class="zm-ch-l" style="width:2px;height:7px;left:50%;top:0;transform:translateX(-50%);"></div>
          <div class="zm-ch-l" style="width:2px;height:7px;left:50%;bottom:0;transform:translateX(-50%);"></div>
          <div class="zm-ch-l" style="height:2px;width:7px;top:50%;left:0;transform:translateY(-50%);"></div>
          <div class="zm-ch-l" style="height:2px;width:7px;top:50%;right:0;transform:translateY(-50%);"></div>
        </div>
        <div class="zm-hitm" id="zm-hitm"></div>

        <div class="zm-toast" id="zm-toast"></div>
        <div class="zm-prompt" id="zm-prompt">
          <span id="zm-prompt-txt"></span>
          <div id="zm-prog-bar" class="zm-prog-bar hidden"><div id="zm-prog-fill" class="zm-prog-fill"></div></div>
        </div>

        <div class="zm-bottom-left">
          <div style="display:flex;justify-content:space-between;font-size:0.82rem;font-weight:800;">
            <span id="zm-hp-lbl">❤️ SANTÉ</span>
            <span id="zm-hp-txt">100 / 100</span>
          </div>
          <div class="zm-hp-bar"><div id="zm-hp-fill" class="zm-hp-fill"></div></div>
          <div id="zm-perks-row" class="zm-perks-row"></div>
        </div>

        <div class="zm-bottom-right">
          <div id="zm-wname" class="zm-wname">M1911</div>
          <div id="zm-wmeta" class="zm-wmeta">💥 28 • ⚡ 182 DPS</div>
          <div id="zm-ammo" class="zm-ammo">8 / 72</div>
          <div id="zm-slots" class="zm-slots"></div>
        </div>
      </div>

      <div id="zm-overlay" class="zm-overlay">
        <div id="zm-ov-box" class="zm-ov-box">
          <h2 id="zm-ov-title" style="color:#ffb703;">🧟 ${ctx.esc(mapCfg.icon + " " + mapCfg.name)}</h2>
          <div style="display:inline-flex;align-self:center;padding:3px 12px;border-radius:99px;font-weight:900;font-size:0.82rem;border:1.5px solid ${diffCfg.color};color:${diffCfg.color};background:rgba(0,0,0,0.4);">
            ${diffCfg.icon} MODE ${diffCfg.label.toUpperCase()} • PACK-A-PUNCH 3 NIVEAUX • RELIEF ORGANIQUE
          </div>
          <p id="zm-ov-sub" style="color:#cbd5e1; font-size:0.86rem;">
            ${ctx.esc(diffCfg.desc)}
          </p>
          <div id="zm-ov-recap" class="hidden" style="background:rgba(255,255,255,0.05);border-radius:10px;padding:10px;text-align:left;font-size:0.84rem;"></div>
          <div id="zm-ov-arsenal" class="hidden"></div>
          <label id="zm-sens-row" style="display:flex;align-items:center;justify-content:space-between;gap:10px;color:#f8fafc;font-size:0.84rem;">
            Sensibilité souris :
            <input id="zm-sens" type="range" min="0.5" max="3.0" step="0.1" value="${localStorage.getItem("dplus_fps_sens") || "1.3"}" style="width:160px;padding:0;" />
          </label>
          <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;">
            <button type="button" id="zm-play-btn" class="btn-primary">CLIQUE POUR SURVIVRE</button>
            <button type="button" id="zm-ov-arsenal-btn" class="btn-ghost">📊 Graphique des ${WEAPONS.length} armes</button>
          </div>
          <button type="button" id="zm-ov-rematch" class="btn-primary hidden">🔄 REJOUER (3-2-1)</button>
          <button type="button" id="zm-ov-setup" class="btn-ghost hidden">🗺️ Changer de carte / difficulté</button>
        </div>
      </div>

      <div id="zm-rematch-cd" class="zm-rematch-cd hidden">
        <div class="zm-cd-label">🔄 NOUVELLE SURVIE DANS</div>
        <div id="zm-cd-num" class="zm-cd-num">3</div>
      </div>
    </div>
  `;

  const els = {
    hostEl: root.querySelector("#zm-canvas-host"),
    overlay: root.querySelector("#zm-overlay"),
    ovBox: root.querySelector("#zm-ov-box"),
    ovTitle: root.querySelector("#zm-ov-title"),
    ovSub: root.querySelector("#zm-ov-sub"),
    ovRecap: root.querySelector("#zm-ov-recap"),
    ovArsenal: root.querySelector("#zm-ov-arsenal"),
    ovArsenalBtn: root.querySelector("#zm-ov-arsenal-btn"),
    sensRow: root.querySelector("#zm-sens-row"),
    sensSlider: root.querySelector("#zm-sens"),
    playBtn: root.querySelector("#zm-play-btn"),
    ovRematch: root.querySelector("#zm-ov-rematch"),
    ovSetup: root.querySelector("#zm-ov-setup"),
    tbRematch: root.querySelector("#zm-tb-rematch"),
    tbSetup: root.querySelector("#zm-tb-setup"),
    tbArsenal: root.querySelector("#zm-tb-arsenal"),
    fullscreenBtn: root.querySelector("#zm-fullscreen"),
    rematchCdEl: root.querySelector("#zm-rematch-cd"),
    rematchCdNum: root.querySelector("#zm-cd-num"),
    aimVig: root.querySelector("#zm-aim-vig"),
    hurtVig: root.querySelector("#zm-hurt-vig"),
    screenFlash: root.querySelector("#zm-screen-flash"),
    hudSb: root.querySelector("#zm-sb"),
    hudBuffs: root.querySelector("#zm-buffs"),
    hudBoss: root.querySelector("#zm-boss-hud"),
    hudBossLbl: root.querySelector("#zm-boss-lbl"),
    hudBossFill: root.querySelector("#zm-boss-fill"),
    hudCh: root.querySelector("#zm-ch"),
    hudHitm: root.querySelector("#zm-hitm"),
    hudToast: root.querySelector("#zm-toast"),
    hudPrompt: root.querySelector("#zm-prompt"),
    hudPromptTxt: root.querySelector("#zm-prompt-txt"),
    hudProgBar: root.querySelector("#zm-prog-bar"),
    hudProgFill: root.querySelector("#zm-prog-fill"),
    hudHpLbl: root.querySelector("#zm-hp-lbl"),
    hudHpTxt: root.querySelector("#zm-hp-txt"),
    hudHpFill: root.querySelector("#zm-hp-fill"),
    hudPerks: root.querySelector("#zm-perks-row"),
    hudWname: root.querySelector("#zm-wname"),
    hudWmeta: root.querySelector("#zm-wmeta"),
    hudAmmo: root.querySelector("#zm-ammo"),
    hudSlots: root.querySelector("#zm-slots")
  };

  let toastTimer = null, hitmTimer = null, hurtTimer = null, flashTimer = null;
  let lastCdShown = null;

  function showToast(msg, col = "#facc15") {
    els.hudToast.textContent = msg;
    els.hudToast.style.color = col;
    els.hudToast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => els.hudToast.classList.remove("show"), 2500);
  }

  function triggerHitm(crit) {
    els.hudHitm.classList.toggle("crit", crit);
    els.hudHitm.classList.add("show");
    G.fx.hit(crit);
    clearTimeout(hitmTimer);
    hitmTimer = setTimeout(() => els.hudHitm.classList.remove("show"), 140);
  }

  function flashHurt() {
    els.hurtVig.classList.add("show");
    clearTimeout(hurtTimer);
    hurtTimer = setTimeout(() => els.hurtVig.classList.remove("show"), 260);
  }

  function triggerScreenFlash(mode = "power", color = "rgba(250,204,21,0.45)") {
    clearTimeout(flashTimer);
    els.screenFlash.className = "zm-screen-flash";
    els.screenFlash.style.setProperty("--fl-col", color);
    void els.screenFlash.offsetWidth;
    els.screenFlash.classList.add(mode);
    flashTimer = setTimeout(() => {
      els.screenFlash.classList.remove("nuke", "power");
    }, mode === "nuke" ? 140 : 90);
  }

  function updateTurretAmmoText(nowDate = Date.now()) {
    const s = G.curSlot(), d = G.curDef();
    if (!d.isTurret) return;
    const tier = PAP_TIERS[s.pap] || PAP_TIERS[0];
    if (s.deployedGid) {
      const gd = G.activeGadgets.get(s.deployedGid);
      const remMs = (gd?.readyAt || 0) - nowDate;
      if (remMs > 0) {
        els.hudAmmo.textContent = `⏳ DÉPLOIEMENT ${(remMs / 1000).toFixed(1)}s`;
        els.hudAmmo.style.color = "#f97316";
      } else {
        els.hudAmmo.textContent = "DÉPLOYÉE";
        els.hudAmmo.style.color = s.pap > 0 ? tier.accent : "#2dd4bf";
      }
    } else {
      els.hudAmmo.textContent = "CLIC : POSER (3s)";
      els.hudAmmo.style.color = "#facc15";
    }
  }

  function updateWeaponUI() {
    const s = G.curSlot(), d = G.curDef();
    const tier = PAP_TIERS[s.pap] || PAP_TIERS[0];
    G.fpGun.userData.applyWeapon(WEAPON_BY_ID[s.id] || WEAPONS[0], s.pap, Boolean(s.deployedGid));

    els.hudWname.textContent = `${s.pap > 0 ? tier.short + " " : ""}${d.displayName} (${d.cat})`;
    els.hudWname.style.color = s.pap > 0 ? tier.accent : "#f8fafc";
    els.hudWname.style.textShadow = s.pap > 0 ? `0 0 10px ${tier.accent}88` : "none";

    if (d.isTurret) {
      const metaParts = [`💥 ${d.dmg}`, `⚡ ${d.dps} DPS`];
      if (d.turretType === "burst" && d.burstCount) metaParts.push(`🔥 Rafale ×${d.burstCount}`);
      if (d.pierce > 1) metaParts.push(`🗡️ ×${d.pierce}`);
      if (d.splash > 0) metaParts.push(`💣 ${d.splash}m`);
      metaParts.push(s.deployedGid ? "🔧 [E] sur tourelle pour bouger" : "∞ Munitions • 3s");
      els.hudWmeta.textContent = metaParts.join(" • ");
      updateTurretAmmoText(Date.now());
    } else {
      const metaParts = [`💥 ${d.burstDmg}`, `⚡ ${d.dps} DPS`, `🔄 ${d.rel}s`];
      if (d.pierce > 1) metaParts.push(`🗡️ ×${d.pierce}`);
      if (d.splash > 0) metaParts.push(`💣 ${d.splash}m`);
      els.hudWmeta.textContent = metaParts.join(" • ");

      els.hudAmmo.textContent = performance.now() < G.reloadUntil ? "RECHARGEMENT..." : `${s.ammo} / ${s.reserve}`;
      els.hudAmmo.style.color = s.ammo <= Math.ceil(s.magMax * 0.25) ? "#ef4444" : "#facc15";
    }

    els.hudSlots.innerHTML = G.weaponSlots.map((sl, i) => {
      const wd = getWeaponStats(sl.id, sl.pap);
      const stars = sl.pap > 0 ? ` ${"★".repeat(sl.pap)}` : "";
      const badge = sl.deployedGid ? " 📍" : "";
      return `<span class="zm-slot-pill ${i === G.activeSlot ? "active" : ""}">[${i + 1}] ${ctx.esc(wd.displayName)}${stars}${badge}</span>`;
    }).join("");

    els.hudCh.classList.remove("ret-classic", "ret-holo", "ret-prism", "ret-cosmic");
    els.hudCh.classList.add(`ret-${d.reticle || "classic"}`);
  }

  function updateHpPerksUI() {
    G.myMaxHp = G.perks.jugg ? 250 : 100;
    if (G.myStatus === "down") {
      const rem = Math.max(0, Math.ceil((BLEEDOUT_MS - (Date.now() - G.downAt)) / 1000));
      els.hudHpLbl.textContent = `🆘 À TERRE (${rem}s)`;
      els.hudHpTxt.textContent = "RAMPANT";
      els.hudHpFill.style.width = `${(rem / 25) * 100}%`;
      els.hudHpFill.style.background = "#ef4444";
    } else if (G.myStatus === "dead") {
      els.hudHpLbl.textContent = "💀 SPECTATEUR";
      els.hudHpTxt.textContent = "Prochaine manche";
      els.hudHpFill.style.width = "0%";
    } else {
      els.hudHpLbl.textContent = G.isCrouching ? "🥷 ACCROUPI" : "❤️ SANTÉ";
      els.hudHpTxt.textContent = `${Math.round(G.myHp)} / ${G.myMaxHp}`;
      els.hudHpFill.style.width = `${Math.max(0, Math.min(100, (G.myHp / G.myMaxHp) * 100))}%`;
      els.hudHpFill.style.background = G.myHp > G.myMaxHp * 0.5 ? "#22c55e" : (G.myHp > G.myMaxHp * 0.25 ? "#f59e0b" : "#ef4444");
    }

    const pList = [];
    if (G.perks.revive) pList.push(`<span class="zm-perk-ic" style="--pc:#38bdf8;">💙 Revive</span>`);
    if (G.perks.jugg) pList.push(`<span class="zm-perk-ic" style="--pc:#ef4444;">❤️ 250 HP</span>`);
    if (G.perks.double) pList.push(`<span class="zm-perk-ic" style="--pc:#f97316;">🔥 Dégâts +40%</span>`);
    if (G.perks.speed) pList.push(`<span class="zm-perk-ic" style="--pc:#10b981;">🔄 Recharge</span>`);
    if (G.perks.stamina) pList.push(`<span class="zm-perk-ic" style="--pc:#22c55e;">⚡ Vitesse</span>`);
    els.hudPerks.innerHTML = pList.join("");
  }

  function updateBossHud() {
    let bossCount = 0, totalHp = 0, totalMax = 0;
    for (const zm of G.zombieMeshes.values()) {
      if (!zm.visible || !zm.userData.isBoss) continue;
      bossCount++;
      totalHp += Math.max(0, zm.userData.hp ?? 0);
      totalMax += Math.max(1, zm.userData.maxHp ?? 1);
    }
    if (bossCount > 0 && !G.matchEnded) {
      els.hudBoss.classList.add("show");
      const pct = Math.max(0, Math.min(100, (totalHp / totalMax) * 100));
      els.hudBossLbl.textContent = bossCount > 1
        ? `👹 ${bossCount} BOSS BLINDÉS (${Math.round(totalHp)} HP)`
        : `👹 BOSS BLINDÉ — ${Math.round(totalHp)} / ${Math.round(totalMax)} HP`;
      els.hudBossFill.style.width = `${pct}%`;
    } else {
      els.hudBoss.classList.remove("show");
    }
  }

  function updateBuffsHud(nowDate) {
    const st = G.getLatestState();
    const buffsHtml = [];
    const instaS = Math.max(0, Math.ceil(((st?.instaUntil || 0) - nowDate) / 1000));
    const dblS = Math.max(0, Math.ceil(((st?.doubleUntil || 0) - nowDate) / 1000));
    if (instaS > 0) buffsHtml.push(`<span class="zm-buff-pill" style="--bc:#ef4444;">💀 MORT INSTANTANÉE ${instaS}s</span>`);
    if (dblS > 0) buffsHtml.push(`<span class="zm-buff-pill" style="--bc:#38bdf8;">✨ DOUBLE POINTS ${dblS}s</span>`);
    els.hudBuffs.innerHTML = buffsHtml.join("");
  }

  function updateScoreboard(st) {
    const pStates = st.playersState || {};
    const remZ = Math.max(0, (st.waveTotal || 0) - (ctx.isHost() ? G.hostWaveKilled : (st.waveKilled || 0)));
    const rosterArr = Object.values(st.roster || {});
    const rows = rosterArr.map((p) => {
      const ps = pStates[p.id] || {};
      const stP = p.id === ctx.myId ? { points: G.myPoints, kills: G.myKills } : (st.stats?.[p.id] || { points: 0, kills: 0 });
      const icon = ps.status === "down" ? "🆘" : (ps.status === "dead" ? "💀" : "🟢");
      return `
        <div class="zm-sb-row ${p.id === ctx.myId ? "me" : ""}">
          <span>${icon} ${ctx.esc(p.name)} <small style="color:#94a3b8;">(${stP.kills || 0}k)</small></span>
          <span class="zm-sb-pts">${Math.round(stP.points || 0)} pts</span>
        </div>
      `;
    }).join("");

    els.hudSb.innerHTML = `
      <div class="zm-wave-row">
        <span class="zm-wave-num">MANCHE ${st.wave || 1}</span>
        <span class="zm-diff-tag" style="--dc:${diffCfg.color};">${diffCfg.icon} ${diffCfg.label}</span>
      </div>
      <div style="font-size:0.74rem;color:#cbd5e1;font-weight:700;display:flex;justify-content:space-between;">
        <span>${mapCfg.icon} ${ctx.esc(mapCfg.name)}</span>
        <span>🧟 ${remZ} restants</span>
      </div>
      ${rows}
    `;

    const isHost = ctx.isHost();
    const cdActive = G.rematchAt > 0;
    els.tbRematch.classList.toggle("hidden", !isHost);
    els.tbSetup.classList.toggle("hidden", !isHost);
    els.tbRematch.disabled = cdActive;
    els.ovRematch.disabled = cdActive;
  }

  function showGameOver(st) {
    const isHost = ctx.isHost();
    const rosterArr = Object.values(st.roster || {});
    els.ovTitle.textContent = `💀 GAME OVER — MANCHE ${st.wave || 1}`;
    els.ovSub.innerHTML = `Score enregistré dans le classement <strong>${diffCfg.icon} ${diffCfg.label}</strong> & le <strong>🏆 Grand Tableau</strong> !`;
    els.ovRecap.innerHTML = rosterArr.map((p) => {
      const stP = st.stats?.[p.id] || {};
      return `<div style="display:flex;justify-content:space-between;padding:3px 0;">
        <strong>${ctx.esc(p.name)}</strong>
        <span>🧟 ${stP.kills || 0} kills • 💙 ${stP.revives || 0} revives • 💰 ${stP.points || 0} pts</span>
      </div>`;
    }).join("");
    els.ovRecap.classList.remove("hidden");
    els.ovArsenal.classList.add("hidden");
    els.ovBox.classList.remove("wide");
    els.sensRow.style.display = "none";
    els.playBtn.classList.add("hidden");
    els.ovRematch.classList.toggle("hidden", !isHost);
    els.ovSetup.classList.toggle("hidden", !isHost);
    els.overlay.classList.remove("hidden");
  }

  function toggleInGameArsenal(forceShow = null) {
    const wantShow = forceShow !== null ? forceShow : els.ovArsenal.classList.contains("hidden");
    if (wantShow && document.pointerLockElement) {
      try { document.exitPointerLock(); } catch {}
    }
    els.overlay.classList.remove("hidden");
    els.ovArsenal.classList.toggle("hidden", !wantShow);
    els.ovBox.classList.toggle("wide", wantShow);
    if (wantShow) {
      renderArsenalPanel(els.ovArsenal, {
        initialWeaponId: G.curSlot().id,
        initialPap: G.curSlot().pap,
        onClose: () => toggleInGameArsenal(false)
      });
    }
  }

  function hideArsenalOverlay() {
    els.ovArsenal.classList.add("hidden");
    els.ovBox.classList.remove("wide");
  }

  function resetRematchCountdown() {
    els.rematchCdEl.classList.add("hidden");
    lastCdShown = null;
  }

  function updateRematchCountdown(remMs) {
    const sec = Math.max(0, Math.ceil(remMs / 1000));
    els.rematchCdEl.classList.remove("hidden");
    const lbl = sec > 0 ? String(sec) : "GO!";
    if (lastCdShown !== lbl) {
      lastCdShown = lbl;
      els.rematchCdNum.textContent = lbl;
      els.rematchCdNum.style.animation = "none";
      void els.rematchCdNum.offsetWidth;
      els.rematchCdNum.style.animation = "";
      G.fx.countdownBeep(sec === 0);
    }
  }

  function dispose() {
    clearTimeout(toastTimer);
    clearTimeout(hitmTimer);
    clearTimeout(hurtTimer);
    clearTimeout(flashTimer);
  }

  return {
    els,
    showToast,
    triggerHitm,
    flashHurt,
    triggerScreenFlash,
    updateTurretAmmoText,
    updateWeaponUI,
    updateHpPerksUI,
    updateBossHud,
    updateBuffsHud,
    updateScoreboard,
    showGameOver,
    toggleInGameArsenal,
    hideArsenalOverlay,
    resetRematchCountdown,
    updateRematchCountdown,
    dispose
  };
}
