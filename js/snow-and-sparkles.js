(() => {
  'use strict';

  const INTENSITY_PRESETS = {
    gentle: { countScale: 0.45, speedScale: 0.65, wind: 0.25 },
    magical: { countScale: 1.0, speedScale: 1.0, wind: 0.55 },
    blizzard: { countScale: 1.75, speedScale: 1.55, wind: 1.45 },
  };

  /**
   * Smooth Canvas 2D engine rendering multi-depth winter snowfall
   * and interactive magical Christmas sparkle bursts.
   */
  class WinterFXCanvas {
    constructor(canvas, reducedMotion = false) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d', { alpha: true });
      this.reducedMotion = reducedMotion;

      this.width = window.innerWidth;
      this.height = window.innerHeight;
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);

      this.snowEnabled = true;
      this.snowAlpha = 1;
      this.intensity = 'magical';
      this.currentSpeedScale = 1.0;
      this.currentWind = 0.55;

      this.flakes = [];
      this.sparkles = [];
      this.maxSparkles = 260;

      // Adaptive performance tracking
      this.perfFactor = this.width < 600 ? 0.68 : 1.0;
      this.slowFrames = 0;
      this.lastTime = performance.now();
      this.elapsed = 0;
      this.rafId = null;

      this.resize();
      this.rebuildSnowflakes();
      this.bindResize();
    }

    bindResize() {
      let resizeTimer = null;
      window.addEventListener('resize', () => {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(() => {
          this.resize();
          this.rebuildSnowflakes();
        }, 120);
      });
    }

    resize() {
      this.width = window.innerWidth;
      this.height = window.innerHeight;
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.floor(this.width * this.dpr);
      this.canvas.height = Math.floor(this.height * this.dpr);
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      this.perfFactor = this.width < 600 ? 0.68 : 1.0;
    }

    getTargetFlakeCount() {
      const base = Math.min(180, Math.max(70, Math.floor((this.width * this.height) / 10500)));
      const preset = INTENSITY_PRESETS[this.intensity] || INTENSITY_PRESETS.magical;
      const motionFactor = this.reducedMotion ? 0.45 : 1.0;
      return Math.round(base * preset.countScale * this.perfFactor * motionFactor);
    }

    createFlake(randomY = false) {
      // Depth layers: 0 (far/small), 1 (mid), 2 (foreground bokeh)
      const r = Math.random();
      const depth = r < 0.52 ? 0 : r < 0.86 ? 1 : 2;
      const sizeRanges = [
        [1.1, 2.3],
        [2.2, 3.8],
        [3.8, 6.2],
      ];
      const speedRanges = [
        [18, 32],
        [34, 58],
        [52, 82],
      ];
      const [minS, maxS] = sizeRanges[depth];
      const [minV, maxV] = speedRanges[depth];

      return {
        x: Math.random() * (this.width + 80) - 40,
        y: randomY ? Math.random() * this.height : -16 - Math.random() * 40,
        depth,
        radius: minS + Math.random() * (maxS - minS),
        vy: minV + Math.random() * (maxV - minV),
        swayAmp: (0.28 + Math.random() * 0.75) * (depth + 0.6),
        swayFreq: 0.6 + Math.random() * 1.1,
        phase: Math.random() * Math.PI * 2,
        opacity: depth === 0 ? 0.42 + Math.random() * 0.25 : depth === 1 ? 0.62 + Math.random() * 0.25 : 0.48 + Math.random() * 0.3,
        isSparkling: Math.random() < 0.14,
        glintPhase: Math.random() * Math.PI * 2,
      };
    }

    rebuildSnowflakes() {
      const target = this.getTargetFlakeCount();
      while (this.flakes.length < target) {
        this.flakes.push(this.createFlake(true));
      }
      if (this.flakes.length > target) {
        this.flakes.length = target;
      }
    }

    setSnowEnabled(enabled) {
      this.snowEnabled = enabled;
    }

    setIntensity(level) {
      if (!INTENSITY_PRESETS[level]) return;
      this.intensity = level;
      this.rebuildSnowflakes();
    }

    /**
     * Spawns magical Christmas sparkle bursts at screen coordinates (x, y).
     */
    spawnSparkles(x, y, count = 28, palette = ['#fff7d6', '#ffd166', '#ff8fa3', '#bde0fe', '#ffffff']) {
      const actualCount = this.reducedMotion ? Math.min(12, count) : count;
      for (let i = 0; i < actualCount; i++) {
        if (this.sparkles.length >= this.maxSparkles) {
          this.sparkles.shift();
        }
        const angle = Math.random() * Math.PI * 2;
        const speed = 28 + Math.random() * 135;
        this.sparkles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 42,
          size: 2.2 + Math.random() * 4.5,
          life: 0,
          maxLife: 0.75 + Math.random() * 0.85,
          color: palette[i % palette.length],
          starShape: Math.random() < 0.65,
          rotation: Math.random() * Math.PI,
          rotSpeed: (Math.random() - 0.5) * 4,
        });
      }
    }

    /**
     * Spirals golden sparkles upward along the Christmas tree bounding box.
     */
    spawnTreeCascade(rect) {
      if (!rect) return;
      const steps = this.reducedMotion ? 8 : 20;
      for (let i = 0; i < steps; i++) {
        const progress = i / steps;
        const y = rect.bottom - progress * rect.height * 0.92;
        const spread = (1 - progress * 0.82) * rect.width * 0.36;
        const x = rect.left + rect.width * 0.5 + Math.sin(progress * Math.PI * 4) * spread;
        setTimeout(() => {
          this.spawnSparkles(x, y, 7, ['#fff9db', '#ffd166', '#ffbe4d', '#ffffff']);
        }, i * 28);
      }
    }

    drawStar4(ctx, x, y, r, rotation) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rotation);
      ctx.beginPath();
      const inner = r * 0.28;
      for (let i = 0; i < 4; i++) {
        const a1 = (i * Math.PI) / 2;
        const a2 = a1 + Math.PI / 4;
        if (i === 0) ctx.moveTo(Math.cos(a1) * r, Math.sin(a1) * r);
        else ctx.lineTo(Math.cos(a1) * r, Math.sin(a1) * r);
        ctx.lineTo(Math.cos(a2) * inner, Math.sin(a2) * inner);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    start() {
      if (this.rafId !== null) return;
      this.lastTime = performance.now();
      const loop = (now) => {
        const rawDt = (now - this.lastTime) / 1000;
        this.lastTime = now;
        const dt = Math.min(rawDt, 0.05);

        // Adaptive performance throttle for low-powered mobile devices
        if (rawDt > 0.045) {
          this.slowFrames++;
          if (this.slowFrames > 45 && this.perfFactor > 0.45) {
            this.perfFactor = Math.max(0.45, this.perfFactor - 0.15);
            this.slowFrames = 0;
            this.rebuildSnowflakes();
          }
        } else {
          this.slowFrames = Math.max(0, this.slowFrames - 1);
        }

        this.update(dt);
        this.render();
        this.rafId = requestAnimationFrame(loop);
      };
      this.rafId = requestAnimationFrame(loop);
    }

    update(dt) {
      this.elapsed += dt;
      const preset = INTENSITY_PRESETS[this.intensity] || INTENSITY_PRESETS.magical;

      // Smoothly transition speed & wind
      const motionMult = this.reducedMotion ? 0.35 : 1.0;
      this.currentSpeedScale += (preset.speedScale * motionMult - this.currentSpeedScale) * Math.min(1, dt * 3);
      this.currentWind += (preset.wind * motionMult - this.currentWind) * Math.min(1, dt * 2.5);

      const targetAlpha = this.snowEnabled ? 1 : 0;
      this.snowAlpha += (targetAlpha - this.snowAlpha) * Math.min(1, dt * 4);

      if (this.snowAlpha > 0.01) {
        const windGust = Math.sin(this.elapsed * 0.42) * 14 * this.currentWind;
        for (let i = 0; i < this.flakes.length; i++) {
          const f = this.flakes[i];
          f.y += f.vy * this.currentSpeedScale * dt;
          f.x +=
            (Math.sin(this.elapsed * f.swayFreq + f.phase) * 18 * f.swayAmp + windGust * (0.4 + f.depth * 0.35)) *
            dt;

          if (f.y > this.height + 14) {
            f.y = -12;
            f.x = Math.random() * (this.width + 60) - 30;
          }
          if (f.x > this.width + 36) f.x = -24;
          if (f.x < -36) f.x = this.width + 24;
        }
      }

      // Update sparkle burst particles
      for (let i = this.sparkles.length - 1; i >= 0; i--) {
        const s = this.sparkles[i];
        s.life += dt;
        if (s.life >= s.maxLife) {
          this.sparkles.splice(i, 1);
          continue;
        }
        s.vy += 46 * dt;
        s.vx *= 1 - 1.4 * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.rotation += s.rotSpeed * dt;
      }
    }

    render() {
      const ctx = this.ctx;
      ctx.clearRect(0, 0, this.width, this.height);

      // Render Falling Snowflakes
      if (this.snowAlpha > 0.01) {
        for (let i = 0; i < this.flakes.length; i++) {
          const f = this.flakes[i];
          let alpha = f.opacity * this.snowAlpha;
          if (f.isSparkling) {
            alpha *= 0.65 + 0.5 * Math.sin(this.elapsed * 4.5 + f.glintPhase);
          }

          if (f.depth === 2) {
            // Soft luminous foreground bokeh flake
            const grad = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.radius * 1.45);
            grad.addColorStop(0, `rgba(255, 255, 255, ${alpha})`);
            grad.addColorStop(0.55, `rgba(225, 240, 255, ${alpha * 0.48})`);
            grad.addColorStop(1, 'rgba(225, 240, 255, 0)');
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(f.x, f.y, f.radius * 1.45, 0, Math.PI * 2);
            ctx.fill();
          } else {
            ctx.fillStyle = f.isSparkling
              ? `rgba(255, 250, 224, ${Math.min(1, alpha)})`
              : `rgba(240, 247, 255, ${alpha})`;
            ctx.beginPath();
            ctx.arc(f.x, f.y, f.radius, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      // Render Magical Sparkles
      if (this.sparkles.length > 0) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (let i = 0; i < this.sparkles.length; i++) {
          const s = this.sparkles[i];
          const t = s.life / s.maxLife;
          const alpha = Math.sin(t * Math.PI);
          ctx.globalAlpha = Math.max(0, alpha);
          ctx.fillStyle = s.color;

          if (s.starShape) {
            this.drawStar4(ctx, s.x, s.y, s.size * (1.2 - t * 0.3), s.rotation);
          } else {
            ctx.beginPath();
            ctx.arc(s.x, s.y, s.size * 0.55, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.restore();
      }
    }
  }

  window.WinterFXCanvas = WinterFXCanvas;
})();
