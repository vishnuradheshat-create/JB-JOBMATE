import { useEffect, useRef, useState } from 'react';

interface TrailDot {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  alpha: number;
  decay: number;
}

interface ClickRipple {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
  alpha: number;
}

const CURSOR_PALETTE = [
  '#4F46E5', // Indigo
  '#0D9488', // Teal
  '#F59E0B', // Amber
  '#EA580C', // Saffron Orange
  '#0EA5E9', // Sky
  '#10B981', // Emerald
  '#E11D48', // Rose
];

const INTERACTIVE_SELECTOR =
  'button:not(:disabled), a[href], select:not(:disabled), input:not(:disabled), textarea:not(:disabled), [role="button"], [role="switch"], label[for]';

export function CursorEffects() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [hoverInteractive, setHoverInteractive] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    let targetX = -100;
    let targetY = -100;
    let ringX = -100;
    let ringY = -100;
    let ringRadius = 15;
    let targetRingRadius = 15;
    let lastTrailX = -100;
    let lastTrailY = -100;
    let colorIndex = 0;
    let isPointerInside = false;
    let isInteractive = false;
    let hueAngle = 0;
    let rafId = 0;
    let isAnimating = false;

    const trail: TrailDot[] = [];
    const ripples: ClickRipple[] = [];

    const nextColor = () => {
      const c = CURSOR_PALETTE[colorIndex % CURSOR_PALETTE.length];
      colorIndex += 1;
      return c;
    };

    const ensureLoop = () => {
      if (!isAnimating) {
        isAnimating = true;
        rafId = requestAnimationFrame(tick);
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      targetX = e.clientX;
      targetY = e.clientY;
      if (!isPointerInside) {
        ringX = targetX;
        ringY = targetY;
        lastTrailX = targetX;
        lastTrailY = targetY;
        isPointerInside = true;
      }

      const targetEl = e.target as Element | null;
      const interactiveNow = Boolean(targetEl?.closest(INTERACTIVE_SELECTOR));
      if (interactiveNow !== isInteractive) {
        isInteractive = interactiveNow;
        targetRingRadius = interactiveNow ? 24 : 15;
        setHoverInteractive(interactiveNow);
      }

      const dx = targetX - lastTrailX;
      const dy = targetY - lastTrailY;
      if (dx * dx + dy * dy >= 36) {
        lastTrailX = targetX;
        lastTrailY = targetY;
        trail.push({
          x: targetX + (Math.random() - 0.5) * 4,
          y: targetY + (Math.random() - 0.5) * 4,
          vx: (Math.random() - 0.5) * 0.65,
          vy: (Math.random() - 0.5) * 0.65,
          radius: interactiveNow ? 5.2 : 4.2,
          color: nextColor(),
          alpha: 0.85,
          decay: 0.025,
        });
        if (trail.length > 34) {
          trail.shift();
        }
      }

      ensureLoop();
    };

    const handlePointerDown = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      targetX = e.clientX;
      targetY = e.clientY;
      if (!isPointerInside) {
        ringX = targetX;
        ringY = targetY;
        isPointerInside = true;
      }

      const c1 = nextColor();
      const c2 = nextColor();
      ripples.push(
        {
          x: targetX,
          y: targetY,
          radius: 7,
          maxRadius: 48,
          color: c1,
          alpha: 0.92,
        },
        {
          x: targetX,
          y: targetY,
          radius: 4,
          maxRadius: 32,
          color: c2,
          alpha: 0.85,
        }
      );

      for (let i = 0; i < 10; i++) {
        const angle = (Math.PI * 2 * i) / 10 + Math.random() * 0.25;
        const speed = 1.8 + Math.random() * 2.1;
        trail.push({
          x: targetX,
          y: targetY,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          radius: 4,
          color: CURSOR_PALETTE[(colorIndex + i) % CURSOR_PALETTE.length],
          alpha: 0.95,
          decay: 0.032,
        });
      }

      ensureLoop();
    };

    const handlePointerLeave = () => {
      isPointerInside = false;
      isInteractive = false;
      setHoverInteractive(false);
    };

    const tick = () => {
      ctx.clearRect(0, 0, width, height);

      ringX += (targetX - ringX) * 0.25;
      ringY += (targetY - ringY) * 0.25;
      ringRadius += (targetRingRadius - ringRadius) * 0.22;
      hueAngle = (hueAngle + 2.8) % 360;

      // Update & render comet trail particles
      for (let i = trail.length - 1; i >= 0; i--) {
        const dot = trail[i];
        dot.x += dot.vx;
        dot.y += dot.vy;
        dot.alpha -= dot.decay;
        dot.radius *= 0.968;
        if (dot.alpha <= 0.02 || dot.radius <= 0.3) {
          trail.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = dot.alpha;
        ctx.fillStyle = dot.color;
        ctx.beginPath();
        ctx.arc(dot.x, dot.y, dot.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Update & render click ripples
      for (let i = ripples.length - 1; i >= 0; i--) {
        const r = ripples[i];
        r.radius += (r.maxRadius - r.radius) * 0.16 + 1.0;
        r.alpha *= 0.9;
        if (r.alpha <= 0.03 || r.radius >= r.maxRadius) {
          ripples.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = r.alpha;
        ctx.strokeStyle = r.color;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Render chromatic outer ring + glow around pointer
      if (isPointerInside) {
        const cA = CURSOR_PALETTE[Math.floor(hueAngle / 52) % CURSOR_PALETTE.length];
        const cB = CURSOR_PALETTE[(Math.floor(hueAngle / 52) + 2) % CURSOR_PALETTE.length];
        const cC = CURSOR_PALETTE[(Math.floor(hueAngle / 52) + 4) % CURSOR_PALETTE.length];

        const grad = ctx.createLinearGradient(
          ringX - ringRadius,
          ringY - ringRadius,
          ringX + ringRadius,
          ringY + ringRadius
        );
        grad.addColorStop(0, cA);
        grad.addColorStop(0.5, cB);
        grad.addColorStop(1, cC);

        ctx.save();
        ctx.globalAlpha = isInteractive ? 0.16 : 0.09;
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(ringX, ringY, ringRadius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        ctx.save();
        ctx.globalAlpha = isInteractive ? 0.95 : 0.72;
        ctx.strokeStyle = grad;
        ctx.lineWidth = isInteractive ? 2.5 : 1.8;
        ctx.beginPath();
        ctx.arc(ringX, ringY, ringRadius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        // Orbiting colored accent spark when hovering interactive controls
        if (isInteractive) {
          const rad = (hueAngle * Math.PI) / 180;
          const orbX = ringX + Math.cos(rad) * ringRadius;
          const orbY = ringY + Math.sin(rad) * ringRadius;
          ctx.save();
          ctx.fillStyle = '#F59E0B';
          ctx.beginPath();
          ctx.arc(orbX, orbY, 3.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      const settled =
        !isPointerInside &&
        trail.length === 0 &&
        ripples.length === 0;
      const stillMoving =
        isPointerInside ||
        trail.length > 0 ||
        ripples.length > 0 ||
        Math.abs(targetX - ringX) > 0.3 ||
        Math.abs(targetY - ringY) > 0.3;

      if (!settled && stillMoving) {
        rafId = requestAnimationFrame(tick);
      } else {
        isAnimating = false;
      }
    };

    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('pointerdown', handlePointerDown, { passive: true });
    document.addEventListener('mouseleave', handlePointerLeave);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('mouseleave', handlePointerLeave);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      data-testid="cursor-effects"
      data-hover-interactive={hoverInteractive ? 'true' : 'false'}
      aria-hidden="true"
      className="fixed inset-0 w-full h-full pointer-events-none z-[9998]"
    />
  );
}
