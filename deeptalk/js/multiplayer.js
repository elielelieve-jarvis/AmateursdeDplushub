// ... existing code ...
  const badgeSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: badgeTex, transparent: true, depthTest: false })
  );
  badgeSprite.scale.set(1.72, 0.44, 1);
  badgeSprite.position.set(0, 2.18, 0);
  badgeSprite.renderOrder = 20;
  badgeSprite.visible = showBadge;
  group.add(badgeSprite);

  // Empêche Three.js de masquer par erreur un joueur distant lors d'une animation ou d'un changement de lumière
  group.traverse((obj) => {
    obj.frustumCulled = false;
  });

  const avatar = {
// ... existing code ...
  if (isSitting) {
    // Posture assise naturelle : posé SUR les bûches/bancs/herbe sans s'enfoncer dans le sol
    avatar.bodyRoot.position.y = lerp(avatar.bodyRoot.position.y, -0.22, k);
    avatar.leftLeg.rotation.x = lerp(avatar.leftLeg.rotation.x, 1.38, k);
    avatar.rightLeg.rotation.x = lerp(avatar.rightLeg.rotation.x, 1.38, k);
    avatar.leftArm.rotation.x = lerp(avatar.leftArm.rotation.x, 0.42, k);
    avatar.rightArm.rotation.x = lerp(avatar.rightArm.rotation.x, 0.42, k);
    avatar.leftArm.rotation.z = lerp(avatar.leftArm.rotation.z, 0.14, k);
    avatar.rightArm.rotation.z = lerp(avatar.rightArm.rotation.z, -0.14, k);
    avatar.badgeSprite.position.y = lerp(avatar.badgeSprite.position.y, 1.92, k);
  } else if (isEditing) {
// ... existing code ...
    hubAvatarsById: {},
    unsubs: [],
    serverTimeOffset: 0,
    heartbeatTimer: null,
    lastPosSentAt: 0,
    lastSentHash: '',
    lastWorldPushAt: 0,
    lastCursorSentAt: 0
  };
  const serverNow = () => Date.now() + state.serverTimeOffset;
  try {
    sessionStorage.setItem('dplus_myId', state.myId);
  } catch {}
// ... existing code ...
    rp.data = pdata;
    const footY =
      typeof pdata.footY === 'number' && Number.isFinite(pdata.footY)
        ? pdata.footY
        : (typeof pdata.y === 'number' && Number.isFinite(pdata.y) ? pdata.y : CHALET_FLOOR_Y + 1.68) -
          (pdata.mode === 'sit' ? 1.05 : 1.68);
    rp.targetPos.set(
      typeof pdata.x === 'number' && Number.isFinite(pdata.x) ? pdata.x : rp.targetPos.x,
      footY,
      typeof pdata.z === 'number' && Number.isFinite(pdata.z) ? pdata.z : rp.targetPos.z
    );
    if (typeof pdata.yaw === 'number' && Number.isFinite(pdata.yaw)) rp.targetYaw = pdata.yaw;
    if (typeof pdata.pitch === 'number' && Number.isFinite(pdata.pitch)) rp.targetPitch = pdata.pitch;
    rp.group.visible = true;
    rp.avatar.updateAppearance(pdata.name || 'Ami', pdata.color || '#f5b942', avatarSrc, statusIcon);
  }
// ... existing code ...
      set(ref(state.db, roomPath(`players/${state.myId}`)), {
        id: state.myId,
        name: state.myPseudo,
        color: state.myColor,
        avatar: state.myAvatar || '',
        x: Number(playerPos.x.toFixed(2)),
        y: Number(playerPos.y.toFixed(2)),
        footY: Number(fY.toFixed(2)),
        z: Number(playerPos.z.toFixed(2)),
        yaw: Number(playerYaw.toFixed(3)),
        pitch: Number((playerPitch || 0).toFixed(3)),
        mode: currentMode,
        activeEaselId: currentMode === 'edit' ? activeEaselId : null,
        updatedAt: serverNow()
      });
    } catch {}
  }
// ... existing code ...
    state.unsubs.forEach((u) => {
      try {
        u();
      } catch {}
    });
    state.unsubs = [];
    if (state.heartbeatTimer) {
      clearInterval(state.heartbeatTimer);
      state.heartbeatTimer = null;
    }
    remotePlayersMap.forEach((_, pid) => removeRemotePlayer(pid));
// ... existing code ...
      const myRef = ref(state.db, roomPath(`players/${state.myId}`));
      onDisconnect(myRef).remove().catch(() => {});

      // Synchronise l'horloge serveur Firebase (supprime tout décalage d'heure entre PC/téléphones)
      state.unsubs.push(
        onValue(ref(state.db, '.info/serverTimeOffset'), (snap) => {
          state.serverTimeOffset = snap.val() || 0;
        })
      );

      // Battement de cœur toutes les 10s (même si un onglet est inactif)
      state.heartbeatTimer = setInterval(() => {
        if (state.online && state.db) pushPresence(true);
      }, 10000);

      pushPresence(true);
// ... existing code ...
      // Joueurs présents dans DeepTalk (horloge serveur + grâce généreuse de 10 min)
      state.unsubs.push(
        onValue(ref(state.db, roomPath('players')), (snap) => {
          const all = snap.val() || {};
          const nowTs = serverNow();
          const aliveIds = new Set();
          Object.entries(all).forEach(([pid, pdata]) => {
            if (pid === state.myId) return;
            if (pdata.updatedAt && nowTs - pdata.updatedAt > 600000) return;
            aliveIds.add(pid);
            upsertRemotePlayer(pid, pdata);
          });
          Array.from(remotePlayersMap.keys()).forEach((pid) => {
            if (!aliveIds.has(pid)) removeRemotePlayer(pid);
          });
          renderFriendsUI();
        })
      );
// ... existing code ...
