const player1 = new Fighter({
  startX: 180,
  y: 300,
  color: "#10b981",
  secondaryColor: "#dc2626",
  healthId: "p1-health",
  trailId: "p1-trail",
  comboId: "p1-combo",
  meterRowId: "p1-meter-row",
  stocksTextId: "p1-stocks-text",
  name: "P1"
});

const player2 = new Fighter({
  startX: 670,
  y: 300,
  color: "#f43f5e",
  secondaryColor: "#facc15",
  healthId: "p2-health",
  trailId: "p2-trail",
  comboId: "p2-combo",
  meterRowId: "p2-meter-row",
  stocksTextId: "p2-stocks-text",
  name: "P2"
});

function getDummyInput(dummy) {
  const mode = DUMMY_MODES[dummyModeIndex];

  if (mode === "DUMMY: IDLE") {
    return { left: false, right: false, up: false, down: false };
  }

  if (mode === "DUMMY: BLOCK") {
    return {
      left: dummy.facing === 1,
      right: dummy.facing === -1,
      up: false,
      down: true
    };
  }

  if (mode === "DUMMY: COUNTER") {
    if (dummy.canAct() && dummy.shouldCounterAttack) {
      dummy.shouldCounterAttack = false;
      dummy.bufferAttack("LIGHT");
    }
    return {
      left: dummy.facing === 1,
      right: dummy.facing === -1,
      up: false,
      down: false
    };
  }

  return null;
} const keys = {};
window.addEventListener("keydown", (e) => {
  if (e.repeat) return;
  keys[e.code] = true;

  if (e.code === "KeyJ") player1.bufferAttack("LIGHT");
  if (e.code === "KeyK") player1.bufferAttack("HEAVY");
  if (e.code === "KeyL") player1.bufferAttack("SPECIAL");
  if (e.code === "KeyO") player1.bufferAttack("PROJECTILE");
  if (e.code === "KeyU") player1.bufferAttack("EX_SPECIAL");
  if (e.code === "KeyI") player1.bufferAttack("SUPER");

  if (DUMMY_MODES[dummyModeIndex] === "2P MANUAL") {
    if (e.code === "Digit1" || e.code === "Numpad1") player2.bufferAttack("LIGHT");
    if (e.code === "Digit2" || e.code === "Numpad2") player2.bufferAttack("HEAVY");
    if (e.code === "Digit3" || e.code === "Numpad3") player2.bufferAttack("SPECIAL");
    if (e.code === "Digit6" || e.code === "Numpad6") player2.bufferAttack("PROJECTILE");
    if (e.code === "Digit4" || e.code === "Numpad4") player2.bufferAttack("EX_SPECIAL");
    if (e.code === "Digit5" || e.code === "Numpad5") player2.bufferAttack("SUPER");
  }

  if (e.code === "KeyT") {
    dummyModeIndex = (dummyModeIndex + 1) % DUMMY_MODES.length;
    document.getElementById("p2-mode-label").textContent = `P2: ${DUMMY_MODES[dummyModeIndex]}`;
    player2.shouldCounterAttack = false;
  }

  if (e.code === "KeyM") {
    player1.addMeter(MAX_METER);
    player2.addMeter(MAX_METER);
  }

  if (e.code === "KeyR") {
    player1.reset();
    player2.reset();
    projectiles = [];
    sparks = [];
    document.getElementById("status-text").textContent = "FIGHT";
  }
});
window.addEventListener("keyup", (e) => (keys[e.code] = false));

function boxesOverlap(a, b) {
  return (
    a.x < b.x + b.width &&
    a.x + a.width > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y
  );
} function gameLoop() {
  if (hitstopFrames > 0) {
    hitstopFrames--;
    requestAnimationFrame(gameLoop);
    return;
  }

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  ctx.save();
  if (shakeFrames > 0) {
    const dx = (Math.random() - 0.5) * shakeIntensity * 2;
    const dy = (Math.random() - 0.5) * shakeIntensity * 2;
    ctx.translate(dx, dy);
    shakeFrames--;
  }

  if (screenFlashFrames > 0) {
    ctx.fillStyle = "rgba(250, 204, 21, 0.18)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    screenFlashFrames--;
  }

  const p1Input = { left: keys["KeyA"], right: keys["KeyD"], up: keys["KeyW"], down: keys["KeyS"] };
  const p2Input = getDummyInput(player2) || {
    left: keys["ArrowLeft"],
    right: keys["ArrowRight"],
    up: keys["ArrowUp"],
    down: keys["ArrowDown"]
  };

  player1.update(player2, p1Input);
  player2.update(player1, p2Input);
  resolvePushboxes(player1, player2);

  if (DUMMY_MODES[dummyModeIndex] !== "2P MANUAL") {
    if (player2.health <= 15 && player2.canAct()) {
      player2.health = 100;
      player2.healthEl.style.width = "100%";
      if (player2.trailEl) player2.trailEl.style.width = "100%";
    }
    if (player1.health <= 15 && player1.canAct()) {
      player1.health = 100;
      player1.healthEl.style.width = "100%";
      if (player1.trailEl) player1.trailEl.style.width = "100%";
    }
  }

  projectiles.forEach((proj) => {
    proj.update();
    const target = proj.owner === player1 ? player2 : player1;
    if (proj.active && boxesOverlap(proj, target)) {
      proj.active = false;
      proj.owner.hasConnectedThisAttack = true;
      target.receiveHit(proj.attackData, proj.owner);
    }
  });
  projectiles = projectiles.filter((p) => p.active);

  const p1Hit = player1.getHitbox();
  if (p1Hit && !player1.hasConnectedThisAttack && boxesOverlap(p1Hit, player2)) {
    player1.hasConnectedThisAttack = true;
    player2.receiveHit(player1.currentAttack, player1);
  }

  const p2Hit = player2.getHitbox();
  if (p2Hit && !player2.hasConnectedThisAttack && boxesOverlap(p2Hit, player1)) {
    player2.hasConnectedThisAttack = true;
    player1.receiveHit(player2.currentAttack, player2);
  }

  const statusEl = document.getElementById("status-text");
  if (DUMMY_MODES[dummyModeIndex] === "2P MANUAL") {
    if (player1.health === 0) statusEl.textContent = "PLAYER 2 WINS";
    else if (player2.health === 0) statusEl.textContent = "PLAYER 1 WINS";
  } else {
    statusEl.textContent = "TRAINING";
  }

  player1.draw();
  player2.draw();
  projectiles.forEach((proj) => proj.draw());
  updateAndDrawSparks();

  ctx.restore();
  requestAnimationFrame(gameLoop);
}

gameLoop();


