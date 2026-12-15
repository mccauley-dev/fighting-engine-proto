class Fighter {
  constructor({ startX, y, color, secondaryColor, healthId, trailId, comboId, meterRowId, stocksTextId, name }) {
    this.startX = startX;
    this.startY = y;
    this.color = color;
    this.secondaryColor = secondaryColor || "#f8fafc";
    this.healthEl = document.getElementById(healthId);
    this.trailEl = document.getElementById(trailId);
    this.comboEl = document.getElementById(comboId);
    this.meterSegments = document.querySelectorAll(`#${meterRowId} .stock-seg`);
    this.stocksTextEl = document.getElementById(stocksTextId);
    this.name = name;
    this.animTick = 0;
    this.reset();
  }

  reset() {
    this.x = this.startX;
    this.y = this.startY;
    this.width = 50;
    this.height = STAND_HEIGHT;
    this.vx = 0;
    this.vy = 0;
    this.facing = 1;
    this.health = 100;
    this.meter = 0;
    this.state = "IDLE";
    this.isCrouching = false;
    this.isHoldingBack = false;
    this.stunFrames = 0;
    this.currentAttack = null;
    this.attackFrame = 0;
    this.hasConnectedThisAttack = false;
    this.projectileSpawned = false;
    this.bufferedInput = null;
    this.comboCount = 0;
    this.shouldCounterAttack = false;

    this.healthEl.style.width = "100%";
    if (this.trailEl) this.trailEl.style.width = "100%";
    this.resetCombo();
    this.updateMeterHUD();
  }

  addMeter(amount) {
    this.meter = Math.max(0, Math.min(MAX_METER, this.meter + amount));
    this.updateMeterHUD();
  }

  updateMeterHUD() {
    const fullStocks = Math.floor(this.meter / 100);
    this.stocksTextEl.textContent = `${fullStocks} / 3 STOCKS`;

    this.meterSegments.forEach((seg, index) => {
      const fillEl = seg.querySelector(".stock-fill");
      const segValue = Math.max(0, Math.min(100, this.meter - index * 100));
      fillEl.style.width = `${segValue}%`;
      if (segValue === 100) seg.classList.add("full");
      else seg.classList.remove("full");
    });
  }

  isGrounded() {
    return this.y + this.height >= GROUND_Y;
  }

  canAct() {
    return this.state !== "ATTACK" && this.state !== "HITSTUN" && this.state !== "BLOCKSTUN";
  }

  bufferAttack(type) {
    this.bufferedInput = { type, framesLeft: INPUT_BUFFER_WINDOW };
  }

  canCancelInto(nextType) {
    if (this.state !== "ATTACK" || !this.currentAttack) return false;
    if (!this.hasConnectedThisAttack) return false;
    return this.currentAttack.cancelsInto.includes(nextType);
  }

  executeAttack(type) {
    const atk = ATTACKS[type];
    if (!atk || this.meter < atk.meterCost) {
      this.bufferedInput = null;
      return;
    }

    if (atk.meterCost > 0) {
      this.addMeter(-atk.meterCost);
      if (type === "SUPER") {
        screenFlashFrames = 14;
        hitstopFrames = 12;
        sfx.playSuperFlash();
      }
    }

    this.state = "ATTACK";
    this.currentAttack = atk;
    this.attackFrame = 0;
    this.hasConnectedThisAttack = false;
    this.projectileSpawned = false;
    this.bufferedInput = null;

    if (this.isCrouching) {
      this.y -= STAND_HEIGHT - CROUCH_HEIGHT;
      this.height = STAND_HEIGHT;
      this.isCrouching = false;
    }

    this.vx = this.facing * atk.dashVelocity;
  }

  processInputBuffer() {
    if (!this.bufferedInput) return;
    const nextType = this.bufferedInput.type;

    if (this.canAct() && this.isGrounded()) {
      this.executeAttack(nextType);
      return;
    }

    if (this.canCancelInto(nextType)) {
      this.executeAttack(nextType);
      return;
    }

    this.bufferedInput.framesLeft--;
    if (this.bufferedInput.framesLeft <= 0) {
      this.bufferedInput = null;
    }
  }

  getHitbox() {
    if (this.state !== "ATTACK" || !this.currentAttack || this.currentAttack.isProjectile) {
      return null;
    }
    const atk = this.currentAttack;
    const activeStart = atk.startup + 1;
    const activeEnd = atk.startup + atk.active;

    if (this.attackFrame < activeStart || this.attackFrame > activeEnd) return null;

    return {
      x: this.facing === 1 ? this.x + this.width : this.x - atk.width,
      y: this.y + atk.offsetY,
      width: atk.width,
      height: atk.height
    };
  }

  receiveHit(attackData, attacker) {
    const isBlocking = this.isGrounded() && this.isHoldingBack && this.canAct();
    hitstopFrames = attackData.hitstop;

    const impactX = this.x + this.width / 2;
    const impactY = this.y + this.height * 0.38;

    if (isBlocking) {
      this.state = "BLOCKSTUN";
      this.stunFrames = attackData.blockstun;
      this.health = Math.max(0, this.health - attackData.chipDamage);
      this.x += attacker.facing * (attackData.knockback * 0.5);
      attacker.addMeter(attackData.meterGainBlock);
      this.addMeter(Math.floor(attackData.meterGainBlock * 0.5));
      attacker.resetCombo();
      this.shouldCounterAttack = true;

      sfx.playBlock();
      spawnSparks(impactX, impactY, "#60a5fa", 10);
      triggerScreenShake(4, 3);
    } else {
      if (this.state === "HITSTUN") {
        attacker.incrementCombo();
      } else {
        attacker.comboCount = 1;
      }

      this.state = "HITSTUN";
      this.stunFrames = attackData.hitstun;
      this.health = Math.max(0, this.health - attackData.damage);
      this.x += attacker.facing * attackData.knockback;
      attacker.addMeter(attackData.meterGainHit);
      this.addMeter(Math.floor(attackData.meterGainHit * 0.4));
      this.shouldCounterAttack = true;

      sfx.playHit(attackData.name);
      spawnSparks(impactX, impactY, attackData.color, attackData.damage >= 20 ? 22 : 12);
      triggerScreenShake(attackData.hitstop + 2, Math.min(12, attackData.damage * 0.35));
    }

    this.healthEl.style.width = `${this.health}%`;
    if (this.trailEl) this.trailEl.style.width = `${this.health}%`;
  }

  incrementCombo() {
    this.comboCount++;
    if (this.comboCount >= 2) {
      this.comboEl.textContent = `${this.comboCount} HIT COMBO!`;
      this.comboEl.classList.add("active");
    }
  }

  resetCombo() {
    this.comboCount = 0;
    this.comboEl.classList.remove("active");
  }

  update(opponent, input) {
    this.animTick = (this.animTick || 0) + 1;

    if (this.isGrounded() && this.canAct()) {
      this.facing = opponent.x >= this.x ? 1 : -1;
    }

    this.isHoldingBack =
      (this.facing === 1 && input.left && !input.right) ||
      (this.facing === -1 && input.right && !input.left);

    this.processInputBuffer();

    if (this.state === "HITSTUN" || this.state === "BLOCKSTUN") {
      this.vx = 0;
      this.stunFrames--;
      if (this.stunFrames <= 0) {
        this.state = "IDLE";
        opponent.resetCombo();
      }
    }

    if (this.canAct()) {
      if (this.isGrounded() && input.down) {
        if (!this.isCrouching) {
          this.y += STAND_HEIGHT - CROUCH_HEIGHT;
          this.height = CROUCH_HEIGHT;
          this.isCrouching = true;
        }
        this.vx = 0;
        this.state = this.isHoldingBack ? "BLOCK" : "CROUCH";
      } else {
        if (this.isCrouching) {
          this.y -= STAND_HEIGHT - CROUCH_HEIGHT;
          this.height = STAND_HEIGHT;
          this.isCrouching = false;
        }

        this.vx = 0;
        if (input.left) this.vx = -4.5;
        if (input.right) this.vx = 4.5;

        if (input.up && this.isGrounded()) {
          this.vy = -15;
          this.state = "JUMP";
        } else if (this.isGrounded()) {
          if (this.vx !== 0) {
            this.state = this.isHoldingBack ? "BLOCK" : "WALK";
          } else {
            this.state = "IDLE";
          }
        }
      }
    }

    this.x += this.vx;
    this.y += this.vy;

    if (this.state === "ATTACK") {
      this.vx *= 0.8;
    }

    if (this.y + this.height < GROUND_Y) {
      this.vy += GRAVITY;
    } else {
      this.vy = 0;
      this.y = GROUND_Y - this.height;
    }

    this.x = Math.max(20, Math.min(canvas.width - this.width - 20, this.x));

    if (this.state === "ATTACK" && this.currentAttack) {
      this.attackFrame++;

      if (
        this.currentAttack.isProjectile &&
        !this.projectileSpawned &&
        this.attackFrame === this.currentAttack.startup + 1
      ) {
        this.projectileSpawned = true;
        sfx.playProjectile();
        const spawnX =
          this.facing === 1 ? this.x + this.width + 6 : this.x - this.currentAttack.width - 6;
        projectiles.push(
          new Projectile({
            x: spawnX,
            y: this.y + this.currentAttack.offsetY,
            facing: this.facing,
            owner: this,
            attackData: this.currentAttack
          })
        );
      }

      const totalFrames =
        this.currentAttack.startup + this.currentAttack.active + this.currentAttack.recovery;
      if (this.attackFrame > totalFrames) {
        this.state = "IDLE";
        this.currentAttack = null;
      }
    }
  }

  draw() {
    ctx.save();

    if (this.meter === MAX_METER) {
      ctx.strokeStyle = "#facc15";
      ctx.lineWidth = 3;
      ctx.strokeRect(this.x - 5, this.y - 5, this.width + 10, this.height + 10);
    }

    let bodyColor = this.color;
    if (this.state === "HITSTUN") bodyColor = "#ffffff";
    else if (this.state === "BLOCKSTUN" || this.state === "BLOCK") bodyColor = "#60a5fa";

    const tick = this.animTick || 0;
    const idleBob = this.state === "IDLE" ? Math.sin(tick * 0.12) * 2 : 0;
    const walkStride = this.state === "WALK" ? Math.sin(tick * 0.3) * 8 : 0;

    const headSize = 22;
    const headX =
      this.x + (this.width - headSize) / 2 + (this.state === "HITSTUN" ? -this.facing * 5 : 0);
    const headY = this.y + idleBob;

    if (!this.isCrouching) {
      ctx.fillStyle = "#1e293b";
      const legY = this.y + this.height - 34;
      ctx.fillRect(this.x + 8 + walkStride, legY, 13, 34);
      ctx.fillRect(this.x + 29 - walkStride, legY, 13, 34);
    }

    const torsoY = headY + headSize + 2; const torsoH = this.height - headSize - (this.isCrouching ? 4 : 34);
    ctx.fillStyle = bodyColor;
    ctx.fillRect(this.x + 6, torsoY, this.width - 12, Math.max(18, torsoH));
    ctx.fillStyle = this.secondaryColor || "#facc15";
    ctx.fillRect(this.x + 6, torsoY + Math.max(10, torsoH * 0.55), this.width - 12, 6);
    ctx.fillStyle = this.state === "HITSTUN" ? "#ffffff" : "#f1f5f9";
    ctx.fillRect(headX, headY, headSize, headSize);
    ctx.fillStyle = bodyColor;
    ctx.fillRect(headX, headY + 4, headSize, 5);
    ctx.fillStyle = "#0f172a";
    const eyeX = this.facing === 1 ? headX + headSize - 7 : headX + 3;
    ctx.fillRect(eyeX, headY + 11, 4, 4);
    const hitbox = this.getHitbox();
    if (hitbox && this.currentAttack) {
    ctx.fillStyle = this.currentAttack.color;
    ctx.fillRect(hitbox.x, hitbox.y, hitbox.width, hitbox.height);
    } else {
    ctx.fillStyle = this.secondaryColor || "#facc15";
    const guardX = this.facing === 1 ? this.x + this.width - 8 : this.x - 4;
    ctx.fillRect(guardX, torsoY + 6 + idleBob, 12, 12);
    }
    if (this.state === "BLOCK" || this.state === "BLOCKSTUN") {
    ctx.fillStyle = "rgba(96, 165, 250, 0.75)";
    const shieldX = this.facing === 1 ? this.x + this.width + 4 : this.x - 10;
    ctx.fillRect(shieldX, this.y + 6, 6, this.height - 12);
    }
    ctx.fillStyle = "#cbd5e1";
    ctx.font = "bold 12px monospace";
    ctx.textAlign = "center";
    const label =
    this.state === "ATTACK" && this.currentAttack ? this.currentAttack.name : this.state;
    ctx.fillText(label, this.x + this.width / 2, this.y - 10);
    ctx.restore();
    }
    }
