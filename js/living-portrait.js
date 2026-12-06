/**
 * CHERIAN JAMES - 3D INTERACTIVE LIVING PORTRAIT, EYE TRACKING & BACKGROUND PARTICLES ENGINE
 * 1. Background 3D Particle System (#heroParticlesCanvas): Depth-projected bokeh orbs & glowing
 *    motes reacting with cursor parallax.
 * 2. 3D Living Portrait (#faceGl): WebGL 72x72 soft-sheet physics with 1/240s damped wave equation,
 *    untangle anti-fold constraints, dynamic directional shading, cursor-following 3D eyes + blinking,
 *    dough-like stretch, tap bounce, and wind-gust waves.
 * 3. Marquee Showcase (#marqueeShowcase): Dual-row horizontal scroll-driven work gallery.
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

    // Color palette harmonized with #0C0C0C dark canvas, #BBCCD7 silver-slate typography, & CTA glow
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
        const z = 0.15 + Math.random() * 0.85; // 0.15 (far) to 1.0 (near)
        const colorIdx = Math.random() < 0.62
          ? Math.floor(Math.random() * 2)          // Majority cool silver-white motes
          : Math.floor(Math.random() * PALETTE.length);

        const isBokeh = z > 0.72 && Math.random() < 0.35;
        particles.push({
          x: Math.random(),                        // normalized 0..1
          y: Math.random(),                        // normalized 0..1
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

      // Subtle breathing depth aura behind the 3D portrait to separate silhouette from #0C0C0C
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

          // Wrap seamlessly
          if (p.y < -0.08) {
            p.y = 1.08;
            p.x = Math.random();
          }
          if (p.x < -0.08) p.x = 1.08;
          if (p.x > 1.08) p.x = -0.08;
        }

        // 3D parallax offset scaled by depth z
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
          // Soft outer glow on mid/near specks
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

          // Subtle 4-point glint on select foreground specks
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

  // =========================================================================
  // 3. 3D LIVING PORTRAIT WEBGL ENGINE (EYES TRACK CURSOR + SOFT-SHEET PHYSICS)
  // =========================================================================
  function initLivingPortrait() {
    const wrap = document.getElementById('magnetWrap');
    const canvas = document.getElementById('faceGl');
    const fallback = document.getElementById('faceFallback');
    if (!wrap || !canvas) return;

    const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: true });
    if (!gl) return;
    window.__faceEngine = true;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const OVER = 1.7;
    const N = 72;
    const M = N + 1;
    const SPAN = OVER / N;
    const ORIGIN = 0.5 - OVER / 2;

    const WOBBLE = 2.3 * 2 * Math.PI;
    const REACH = 0.085 / SPAN;
    const C = REACH * WOBBLE;
    const GAMMA = 2 * 0.14 * WOBBLE;
    const NU = 0.2 * C;

    // Eye anchor coordinates for cherian_living_square.png (1024x1024 v4 sleek natural eyes)
    const EYE_L_CX = 451.0, EYE_L_CY = 421.5;
    const EYE_R_CX = 590.5, EYE_R_CY = 421.5;
    const IRIS_R = 14.3;
    const ATLAS_HALF = 22.0; // Half-size in source pixels of each 64x64 iris slot

    const VS = `attribute vec2 a, d;
      attribute float s;
      varying vec2 vUv;
      varying float vS;
      uniform vec2 lean;
      uniform float overS, breath;
      void main() {
        vUv = a;
        vS = s;
        vec2 centered = (a - 0.5) * breath + 0.5;
        vec2 p = centered + d + lean;
        gl_Position = vec4(vec2(p.x - 0.5, 0.5 - p.y) * 2.0 / overS, 0.0, 1.0);
      }`;

    const FS = `precision highp float;
      varying vec2 vUv;
      varying float vS;
      uniform sampler2D faceA, eyeData, irisTex;
      uniform vec2 eyeShift;
      uniform float blink, glow;

      void main() {
        if (vUv.x < 0.0 || vUv.y < 0.0 || vUv.x > 1.0 || vUv.y > 1.0) {
          gl_FragColor = vec4(0.0);
          return;
        }
        vec4 c = texture2D(faceA, vUv);
        if (c.a < 0.004) {
          gl_FragColor = vec4(0.0);
          return;
        }

        // Unpremultiply base color inside eyeball mask if needed (c.a is ~1.0 on face)
        vec4 eyePlate = texture2D(eyeData, vUv);
        if (eyePlate.a > 0.004) {
          bool isRight = vUv.x > 0.51;
          vec2 eyeCenter = isRight
            ? vec2(590.5 / 1024.0, 421.5 / 1024.0)
            : vec2(451.0 / 1024.0, 421.5 / 1024.0);

          vec3 eyeCol = eyePlate.rgb;

          // Sample shifted 3D iris from clean iris atlas
          vec2 rel = (vUv - (eyeCenter + eyeShift)) / (22.0 / 1024.0);
          if (abs(rel.x) < 0.98 && abs(rel.y) < 0.98) {
            vec2 atlasUv = vec2(
              (isRight ? 0.5 : 0.0) + (rel.x * 0.5 + 0.5) * 0.5,
              rel.y * 0.5 + 0.5
            );
            vec4 irisSample = texture2D(irisTex, atlasUv);
            // Preserve soft upper-eyelid ambient shadow over top of moving iris
            float lidShade = mix(0.76, 1.0, smoothstep(413.0 / 1024.0, 422.0 / 1024.0, vUv.y));
            eyeCol = mix(eyeCol, irisSample.rgb * lidShade, irisSample.a);
          }

          // Smooth upper eyelid blink + subtle gaze follow when looking down
          float gazeBlink = max(0.0, eyeShift.y * 40.0);
          float totalLid = clamp(blink + gazeBlink * (1.0 - blink), 0.0, 1.0);
          if (totalLid > 0.005) {
            float topY = 413.0 / 1024.0;
            float botY = 432.5 / 1024.0;
            float lidY = mix(topY, botY + 0.003, totalLid);
            float lidCover = 1.0 - smoothstep(lidY - 0.0025, lidY + 0.001, vUv.y);
            float lashEdge = smoothstep(lidY - 0.0045, lidY - 0.0015, vUv.y) *
                             (1.0 - smoothstep(lidY - 0.0015, lidY + 0.0012, vUv.y));
            vec3 lidSkin = mix(vec3(0.56, 0.34, 0.22), vec3(0.09, 0.04, 0.02), lashEdge);
            eyeCol = mix(eyeCol, lidSkin, lidCover);
          }

          c.rgb = mix(c.rgb, eyeCol * c.a, eyePlate.a);
        }

        gl_FragColor = vec4(c.rgb * (vS + glow), c.a);
      }`;

    const compile = (type, src) => {
      const o = gl.createShader(type);
      gl.shaderSource(o, src);
      gl.compileShader(o);
      if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) {
        console.error(gl.getShaderInfoLog(o));
      }
      return o;
    };

    const pr = gl.createProgram();
    gl.attachShader(pr, compile(gl.VERTEX_SHADER, VS));
    gl.attachShader(pr, compile(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(pr);
    gl.useProgram(pr);

    const U = {
      over_: gl.getUniformLocation(pr, 'overS'),
      lean: gl.getUniformLocation(pr, 'lean'),
      faceA: gl.getUniformLocation(pr, 'faceA'),
      eyeData: gl.getUniformLocation(pr, 'eyeData'),
      irisTex: gl.getUniformLocation(pr, 'irisTex'),
      eyeShift: gl.getUniformLocation(pr, 'eyeShift'),
      blink: gl.getUniformLocation(pr, 'blink'),
      breath: gl.getUniformLocation(pr, 'breath'),
      glow: gl.getUniformLocation(pr, 'glow')
    };
    gl.uniform1f(U.over_, OVER);
    gl.uniform1i(U.faceA, 0);
    gl.uniform1i(U.eyeData, 1);
    gl.uniform1i(U.irisTex, 2);

    // 72x72 Mesh Buffers
    const count = M * M;
    const ux = new Float32Array(count), uy = new Float32Array(count);
    const vx = new Float32Array(count), vy = new Float32Array(count);
    const rest = new Float32Array(count * 2), dyn = new Float32Array(count * 3);
    const sx = new Float32Array(count), sy = new Float32Array(count);
    const restX = new Float32Array(count), restY = new Float32Array(count);

    for (let j = 0, k = 0, p = 0; j < M; j++) {
      for (let i = 0; i < M; i++) {
        const rx = ORIGIN + i * SPAN;
        const ry = ORIGIN + j * SPAN;
        rest[k++] = rx;
        rest[k++] = ry;
        restX[p] = rx;
        restY[p] = ry;
        p++;
      }
    }

    const idx = new Uint16Array(N * N * 6);
    for (let j = 0, k = 0; j < N; j++) {
      for (let i = 0; i < N; i++) {
        const a = j * M + i, b = a + 1, c = a + M, d = c + 1;
        idx[k++] = a; idx[k++] = c; idx[k++] = b;
        idx[k++] = b; idx[k++] = c; idx[k++] = d;
      }
    }

    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, rest, gl.STATIC_DRAW);
    const aa = gl.getAttribLocation(pr, 'a');
    gl.enableVertexAttribArray(aa);
    gl.vertexAttribPointer(aa, 2, gl.FLOAT, false, 0, 0);

    const dynBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, dynBuf);
    gl.bufferData(gl.ARRAY_BUFFER, dyn, gl.DYNAMIC_DRAW);
    const ad = gl.getAttribLocation(pr, 'd');
    const as = gl.getAttribLocation(pr, 's');
    gl.enableVertexAttribArray(ad);
    gl.vertexAttribPointer(ad, 2, gl.FLOAT, false, 12, 0);
    gl.enableVertexAttribArray(as);
    gl.vertexAttribPointer(as, 1, gl.FLOAT, false, 12, 8);

    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(0, 0, 0, 0);

    // Elastic brush & untangle physics
    let brush = null;
    function takeHold(u, v, radius = 0.22) {
      const list = [];
      for (let k = 0; k < count; k++) {
        const dx = rest[k * 2] + ux[k] - u;
        const dy = rest[k * 2 + 1] + uy[k] - v;
        const w = Math.exp(-(dx * dx + dy * dy) / (radius * radius));
        if (w > 0.02) list.push([k, w, ux[k], uy[k]]);
      }
      brush = { u, v, list, px: 0, py: 0 };
    }

    const GAP = SPAN * 0.34;
    const lineA = new Float32Array(M), lineB = new Float32Array(M), lineP = new Float32Array(M);
    function order(start, stride, field, base) {
      for (let i = 0; i < M; i++) {
        const k = start + i * stride;
        lineP[i] = base[k] + field[k];
      }
      lineA[0] = lineP[0];
      for (let i = 1; i < M; i++) lineA[i] = Math.max(lineP[i], lineA[i - 1] + GAP);
      lineB[N] = lineP[N];
      for (let i = N - 1; i >= 0; i--) lineB[i] = Math.min(lineP[i], lineB[i + 1] - GAP);
      for (let i = 0; i < M; i++) {
        const k = start + i * stride;
        field[k] = (lineA[i] + lineB[i]) / 2 - base[k];
      }
    }

    function untangle() {
      for (let pass = 0; pass < 2; pass++) {
        for (let j = 0; j < M; j++) order(j * M, 1, sx, restX);
        for (let i = 0; i < M; i++) order(i, M, sy, restY);
      }
    }

    const H = 1 / 240;
    let simLeft = 0;
    function step(dt) {
      const c2 = C * C, wo2 = WOBBLE * WOBBLE;
      for (let j = 1; j < N; j++) {
        for (let i = 1; i < N; i++) {
          const k = j * M + i, l = k - 1, r = k + 1, t = k - M, b = k + M;
          const lx = ux[l] + ux[r] + ux[t] + ux[b] - 4 * ux[k];
          const ly = uy[l] + uy[r] + uy[t] + uy[b] - 4 * uy[k];
          const lvx = vx[l] + vx[r] + vx[t] + vx[b] - 4 * vx[k];
          const lvy = vy[l] + vy[r] + vy[t] + vy[b] - 4 * vy[k];
          vx[k] += (c2 * lx - wo2 * ux[k] - GAMMA * vx[k] + NU * lvx) * dt;
          vy[k] += (c2 * ly - wo2 * uy[k] - GAMMA * vy[k] + NU * lvy) * dt;
        }
      }
      if (brush) {
        for (const [k, w, u0, v0] of brush.list) {
          const K = 3000 * w, D = 90 * w;
          vx[k] += ((u0 + brush.px * w - ux[k]) * K - vx[k] * D) * dt;
          vy[k] += ((v0 + brush.py * w - uy[k]) * K - vy[k] * D) * dt;
        }
      }
      for (let k = 0; k < count; k++) {
        ux[k] += vx[k] * dt;
        uy[k] += vy[k] * dt;
      }
    }

    function poke(u, v, dx, dy, radius = 0.09) {
      for (let k = 0; k < count; k++) {
        const ax = rest[k * 2] - u, ay = rest[k * 2 + 1] - v;
        const w = Math.exp(-(ax * ax + ay * ay) / (radius * radius));
        vx[k] += dx * w;
        vy[k] += dy * w;
      }
    }

    // Build exact sclera socket plate + intact 3D iris atlas from loaded image
    function prepareEyeTextures(img) {
      const srcCanvas = document.createElement('canvas');
      srcCanvas.width = 1024;
      srcCanvas.height = 1024;
      const srcCtx = srcCanvas.getContext('2d', { willReadFrequently: true });
      srcCtx.drawImage(img, 0, 0, 1024, 1024);
      const srcImg = srcCtx.getImageData(0, 0, 1024, 1024);
      const srcD = srcImg.data;

      // 1) Draw exact smooth eye socket almond masks onto maskCanvas
      const maskCanvas = document.createElement('canvas');
      maskCanvas.width = 1024;
      maskCanvas.height = 1024;
      const mCtx = maskCanvas.getContext('2d', { willReadFrequently: true });
      mCtx.clearRect(0, 0, 1024, 1024);
      mCtx.fillStyle = '#ffffff';

      // Left Eye Socket interior polygon/beziers (exact eyelid rim for v4)
      mCtx.beginPath();
      mCtx.moveTo(420, 422.5);
      mCtx.bezierCurveTo(432, 410.8, 464, 410.8, 474, 424);
      mCtx.bezierCurveTo(463, 435.0, 433, 435.0, 420, 422.5);
      mCtx.closePath();
      mCtx.fill();

      // Right Eye Socket interior polygon/beziers (exact eyelid rim for v4)
      mCtx.beginPath();
      mCtx.moveTo(568, 424);
      mCtx.bezierCurveTo(578, 410.8, 610, 410.8, 622, 422.5);
      mCtx.bezierCurveTo(610, 435.0, 579, 435.0, 568, 424);
      mCtx.closePath();
      mCtx.fill();

      const maskD = mCtx.getImageData(0, 0, 1024, 1024).data;

      // Soft 3x3 feather on almond mask around eye bounding boxes (cross-browser safe)
      const eyeData = new Uint8ClampedArray(1024 * 1024 * 4);
      const boxes = [
        { x0: 416, x1: 480, y0: 408, y1: 440, cx: EYE_L_CX, cy: EYE_L_CY },
        { x0: 562, x1: 628, y0: 408, y1: 440, cx: EYE_R_CX, cy: EYE_R_CY }
      ];

      for (const box of boxes) {
        // Scan each row to interpolate sclera cleanly across the iris gap
        for (let y = box.y0; y <= box.y1; y++) {
          let leftSample = null;
          let rightSample = null;

          // Collect bright sclera samples strictly outside the iris radius
          for (let x = box.x0; x <= box.x1; x++) {
            const p = (y * 1024 + x) * 4;
            if (maskD[p + 3] < 128) continue;
            const dx = x - box.cx;
            const dy = y - box.cy;
            const dist = Math.hypot(dx, dy);
            const r = srcD[p], g = srcD[p + 1], b = srcD[p + 2];
            const lum = (r + g + b) / 3;
            // Sclera pixels are bright and neutral, outside iris radius
            if (dist > IRIS_R + 2 && lum > 105) {
              if (dx < 0) leftSample = [r, g, b];
              else if (!rightSample) rightSample = [r, g, b];
            }
          }

          // Gentle fallback tinted by upper/lower vertical position inside socket
          const vertT = Math.max(0, Math.min(1, (y - 412) / 22));
          const shade = 0.72 + 0.28 * Math.sin(vertT * Math.PI * 0.85);
          const fallbackL = [Math.round(182 * shade), Math.round(166 * shade), Math.round(158 * shade)];
          const fallbackR = [Math.round(198 * shade), Math.round(182 * shade), Math.round(172 * shade)];
          const cL = leftSample || rightSample || fallbackL;
          const cR = rightSample || leftSample || fallbackR;

          for (let x = box.x0; x <= box.x1; x++) {
            const idx4 = (y * 1024 + x) * 4;
            // 3x3 averaged alpha for silky smooth eyelash junction
            let aSum = 0;
            for (let oy = -1; oy <= 1; oy++) {
              for (let ox = -1; ox <= 1; ox++) {
                aSum += maskD[((y + oy) * 1024 + (x + ox)) * 4 + 3];
              }
            }
            const smoothAlpha = Math.round(aSum / 9);
            if (smoothAlpha === 0) continue;

            const dist = Math.hypot(x - box.cx, y - box.cy);
            const r0 = srcD[idx4], g0 = srcD[idx4 + 1], b0 = srcD[idx4 + 2];
            const lum = (r0 + g0 + b0) / 3;

            if (dist > IRIS_R + 2 && lum > 95) {
              eyeData[idx4] = r0;
              eyeData[idx4 + 1] = g0;
              eyeData[idx4 + 2] = b0;
            } else {
              // Blend smoothly between left and right sclera colors across iris gap
              const span = (box.cx + IRIS_R + 2) - (box.cx - IRIS_R - 2);
              const t = Math.max(0, Math.min(1, (x - (box.cx - IRIS_R - 2)) / span));
              eyeData[idx4]     = Math.round(cL[0] * (1 - t) + cR[0] * t);
              eyeData[idx4 + 1] = Math.round(cL[1] * (1 - t) + cR[1] * t);
              eyeData[idx4 + 2] = Math.round(cL[2] * (1 - t) + cR[2] * t);
            }
            eyeData[idx4 + 3] = smoothAlpha;
          }
        }
      }

      // 2) Build clean circular 3D Iris Atlas (128x64 -> 2 slots of 64x64)
      const atlasCanvas = document.createElement('canvas');
      atlasCanvas.width = 128;
      atlasCanvas.height = 64;
      const aCtx = atlasCanvas.getContext('2d');
      const atlasImg = aCtx.createImageData(128, 64);
      const aD = atlasImg.data;

      const irisCenters = [
        { slotX: 0,  cx: EYE_L_CX, cy: EYE_L_CY },
        { slotX: 64, cx: EYE_R_CX, cy: EYE_R_CY }
      ];

      for (const eye of irisCenters) {
        for (let py = 0; py < 64; py++) {
          for (let px = 0; px < 64; px++) {
            // Map 64x64 slot [-1..1] -> +/- ATLAS_HALF pixels around eye center
            const u = (px + 0.5) / 64 * 2 - 1;
            const v = (py + 0.5) / 64 * 2 - 1;
            const dx = u * ATLAS_HALF;
            const dy = v * ATLAS_HALF;
            const d = Math.hypot(dx, dy);

            const outI = (py * 128 + (eye.slotX + px)) * 4;
            if (d > IRIS_R + 0.6) {
              aD[outI + 3] = 0;
              continue;
            }

            let sxPos = eye.cx + dx;
            let syPos = eye.cy + dy;

            // Avoid sampling overhanging top eyelash / bottom lower-lid skin into the circular iris
            // by projecting extreme top/bottom ring samples radially onto the crisp unobstructed mid sector
            if (syPos < 415.0 || syPos > 430.5) {
              const safeSin = (syPos < 415.0 ? -1 : 1) * Math.min(0.42, Math.abs(dy) / (d || 1));
              const dirX = dx >= 0 ? 1 : -1;
              const safeCos = Math.sqrt(Math.max(0, 1 - safeSin * safeSin)) * dirX;
              sxPos = eye.cx + safeCos * d;
              syPos = eye.cy + safeSin * d;
            }

            const ix = Math.max(0, Math.min(1023, Math.round(sxPos)));
            const iy = Math.max(0, Math.min(1023, Math.round(syPos)));
            const sp = (iy * 1024 + ix) * 4;

            aD[outI]     = srcD[sp];
            aD[outI + 1] = srcD[sp + 1];
            aD[outI + 2] = srcD[sp + 2];

            // Soft anti-aliased limbal edge feather
            const alpha = d <= IRIS_R - 1.2 ? 255 : Math.max(0, Math.min(255, Math.round(255 * (1 - (d - (IRIS_R - 1.2)) / 1.8))));
            aD[outI + 3] = alpha;
          }
        }
      }
      aCtx.putImageData(atlasImg, 0, 0);

      // Upload textures cleanly
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      const faceTex = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, faceTex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

      // Keep helper eyeData and irisTex unpremultiplied so rgb stays pure on soft alpha edges
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      const eyeTex = gl.createTexture();
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, eyeTex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1024, 1024, 0, gl.RGBA, gl.UNSIGNED_BYTE, eyeData);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

      const irisTex = gl.createTexture();
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, irisTex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlasCanvas);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

      return { faceTex, eyeTex, irisTex };
    }

    let textures = null;
    let alphaMap = null;

    function hitMap(img) {
      const a = document.createElement('canvas');
      a.width = a.height = 128;
      const ac = a.getContext('2d', { willReadFrequently: true });
      ac.drawImage(img, 0, 0, 128, 128);
      alphaMap = ac.getImageData(0, 0, 128, 128).data;
    }

    // Interaction state
    let ready = false, last = performance.now();
    let pu = 0.5, pv = 0.415, onHead = false, awake = false, pressed = false;
    let downAt = 0, downU = 0, downV = 0, lastX = 0, lastY = 0;
    let speed = 0, shake = 0, leanX = 0, leanY = 0, lvX = 0, lvY = 0;
    let eyeShiftX = 0, eyeShiftY = 0;
    let blinkVal = 0, blinkPhase = -1, blinkTimer = 0, nextBlink = performance.now() + 2200;
    let contactHover = false, glowVal = 0, windPhase = 0;
    let lastScroll = window.scrollY, scrollUntil = 0;

    const toUv = (x, y) => {
      const r = canvas.getBoundingClientRect();
      return [
        ((x - r.left) / r.width - 0.5) * OVER + 0.5,
        ((y - r.top) / r.height - 0.5) * OVER + 0.5
      ];
    };

    const solid = (u, v) =>
      alphaMap &&
      u >= 0 && v >= 0 && u < 1 && v < 1 &&
      alphaMap[((v * 128 | 0) * 128 + (u * 128 | 0)) * 4 + 3] > 40;

    window.addEventListener('pointermove', e => {
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      [pu, pv] = toUv(e.clientX, e.clientY);
      speed += Math.hypot(dx, dy) * 0.004;
      awake = true;

      onHead = solid(pu, pv);
      wrap.style.cursor = pressed ? 'grabbing' : onHead ? 'grab' : '';

      if (onHead && !pressed) {
        poke(pu, pv, dx * 0.00045, dy * 0.00045, 0.08);
      }

      if (pressed && brush) {
        let px = pu - brush.u;
        let py = pv - brush.v;
        const L = Math.hypot(px, py);
        const lim = 0.24;
        if (L > 0) {
          const k = lim * (1 - Math.exp(-L / lim)) / L;
          px *= k;
          py *= k;
        }
        brush.px = px;
        brush.py = py;
      }
    }, { passive: true });

    window.addEventListener('touchstart', e => {
      if (e.touches && e.touches[0]) {
        [pu, pv] = toUv(e.touches[0].clientX, e.touches[0].clientY);
        awake = true;
      }
    }, { passive: true });

    window.addEventListener('touchmove', e => {
      if (e.touches && e.touches[0]) {
        [pu, pv] = toUv(e.touches[0].clientX, e.touches[0].clientY);
        awake = true;
      }
    }, { passive: true });

    wrap.addEventListener('pointerdown', e => {
      const [u, v] = toUv(e.clientX, e.clientY);
      if (!solid(u, v)) return;
      awake = true;
      pressed = true;
      downAt = performance.now();
      downU = u;
      downV = v;
      takeHold(u, v);
      try { wrap.setPointerCapture(e.pointerId); } catch (_) {}
      e.preventDefault();
    });

    function release() {
      if (!pressed) return;
      const now = performance.now();
      const L = brush ? Math.hypot(brush.px, brush.py) : 0;
      const held = now - downAt;
      pressed = false;
      brush = null;
      wrap.style.cursor = onHead ? 'grab' : '';

      if (L < 0.03 && held < 380) {
        // Playful tap ripple wave + quick blink
        poke(downU, downV, (downU - 0.5) * 0.4, 0.65, 0.14);
        if (blinkPhase < 0) {
          blinkPhase = 0;
          blinkTimer = now;
        }
      }
    }

    window.addEventListener('pointerup', release);
    window.addEventListener('pointercancel', release);

    document.querySelectorAll('.contact-btn, .contact-pill-btn').forEach(btn => {
      btn.addEventListener('pointerenter', () => {
        contactHover = true;
        poke(0.5, 0.45, 0, -0.35, 0.25);
      });
      btn.addEventListener('pointerleave', () => {
        contactHover = false;
      });
    });

    window.addEventListener('scroll', () => {
      const n = performance.now();
      if (Math.abs(window.scrollY - lastScroll) > 2) {
        scrollUntil = n + 500;
        lastScroll = window.scrollY;
      }
      awake = true;
    }, { passive: true });

    let visible = true;
    new IntersectionObserver(es => { visible = es[0].isIntersecting; }, { threshold: 0 }).observe(canvas);

    new ResizeObserver(() => {
      const r = Math.min(window.devicePixelRatio || 1, 2);
      const b = canvas.getBoundingClientRect();
      if (b.width > 0 && b.height > 0) {
        canvas.width = b.width * r;
        canvas.height = b.height * r;
        gl.viewport(0, 0, canvas.width, canvas.height);
      }
    }).observe(canvas);

    function frame(now) {
      requestAnimationFrame(frame);
      const dt = Math.min(0.04, (now - last) / 1000);
      last = now;
      if (!ready || !visible || !textures) return;

      const f = r => 1 - Math.exp(-dt * r);
      speed *= Math.exp(-dt * 6);
      shake += ((speed > 1.5 ? 1 : 0) - shake) * f(speed > 1.5 ? 1.4 : 0.9);

      if (shake > 0.45 && !reduced) {
        windPhase += dt * 18;
        const gust = Math.sin(windPhase) * 0.08 * shake;
        poke(0.5, 0.22, gust, -0.02 * shake, 0.18);
      }

      // 1) Cursor-tracking eyes target calculation
      const eyeCenterMidX = 0.51;
      const eyeCenterMidY = 422.5 / 1024;
      let targetEyeX = 0;
      let targetEyeY = 0;

      if (pressed && brush) {
        targetEyeX = Math.max(-0.0138, Math.min(0.0138, brush.px * 0.055));
        targetEyeY = Math.max(-0.0052, Math.min(0.0056, brush.py * 0.03));
      } else if (now < scrollUntil) {
        targetEyeX = Math.max(-0.012, Math.min(0.012, (pu - eyeCenterMidX) * 0.032));
        targetEyeY = 0.0052; // Look down when scrolling
      } else if (awake) {
        // High-responsiveness asymptotic clamp so eyeball movement is clearly visible anywhere on viewport
        const dxEye = pu - eyeCenterMidX;
        const dyEye = pv - eyeCenterMidY;
        targetEyeX = 0.0138 * Math.tanh(dxEye * 3.4);
        targetEyeY = 0.0054 * Math.tanh(dyEye * 3.8);
      }

      const eyeEase = f(18);
      eyeShiftX += (targetEyeX - eyeShiftX) * eyeEase;
      eyeShiftY += (targetEyeY - eyeShiftY) * eyeEase;

      // 2) Natural periodic blinking
      if (!reduced) {
        if (blinkPhase >= 0) {
          const elapsed = now - blinkTimer;
          if (elapsed < 95) {
            blinkVal = elapsed / 95; // smooth close
          } else if (elapsed < 225) {
            blinkVal = 1.0 - (elapsed - 95) / 130; // smooth open
          } else {
            blinkVal = 0;
            blinkPhase = -1;
            nextBlink = now + 2600 + Math.random() * 3400;
          }
        } else if (now > nextBlink) {
          blinkPhase = 0;
          blinkTimer = now;
        }
      }

      // 3) 3D head lean toward cursor / pull / scroll
      const scrollTiltY = now < scrollUntil ? 0.014 : 0;
      const contactLeanY = contactHover ? -0.008 : 0;
      const tx = (pressed && brush ? brush.px * 0.16 : awake ? (pu - 0.5) * 0.016 : 0) + Math.sin(now * 0.0009) * 0.0018;
      const ty = (pressed && brush ? brush.py * 0.16 : awake ? (pv - 0.44) * 0.010 : 0) + scrollTiltY + contactLeanY + Math.sin(now * 0.0013) * 0.0024;

      lvX += ((tx - leanX) * 70 - lvX * 8) * dt;
      lvY += ((ty - leanY) * 70 - lvY * 8) * dt;
      leanX += lvX * dt;
      leanY += lvY * dt;

      const breathScale = reduced ? 1.0 : 1.0 + Math.sin(now * 0.0022) * 0.006;
      const targetGlow = contactHover ? 0.08 : onHead ? 0.025 : 0.0;
      glowVal += (targetGlow - glowVal) * f(8);

      // 4) Fixed-timestep 1/240s soft-sheet wave simulation
      simLeft += dt;
      let steps = 0;
      while (simLeft >= H && steps < 9) {
        step(H);
        simLeft -= H;
        steps++;
      }
      if (steps === 9) simLeft = 0;

      for (let j = 0; j < M; j++) {
        for (let i = 0; i < M; i++) {
          const k = j * M + i;
          const edge = i === 0 || j === 0 || i === N || j === N;
          sx[k] = edge ? ux[k] : (ux[k] * 4 + ux[k - 1] + ux[k + 1] + ux[k - M] + ux[k + M]) / 8;
          sy[k] = edge ? uy[k] : (uy[k] * 4 + uy[k - 1] + uy[k + 1] + uy[k - M] + uy[k + M]) / 8;
        }
      }
      untangle();

      for (let k = 0, o = 0; k < count; k++) {
        dyn[o++] = sx[k];
        dyn[o++] = sy[k];
        const r = k % M, c = k / M | 0;
        let shVal = 1.0;
        if (r > 0 && r < N && c > 0 && c < N) {
          shVal = Math.max(0.84, Math.min(1.18, 1.0 - ((sx[k + 1] - sx[k - 1]) + (sy[k + M] - sy[k - M])) * 1.9));
        }
        dyn[o++] = shVal;
      }

      gl.bindBuffer(gl.ARRAY_BUFFER, dynBuf);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, dyn);

      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, textures.faceTex);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, textures.eyeTex);
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, textures.irisTex);

      gl.uniform2f(U.lean, leanX, leanY);
      gl.uniform2f(U.eyeShift, eyeShiftX, eyeShiftY);
      gl.uniform1f(U.blink, blinkVal);
      gl.uniform1f(U.breath, breathScale);
      gl.uniform1f(U.glow, glowVal);
      gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0);
    }

    const img = new Image();
    img.onload = () => {
      textures = prepareEyeTextures(img);
      hitMap(img);
      if (fallback) fallback.style.visibility = 'hidden';
      ready = true;
      last = performance.now();
      requestAnimationFrame(frame);
    };
    img.src = 'assets/images/cherian_living_square.png?v=3.8';
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      initHeroParticles();
      initLivingPortrait();
      initMarquee();
    });
  } else {
    initHeroParticles();
    initLivingPortrait();
    initMarquee();
  }
})();
