let sparks = [];
let shakeFrames = 0;
let shakeIntensity = 0;

function triggerScreenShake(frames, intensity) {
  shakeFrames = Math.max(shakeFrames, frames);
  shakeIntensity = Math.max(shakeIntensity, intensity);
}

function spawnSparks(x, y, color, count = 12) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 2.5 + Math.random() * 6.5;
    sparks.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 1.5,
      size: 3 + Math.random() * 4,
      color,
      life: 14 + Math.floor(Math.random() * 8),
      maxLife: 22
    });
  }
}

function updateAndDrawSparks() {
  sparks.forEach((s) => {
    s.x += s.vx;
    s.y += s.vy;
    s.vy += 0.25; // Slight gravity on sparks
    s.life--;

    ctx.save();
    ctx.globalAlpha = Math.max(0, s.life / s.maxLife);
    ctx.fillStyle = s.color;
    ctx.fillRect(s.x, s.y, s.size, s.size);
    ctx.restore();
  });

  sparks = sparks.filter((s) => s.life > 0);
}
