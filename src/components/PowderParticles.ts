interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  color: string;
  phase: number;
  phaseSpeed: number;
}

const PARTICLE_COLORS = [
  '119, 127, 133', // restrained slate grey
  '176, 184, 190', // pale mineral grey
  '22, 140, 203',  // subtle technical ice-blue
] as const;

/**
 * Renders a restrained pharmaceutical fine-powder cleanroom atmosphere
 * concentrated along the outer margins while keeping the central machine clear.
 */
export class PowderParticles {
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly reducedMotionQuery: MediaQueryList;

  private particles: Particle[] = [];
  private width = 0;
  private height = 0;
  private dpr = 1;
  private rafId: number | null = null;
  private lastTimestamp = 0;
  private destroyed = false;

  constructor(canvas: HTMLCanvasElement) {
    const context = canvas.getContext('2d', { alpha: true });
    if (!context) {
      throw new Error('Unable to acquire 2D context for powder atmosphere canvas.');
    }
    this.canvas = canvas;
    this.ctx = context;
    this.reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

    this.resize();
    this.seedParticles();

    window.addEventListener('resize', this.handleResize, { passive: true });
    document.addEventListener('visibilitychange', this.handleVisibilityChange);
    this.reducedMotionQuery.addEventListener('change', this.handleMotionPreferenceChange);

    if (!this.reducedMotionQuery.matches) {
      this.start();
    } else {
      this.renderStatic();
    }
  }

  private getTargetCount(): number {
    if (this.reducedMotionQuery.matches) {
      return 0;
    }
    if (this.width < 640) {
      return 16;
    }
    if (this.width < 1100) {
      return 26;
    }
    return 40;
  }

  private resize(): void {
    const rect = this.canvas.getBoundingClientRect();
    this.width = Math.max(1, Math.round(rect.width || window.innerWidth));
    this.height = Math.max(1, Math.round(rect.height || window.innerHeight));
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  private createParticle(initialSpread = true): Particle {
    const colorIndex = Math.random() < 0.18 ? 2 : Math.random() < 0.55 ? 0 : 1;
    // Bias horizontal placement towards left/right margins and top/bottom bands
    let x = Math.random() * this.width;
    let y = initialSpread ? Math.random() * this.height : this.height + 8;

    if (Math.random() < 0.72) {
      // Margin bias: outer 28% on left or right
      const onLeft = Math.random() < 0.5;
      x = onLeft
        ? Math.random() * (this.width * 0.28)
        : this.width * 0.72 + Math.random() * (this.width * 0.28);
    }

    return {
      x,
      y,
      vx: (Math.random() - 0.5) * 0.14,
      vy: -(0.08 + Math.random() * 0.16), // gentle cleanroom laminar upward drift
      radius: 0.65 + Math.random() * 0.55, // 1.3px - 2.4px diameter
      alpha: 0.12 + Math.random() * 0.16,
      color: PARTICLE_COLORS[colorIndex],
      phase: Math.random() * Math.PI * 2,
      phaseSpeed: 0.008 + Math.random() * 0.012,
    };
  }

  private seedParticles(): void {
    const count = this.getTargetCount();
    this.particles = [];
    for (let i = 0; i < count; i += 1) {
      this.particles.push(this.createParticle(true));
    }
  }

  /**
   * Computes an exclusion attenuation factor so the central machine remains visually clear.
   */
  private getCenterClearanceAlpha(x: number, y: number): number {
    const nx = (x - this.width * 0.5) / (this.width * 0.26);
    const ny = (y - this.height * 0.5) / (this.height * 0.34);
    const distSq = nx * nx + ny * ny;
    if (distSq < 0.75) return 0.08;
    if (distSq < 1.35) return 0.08 + ((distSq - 0.75) / 0.6) * 0.92;
    return 1;
  }

  private handleResize = (): void => {
    this.resize();
    this.seedParticles();
    if (this.reducedMotionQuery.matches) {
      this.renderStatic();
    }
  };

  private handleVisibilityChange = (): void => {
    if (document.hidden) {
      this.stop();
    } else if (!this.reducedMotionQuery.matches && !this.destroyed) {
      this.start();
    }
  };

  private handleMotionPreferenceChange = (): void => {
    if (this.reducedMotionQuery.matches) {
      this.stop();
      this.seedParticles();
      this.renderStatic();
    } else {
      this.seedParticles();
      this.start();
    }
  };

  private start(): void {
    if (this.rafId !== null || this.destroyed) {
      return;
    }
    this.lastTimestamp = performance.now();
    this.rafId = window.requestAnimationFrame(this.tick);
  }

  private stop(): void {
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  private renderStatic(): void {
    this.ctx.clearRect(0, 0, this.width, this.height);
  }

  private tick = (timestamp: number): void => {
    if (this.destroyed || document.hidden || this.reducedMotionQuery.matches) {
      this.rafId = null;
      return;
    }

    const dt = Math.min((timestamp - this.lastTimestamp) / 16.667, 2.5);
    this.lastTimestamp = timestamp;

    this.ctx.clearRect(0, 0, this.width, this.height);

    for (let i = 0; i < this.particles.length; i += 1) {
      const p = this.particles[i];
      p.phase += p.phaseSpeed * dt;
      p.x += (p.vx + Math.sin(p.phase) * 0.08) * dt;
      p.y += p.vy * dt;

      if (p.y < -10 || p.x < -12 || p.x > this.width + 12) {
        this.particles[i] = this.createParticle(false);
        continue;
      }

      const clearance = this.getCenterClearanceAlpha(p.x, p.y);
      const effectiveAlpha = p.alpha * clearance;
      if (effectiveAlpha <= 0.02) {
        continue;
      }

      this.ctx.beginPath();
      this.ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      this.ctx.fillStyle = `rgba(${p.color}, ${effectiveAlpha.toFixed(3)})`;
      this.ctx.fill();
    }

    this.rafId = window.requestAnimationFrame(this.tick);
  };

  public destroy(): void {
    this.destroyed = true;
    this.stop();
    window.removeEventListener('resize', this.handleResize);
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    this.reducedMotionQuery.removeEventListener('change', this.handleMotionPreferenceChange);
  }
}
