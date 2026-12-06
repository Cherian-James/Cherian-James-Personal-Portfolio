/**
 * CHERIAN JAMES - 3D INTERACTIVE LIVING PORTRAIT & MARQUEE ENGINE
 * WebGL soft-sheet physics with 1/240s damped wave equation, untangle mesh constraints,
 * dynamic directional lighting, cursor-driven leaning, dough-like stretch, tap bounce,
 * wind-gust shake ripples, and scroll-driven dual-row marquee.
 */

(function () {
  'use strict';

  // =========================================================================
  // 1. MARQUEE SECTION CONTROLLER (Dual Row Horizontal Scroll)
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

        // Wrap drift nicely so rows never run off forever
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
  // 2. 3D LIVING PORTRAIT WEBGL SOFT-SHEET ENGINE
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

    // Shaders: Soft-sheet displacement + 3D lean + breathing + directional light shading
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
      uniform sampler2D faceA;
      uniform float glow;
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
      breath: gl.getUniformLocation(pr, 'breath'),
      glow: gl.getUniformLocation(pr, 'glow')
    };
    gl.uniform1f(U.over_, OVER);
    gl.uniform1i(U.faceA, 0);

    // Build 72x72 Mesh Grid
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

    // Brush grab & stretch + anti-fold constraint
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

    // Texture upload & hit map
    let baseTex = null;
    let alphaMap = null;
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);

    function hitMap(img) {
      const a = document.createElement('canvas');
      a.width = a.height = 128;
      const ac = a.getContext('2d', { willReadFrequently: true });
      ac.drawImage(img, 0, 0, 128, 128);
      alphaMap = ac.getImageData(0, 0, 128, 128).data;
    }

    function uploadTexture(img) {
      const t = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      baseTex = t;
    }

    // State
    let ready = false, last = performance.now();
    let pu = 0.5, pv = 0.45, onHead = false, awake = false, pressed = false;
    let downAt = 0, downU = 0, downV = 0, lastX = 0, lastY = 0;
    let speed = 0, shake = 0, leanX = 0, leanY = 0, lvX = 0, lvY = 0;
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
        // Playful tap ripple wave
        poke(downU, downV, (downU - 0.5) * 0.4, 0.65, 0.14);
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
      if (!ready || !visible) return;

      const f = r => 1 - Math.exp(-dt * r);
      speed *= Math.exp(-dt * 6);
      shake += ((speed > 1.5 ? 1 : 0) - shake) * f(speed > 1.5 ? 1.4 : 0.9);

      // Fast cursor shake creates a wind-blown hair ripple wave across the top of the head
      if (shake > 0.45 && !reduced) {
        windPhase += dt * 18;
        const gust = Math.sin(windPhase) * 0.08 * shake;
        poke(0.5, 0.22, gust, -0.02 * shake, 0.18);
      }

      // 3D lean toward cursor / pull / scroll
      const scrollTiltY = now < scrollUntil ? 0.015 : 0;
      const contactLeanY = contactHover ? -0.008 : 0;
      const tx = (pressed && brush ? brush.px * 0.16 : awake ? (pu - 0.5) * 0.016 : 0) + Math.sin(now * 0.0009) * 0.0018;
      const ty = (pressed && brush ? brush.py * 0.16 : awake ? (pv - 0.46) * 0.010 : 0) + scrollTiltY + contactLeanY + Math.sin(now * 0.0013) * 0.0024;

      lvX += ((tx - leanX) * 70 - lvX * 8) * dt;
      lvY += ((ty - leanY) * 70 - lvY * 8) * dt;
      leanX += lvX * dt;
      leanY += lvY * dt;

      // Subtle living breathing scale & hover highlight
      const breathScale = reduced ? 1.0 : 1.0 + Math.sin(now * 0.0022) * 0.006;
      const targetGlow = contactHover ? 0.08 : onHead ? 0.025 : 0.0;
      glowVal += (targetGlow - glowVal) * f(8);

      // 1/240s Fixed-Timestep Soft-Sheet Physics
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
      gl.bindTexture(gl.TEXTURE_2D, baseTex);
      gl.uniform2f(U.lean, leanX, leanY);
      gl.uniform1f(U.breath, breathScale);
      gl.uniform1f(U.glow, glowVal);
      gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0);
    }

    // Load Cherian's transparent square portrait
    const img = new Image();
    img.onload = () => {
      uploadTexture(img);
      hitMap(img);
      if (fallback) fallback.style.visibility = 'hidden';
      ready = true;
      last = performance.now();
      requestAnimationFrame(frame);
    };
    img.src = 'assets/images/cherian_living_square.png?v=3.1';
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      initLivingPortrait();
      initMarquee();
    });
  } else {
    initLivingPortrait();
    initMarquee();
  }
})();
