import React, { useEffect, useRef } from 'react';

interface SnowfallOverlayProps {
  enabled: boolean;
  festiveBoost?: boolean;
}

interface Flake {
  x: number;
  y: number;
  r: number;
  speedY: number;
  driftX: number;
  phase: number;
  phaseSpeed: number;
  opacity: number;
  warm: boolean;
}

export const SnowfallOverlay: React.FC<SnowfallOverlayProps> = ({
  enabled,
  festiveBoost = false,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!enabled) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const count = festiveBoost ? 115 : 75;
    const flakes: Flake[] = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 0.9 + Math.random() * 2.5,
      speedY: 0.35 + Math.random() * 0.95,
      driftX: -0.25 + Math.random() * 0.5,
      phase: Math.random() * Math.PI * 2,
      phaseSpeed: 0.008 + Math.random() * 0.016,
      opacity: 0.22 + Math.random() * 0.55,
      warm: festiveBoost && Math.random() < 0.16,
    }));

    const onResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', onResize);

    const render = () => {
      ctx.clearRect(0, 0, width, height);

      for (const f of flakes) {
        f.phase += f.phaseSpeed;
        f.y += f.speedY;
        f.x += f.driftX + Math.sin(f.phase) * 0.35;

        if (f.y > height + 8) {
          f.y = -8;
          f.x = Math.random() * width;
        }
        if (f.x > width + 8) f.x = -8;
        if (f.x < -8) f.x = width + 8;

        ctx.beginPath();
        const grad = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r * 2.1);
        if (f.warm) {
          grad.addColorStop(0, `rgba(255, 232, 168, ${f.opacity})`);
          grad.addColorStop(1, 'rgba(255, 210, 120, 0)');
        } else {
          grad.addColorStop(0, `rgba(232, 244, 255, ${f.opacity})`);
          grad.addColorStop(1, 'rgba(186, 224, 255, 0)');
        }
        ctx.fillStyle = grad;
        ctx.arc(f.x, f.y, f.r * 2.1, 0, Math.PI * 2);
        ctx.fill();
      }

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', onResize);
    };
  }, [enabled, festiveBoost]);

  if (!enabled) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="snowfall-canvas"
    />
  );
};
