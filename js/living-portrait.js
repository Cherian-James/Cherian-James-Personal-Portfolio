/**
 * CHERIAN JAMES - HERO 3D BACKGROUND PARTICLES & VIDEO MARQUEE ENGINE
 * 1. Background 3D Particle System (#heroParticlesCanvas): Depth-projected bokeh orbs & glowing
 *    motes reacting with subtle cursor parallax.
 * 2. Marquee Showcase (#marqueeShowcase): Dual-row horizontal scroll-driven clickable work gallery.
 */

(function () {
  'use strict';

  // =========================================================================
  // 1. 3D BACKGROUND PARTICLE SYSTEM
  // =========================================================================
  function initHeroParticles() {
    const heroSection = document.getElementById('hero');
    const canvas = document.getElementById('heroParticlesCanvas');
    if (!heroSection || !canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let width = 0;
    let height = 0;
    let dpr = 1;
    let visible = true;

    let mouseX = 0;
    let mouseY = 0;
    let targetMouseX = 0;
    let targetMouseY = 0;

    const PALETTE = [
      { r: 187, g: 204, b: 215 }, // #BBCCD7 Silver slate
      { r: 215, g: 226, b: 234 }, // #D7E2EA Soft ice
      { r: 56,  g: 189, b: 248 }, // #38BDF8 Ice cyan accent
      { r: 182, g: 0,   b: 168 }, // #B600A8 Subtle magenta ember
      { r: 118, g: 33,  b: 176 }, // #7621B0 Violet glow
      { r: 225, g: 155, b: 100 }  // Subtle warm rim highlight
    ];

    const particles = [];

    function createParticles() {
      particles.length = 0;
      const isMobile = window.innerWidth <= 768;
      const count = reduced ? 24 : isMobile ? 48 : 96;

      for (let i = 0; i < count; i++) {
        const z = 0.15 + Math.random() * 0.85;
        const colorIdx = Math.random() < 0.62
          ? Math.floor(Math.random() * 2)
          : Math.floor(Math.random() * PALETTE.length);

        const isBokeh = z > 0.72 && Math.random() < 0.35;
        particles.push({
          x: Math.random(),
          y: Math.random(),
          z: z,
          radius: isBokeh ? (6 + Math.random() * 14) : (0.9 + z * 2.4),
          vx: (Math.random() - 0.5) * 0.008 * z,
          vy: -(0.008 + Math.random() * 0.022) * (0.4 + z * 0.8),
          phase: Math.random() * Math.PI * 2,
          twinkleSpeed: 0.9 + Math.random() * 2.1,
          baseAlpha: isBokeh ? (0.06 + Math.random() * 0.09) : (0.18 + z * 0.52),
          color: PALETTE[colorIdx],
          isBokeh: isBokeh,
          hasGlint: !isBokeh && z > 0.65 && Math.random() < 0.25
        });
      }
    }

    function resize() {
      const rect = heroSection.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      width = rect.width || window.innerWidth;
      height = rect.height || window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      createParticles();
    }

    window.addEventListener('pointermove', (e) => {
      targetMouseX = (e.clientX / window.innerWidth - 0.5) * 2;
      targetMouseY = (e.clientY / window.innerHeight - 0.5) * 2;
    }, { passive: true });

    window.addEventListener('touchmove', (e) => {
      if (e.touches && e.touches[0]) {
        targetMouseX = (e.touches[0].clientX / window.innerWidth - 0.5) * 2;
        targetMouseY = (e.touches[0].clientY / window.innerHeight - 0.5) * 2;
      }
    }, { passive: true });

    new IntersectionObserver((entries) => {
      visible = entries[0].isIntersecting;
    }, { threshold: 0 }).observe(heroSection);

    new ResizeObserver(resize).observe(heroSection);
    resize();

    let lastTime = performance.now();

    function renderParticles(now) {
      requestAnimationFrame(renderParticles);
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      if (!visible || width <= 0 || height <= 0) return;

      const smooth = 1 - Math.exp(-dt * 4.5);
      mouseX += (targetMouseX - mouseX) * smooth;
      mouseY += (targetMouseY - mouseY) * smooth;

      ctx.clearRect(0, 0, width, height);

      const auraX = width * 0.5 - mouseX * 18;
      const auraY = height * 0.52 - mouseY * 12;
      const auraR = Math.min(width, height) * 0.46;
      const auraGrad = ctx.createRadialGradient(auraX, auraY, 0, auraX, auraY, auraR);
      auraGrad.addColorStop(0, 'rgba(110, 130, 155, 0.14)');
      auraGrad.addColorStop(0.5, 'rgba(56, 82, 120, 0.05)');
      auraGrad.addColorStop(1, 'rgba(12, 12, 12, 0)');
      ctx.fillStyle = auraGrad;
      ctx.fillRect(0, 0, width, height);

      const t = now * 0.001;

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];

        if (!reduced) {
          p.x += (p.vx + Math.sin(t * 0.6 + p.phase) * 0.004) * dt;
          p.y += p.vy * dt;

          if (p.y < -0.08) {
            p.y = 1.08;
            p.x = Math.random();
          }
          if (p.x < -0.08) p.x = 1.08;
          if (p.x > 1.08) p.x = -0.08;
        }

        const px = p.x * width - mouseX * (p.z * 38);
        const py = p.y * height - mouseY * (p.z * 26);

        const twinkle = 0.65 + 0.35 * Math.sin(t * p.twinkleSpeed + p.phase);
        const alpha = p.baseAlpha * twinkle;
        const { r, g, b } = p.color;

        if (p.isBokeh) {
          const grad = ctx.createRadialGradient(px, py, 0, px, py, p.radius);
          grad.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${alpha * 0.9})`);
          grad.addColorStop(0.45, `rgba(${r}, ${g}, ${b}, ${alpha * 0.35})`);
          grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(px, py, p.radius, 0, Math.PI * 2);
          ctx.fill();
        } else {
          if (p.z > 0.5) {
            ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${alpha * 0.22})`;
            ctx.beginPath();
            ctx.arc(px, py, p.radius * 2.6, 0, Math.PI * 2);
            ctx.fill();
          }

          ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${alpha})`;
          ctx.beginPath();
          ctx.arc(px, py, p.radius, 0, Math.PI * 2);
          ctx.fill();

          if (p.hasGlint && twinkle > 0.85) {
            const len = p.radius * 3.8;
            ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${alpha * 0.55})`;
            ctx.lineWidth = 0.8;
            ctx.beginPath();
            ctx.moveTo(px - len, py);
            ctx.lineTo(px + len, py);
            ctx.moveTo(px, py - len);
            ctx.lineTo(px, py + len);
            ctx.stroke();
          }
        }
      }
    }

    requestAnimationFrame(renderParticles);
  }

  // =========================================================================
  // 2. MARQUEE SECTION CONTROLLER (Dual Row Horizontal Scroll)
  // =========================================================================
  function initMarquee() {
    const marqueeSection = document.getElementById('marqueeShowcase');
    const row1 = document.getElementById('marqueeRow1');
    const row2 = document.getElementById('marqueeRow2');
    if (!marqueeSection || !row1 || !row2) return;

    let ticking = false;
    let autoDrift = 0;

    function updateMarquee() {
      const rect = marqueeSection.getBoundingClientRect();
      const windowH = window.innerHeight;

      if (rect.bottom >= -250 && rect.top <= windowH + 250) {
        const sectionTop = marqueeSection.offsetTop;
        const scrollOffset = (window.scrollY - sectionTop + windowH) * 0.3;

        const loopSpan1 = row1.scrollWidth / 2 || 4000;
        const loopSpan2 = row2.scrollWidth / 2 || 4000;
        const x1 = ((scrollOffset - 200 + autoDrift) % loopSpan1) - loopSpan1 * 0.25;
        const x2 = (-(scrollOffset - 200 + autoDrift) % loopSpan2) - loopSpan2 * 0.25;

        row1.style.transform = `translate3d(${x1.toFixed(2)}px, 0, 0)`;
        row2.style.transform = `translate3d(${x2.toFixed(2)}px, 0, 0)`;
      }
      ticking = false;
    }

    window.addEventListener('scroll', () => {
      if (!ticking) {
        requestAnimationFrame(updateMarquee);
        ticking = true;
      }
    }, { passive: true });

    function driftLoop() {
      autoDrift += 0.35;
      if (!ticking) {
        updateMarquee();
      }
      requestAnimationFrame(driftLoop);
    }
    requestAnimationFrame(driftLoop);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      initHeroParticles();
      initMarquee();
    });
  } else {
    initHeroParticles();
    initMarquee();
  }
})();
