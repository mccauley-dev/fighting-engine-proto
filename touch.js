// 1. Directional D-Pad (supports holding & sliding across buttons with touchstart/touchend)
document.querySelectorAll(".t-btn.dir").forEach((btn) => {
    const keyCode = btn.getAttribute("data-key");
  
    const pressDir = (e) => {
      e.preventDefault();
      keys[keyCode] = true;
      btn.classList.add("pressed");
    };
  
    const releaseDir = (e) => {
      e.preventDefault();
      keys[keyCode] = false;
      btn.classList.remove("pressed");
    };
  
    btn.addEventListener("touchstart", pressDir, { passive: false });
    btn.addEventListener("touchend", releaseDir, { passive: false });
    btn.addEventListener("touchcancel", releaseDir, { passive: false });
    btn.addEventListener("mousedown", pressDir);
    btn.addEventListener("mouseup", releaseDir);
    btn.addEventListener("mouseleave", releaseDir);
  });
  
  // 2. Attack Buttons (triggers Player 1's 10-frame Input Buffer directly)
  document.querySelectorAll(".t-btn.atk").forEach((btn) => {
    const attackType = btn.getAttribute("data-attack");
  
    const triggerAttack = (e) => {
      e.preventDefault();
      player1.bufferAttack(attackType);
      btn.classList.add("pressed");
      setTimeout(() => btn.classList.remove("pressed"), 110);
    };
  
    btn.addEventListener("touchstart", triggerAttack, { passive: false });
    btn.addEventListener("mousedown", triggerAttack);
  });
  
  // 3. Training & Reset Utility Buttons
  document.getElementById("btn-dummy").addEventListener("click", () => {
    dummyModeIndex = (dummyModeIndex + 1) % DUMMY_MODES.length;
    document.getElementById("p2-mode-label").textContent = `P2: ${DUMMY_MODES[dummyModeIndex]}`;
    player2.shouldCounterAttack = false;
  });
  
  document.getElementById("btn-meter").addEventListener("click", () => {
    player1.addMeter(MAX_METER);
    player2.addMeter(MAX_METER);
  });
  
  document.getElementById("btn-reset").addEventListener("click", () => {
    player1.reset();
    player2.reset();
    document.getElementById("status-text").textContent = "FIGHT";
  });
  