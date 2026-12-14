class Fighter {
    constructor({ startX, y, color, healthId, comboId, meterRowId, stocksTextId, name }) {
      this.startX = startX;
      this.startY = y;
      this.color = color;
      this.healthEl = document.getElementById(healthId);
      this.comboEl = document.getElementById(comboId);
      this.meterSegments = document.querySelectorAll(`#${meterRowId} .stock-seg`);
      this.stocksTextEl = document.getElementById(stocksTextId);
      this.name = name;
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
      this.bufferedInput = null;
      this.comboCount = 0;
      this.shouldCounterAttack = false;
  
      this.healthEl.style.width = "100%";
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
        }
      }
  
      this.state = "ATTACK";
      this.currentAttack = atk;
      this.attackFrame = 0;
      this.hasConnectedThisAttack = false;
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
      if (this.state !== "ATTACK" || !this.currentAttack) return null;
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
  
      if (isBlocking) {
        this.state = "BLOCKSTUN";
        this.stunFrames = attackData.blockstun;
        this.health = Math.max(0, this.health - attackData.chipDamage);
        this.x += attacker.facing * (attackData.knockback * 0.5);
        attacker.addMeter(attackData.meterGainBlock);
        this.addMeter(Math.floor(attackData.meterGainBlock * 0.5));
        attacker.resetCombo();
        this.shouldCounterAttack = true;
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
      }
  
      this.healthEl.style.width = `${this.health}%`;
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
        const totalFrames =
          this.currentAttack.startup + this.currentAttack.active + this.currentAttack.recovery;
        if (this.attackFrame > totalFrames) {
          this.state = "IDLE";
          this.currentAttack = null;
        }
      }
    }
  
    draw() {
      if (this.meter === MAX_METER) {
        ctx.strokeStyle = "#facc15";
        ctx.lineWidth = 3;
        ctx.strokeRect(this.x - 4, this.y - 4, this.width + 8, this.height + 8);
      }
  
      if (this.state === "HITSTUN") ctx.fillStyle = "#ffffff";
      else if (this.state === "BLOCKSTUN" || this.state === "BLOCK") ctx.fillStyle = "#60a5fa";
      else ctx.fillStyle = this.color;
  
      ctx.fillRect(this.x, this.y, this.width, this.height);
  
      if (this.state === "BLOCK" || this.state === "BLOCKSTUN") {
        ctx.fillStyle = "rgba(96, 165, 250, 0.75)";
        const shieldX = this.facing === 1 ? this.x + this.width + 4 : this.x - 10;
        ctx.fillRect(shieldX, this.y + 8, 6, this.height - 16);
      }
  
      const hitbox = this.getHitbox();
      if (hitbox && this.currentAttack) {
        ctx.fillStyle = this.currentAttack.color;
        ctx.fillRect(hitbox.x, hitbox.y, hitbox.width, hitbox.height);
      }
  
      ctx.fillStyle = "#cbd5e1";
      ctx.font = "bold 12px monospace";
      ctx.textAlign = "center";
      const label =
        this.state === "ATTACK" && this.currentAttack ? this.currentAttack.name : this.state;
      ctx.fillText(label, this.x + this.width / 2, this.y - 10);
    }
  }
  