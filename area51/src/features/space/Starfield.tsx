import { useEffect, useRef } from 'react';

/**
 * Cielo de fondo: estrellas que titilan, se desplazan con el scroll (paralaje)
 * y, de vez en cuando, una estrella fugaz. Se pausa si la pestaña no se ve y
 * queda quieto si el usuario pidió reducir el movimiento.
 */
export function Starfield() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let w = 0;
    let h = 0;
    let dpr = 1;
    type Star = { x: number; y: number; r: number; p: number; s: number; depth: number; tint: number };
    let stars: Star[] = [];
    let shoot: { x: number; y: number; vx: number; vy: number; life: number } | null = null;
    let nextShoot = 2500;
    let raf = 0;
    let last = performance.now();

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.round(Math.min(220, (w * h) / 5200));
      stars = Array.from({ length: count }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        r: Math.random() * 1.3 + 0.25,
        p: Math.random() * Math.PI * 2,
        s: Math.random() * 1.6 + 0.4,
        depth: Math.random() * 0.6 + 0.1,
        tint: Math.random(),
      }));
    };

    const draw = (t: number) => {
      const dt = Math.min(64, t - last);
      last = t;
      ctx.clearRect(0, 0, w, h);
      const scroll = window.scrollY;
      for (const st of stars) {
        const y = (((st.y - scroll * st.depth * 0.35) % h) + h) % h;
        const a = still ? 0.7 : 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(st.p + (t / 1000) * st.s));
        ctx.globalAlpha = a;
        ctx.fillStyle = st.tint > 0.85 ? '#c8ff2e' : st.tint > 0.6 ? '#9dffd6' : '#ffffff';
        ctx.beginPath();
        ctx.arc(st.x, y, st.r, 0, Math.PI * 2);
        ctx.fill();
      }
      if (!still) {
        nextShoot -= dt;
        if (!shoot && nextShoot <= 0) {
          shoot = { x: Math.random() * w * 0.7 + w * 0.2, y: Math.random() * h * 0.35, vx: -0.9, vy: 0.45, life: 1 };
          nextShoot = 3500 + Math.random() * 5000;
        }
        if (shoot) {
          shoot.x += shoot.vx * dt;
          shoot.y += shoot.vy * dt;
          shoot.life -= dt / 900;
          const g = ctx.createLinearGradient(shoot.x, shoot.y, shoot.x - shoot.vx * 120, shoot.y - shoot.vy * 120);
          g.addColorStop(0, 'rgba(200,255,46,0.95)');
          g.addColorStop(1, 'rgba(200,255,46,0)');
          ctx.globalAlpha = Math.max(0, shoot.life);
          ctx.strokeStyle = g;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(shoot.x, shoot.y);
          ctx.lineTo(shoot.x - shoot.vx * 120, shoot.y - shoot.vy * 120);
          ctx.stroke();
          if (shoot.life <= 0) shoot = null;
        }
      }
      ctx.globalAlpha = 1;
      if (!still) raf = requestAnimationFrame(draw);
    };

    const onVisibility = () => {
      cancelAnimationFrame(raf);
      if (!document.hidden && !still) {
        last = performance.now();
        raf = requestAnimationFrame(draw);
      }
    };
    const onScroll = () => still && draw(performance.now());

    resize();
    draw(performance.now());
    window.addEventListener('resize', resize);
    window.addEventListener('scroll', onScroll, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      window.removeEventListener('scroll', onScroll);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  return (
    <>
      <div className="space-nebula" aria-hidden />
      <canvas ref={ref} className="space-stars" aria-hidden />
    </>
  );
}
