class Projectile {
    constructor({ x, y, facing, owner, attackData }) {
      this.x = x;
      this.y = y;
      this.width = attackData.width;
      this.height = attackData.height;
      this.vx = facing * attackData.speed;
      this.facing = facing;
      this.owner = owner;
      this.attackData = attackData;
      this.active = true;
    }
  
    update() {
      this.x += this.vx;
      if (this.x < -50 || this.x > canvas.width + 50) {
        this.active = false;
      }
    }
  
    draw() {
      if (!this.active) return;
      ctx.save();
      // Outer glow core
      ctx.fillStyle = this.attackData.color;
      ctx.beginPath();
      ctx.ellipse(
        this.x + this.width / 2,
        this.y + this.height / 2,
        this.width / 2,
        this.height / 2,
        0,
        0,
        Math.PI * 2
      );
      ctx.fill();
  
      // Inner bright plasma core
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.ellipse(
        this.x + this.width / 2,
        this.y + this.height / 2,
        this.width / 4,
        this.height / 4,
        0,
        0,
        Math.PI * 2
      );
      ctx.fill();
      ctx.restore();
    }
  }
  
  // Solid Collision Pushbox: prevents fighters from walking through each other
  function resolvePushboxes(f1, f2) {
    const overlapX = Math.min(f1.x + f1.width, f2.x + f2.width) - Math.max(f1.x, f2.x);
    const overlapY = Math.min(f1.y + f1.height, f2.y + f2.height) - Math.max(f1.y, f2.y);
  
    if (overlapX > 0 && overlapY > 0) {
      const push = overlapX / 2;
      if (f1.x < f2.x) {
        f1.x -= push;
        f2.x += push;
      } else {
        f1.x += push;
        f2.x -= push;
      }
  
      // Clamp both fighters inside arena walls
      f1.x = Math.max(20, Math.min(canvas.width - f1.width - 20, f1.x));
      f2.x = Math.max(20, Math.min(canvas.width - f2.width - 20, f2.x));
    }
  }
  