/**
 * CHERIAN JAMES - 3D LIVING PORTRAIT (CURSOR EYEBALL TRACKING), 3D PARTICLES & VIDEO MARQUEE ENGINE
 * 1. Background 3D Particle System (#heroParticlesCanvas): Depth-projected bokeh orbs & glowing
 *    motes reacting with cursor parallax.
 * 2. 3D Character Eyeball Tracking (#faceGl): WebGL fragment shader rendering the stylized 3D
 *    portrait rock-steady while ONLY both eyeballs track the cursor/touch direction seamlessly,
 *    with natural periodic blinks.
 * 3. Marquee Showcase (#marqueeShowcase): Dual-row horizontal scroll-driven clickable work gallery.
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

  // =========================================================================
  // 3. 3D CHARACTER EYEBALL TRACKING ENGINE (ONLY EYEBALLS MOVE TOWARD CURSOR)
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

    // Eye anchor coordinates calibrated for cherian_living_square.png (1024x1024 v4)
    const EYE_L_CX = 451.0, EYE_L_CY = 421.5;
    const EYE_R_CX = 590.5, EYE_R_CY = 421.5;
    const IRIS_R = 14.3;
    const ATLAS_HALF = 22.0;

    // Simple quad spanning 0..1 portrait UV centered in OVER coordinate space (100% still head)
    const VS = `attribute vec2 aPos;
      varying vec2 vUv;
      uniform float overS;
      void main() {
        vUv = aPos;
        gl_Position = vec4(vec2(aPos.x - 0.5, 0.5 - aPos.y) * 2.0 / overS, 0.0, 1.0);
      }`;

    const FS = `precision highp float;
      varying vec2 vUv;
      uniform sampler2D faceA, eyeData, irisTex;
      uniform vec2 eyeShift;
      uniform float blink;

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

        // Only pixels strictly inside the open eyeball sockets update with shifted irises + blinking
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
            // Soft ambient upper-eyelid shadow over top of iris
            float lidShade = mix(0.80, 1.0, smoothstep(413.0 / 1024.0, 421.5 / 1024.0, vUv.y));
            eyeCol = mix(eyeCol, irisSample.rgb * lidShade, irisSample.a);
          }

          // Natural quick upper-eyelid blink
          if (blink > 0.005) {
            float topY = 412.5 / 1024.0;
            float botY = 433.5 / 1024.0;
            float lidY = mix(topY, botY + 0.003, blink);
            float lidCover = 1.0 - smoothstep(lidY - 0.0025, lidY + 0.001, vUv.y);
            float lashEdge = smoothstep(lidY - 0.0045, lidY - 0.0015, vUv.y) *
                             (1.0 - smoothstep(lidY - 0.0015, lidY + 0.0012, vUv.y));
            vec3 lidSkin = mix(vec3(0.56, 0.34, 0.22), vec3(0.09, 0.04, 0.02), lashEdge);
            eyeCol = mix(eyeCol, lidSkin, lidCover);
          }

          c.rgb = mix(c.rgb, eyeCol * c.a, eyePlate.a);
        }

        gl_FragColor = c;
      }`;

    const compile = (type, src) => {
      const o = gl.createShader(type);
      gl.shaderSource(o, src);
      gl.compileShader(o);
      if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) {
        console.error('WebGL shader error:', gl.getShaderInfoLog(o));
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
      faceA: gl.getUniformLocation(pr, 'faceA'),
      eyeData: gl.getUniformLocation(pr, 'eyeData'),
      irisTex: gl.getUniformLocation(pr, 'irisTex'),
      eyeShift: gl.getUniformLocation(pr, 'eyeShift'),
      blink: gl.getUniformLocation(pr, 'blink')
    };
    gl.uniform1f(U.over_, OVER);
    gl.uniform1i(U.faceA, 0);
    gl.uniform1i(U.eyeData, 1);
    gl.uniform1i(U.irisTex, 2);

    // Static full portrait quad (0..1 UV space)
    const quadVerts = new Float32Array([
      0, 0,
      0, 1,
      1, 0,
      1, 1
    ]);
    const quadBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
    gl.bufferData(gl.ARRAY_BUFFER, quadVerts, gl.STATIC_DRAW);
    const aPos = gl.getAttribLocation(pr, 'aPos');
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(0, 0, 0, 0);

    // Build exact sclera socket plate + intact circular 3D iris atlas
    function prepareEyeTextures(img) {
      const srcCanvas = document.createElement('canvas');
      srcCanvas.width = 1024;
      srcCanvas.height = 1024;
      const srcCtx = srcCanvas.getContext('2d', { willReadFrequently: true });
      srcCtx.drawImage(img, 0, 0, 1024, 1024);
      const srcD = srcCtx.getImageData(0, 0, 1024, 1024).data;

      // 1) Draw exact smooth eye socket almond masks onto maskCanvas
      const maskCanvas = document.createElement('canvas');
      maskCanvas.width = 1024;
      maskCanvas.height = 1024;
      const mCtx = maskCanvas.getContext('2d', { willReadFrequently: true });
      mCtx.clearRect(0, 0, 1024, 1024);
      mCtx.fillStyle = '#ffffff';

      // Left Eye Socket interior (exact inner eyelid contour)
      mCtx.beginPath();
      mCtx.moveTo(420, 422.5);
      mCtx.bezierCurveTo(432, 410.8, 464, 410.8, 474, 424);
      mCtx.bezierCurveTo(463, 435.0, 433, 435.0, 420, 422.5);
      mCtx.closePath();
      mCtx.fill();

      // Right Eye Socket interior (exact inner eyelid contour)
      mCtx.beginPath();
      mCtx.moveTo(568, 424);
      mCtx.bezierCurveTo(578, 410.8, 610, 410.8, 622, 422.5);
      mCtx.bezierCurveTo(610, 435.0, 579, 435.0, 568, 424);
      mCtx.closePath();
      mCtx.fill();

      const maskD = mCtx.getImageData(0, 0, 1024, 1024).data;

      const eyeData = new Uint8ClampedArray(1024 * 1024 * 4);
      const boxes = [
        { x0: 416, x1: 480, y0: 408, y1: 440, cx: EYE_L_CX, cy: EYE_L_CY },
        { x0: 562, x1: 628, y0: 408, y1: 440, cx: EYE_R_CX, cy: EYE_R_CY }
      ];

      for (const box of boxes) {
        for (let y = box.y0; y <= box.y1; y++) {
          let leftSample = null;
          let rightSample = null;

          for (let x = box.x0; x <= box.x1; x++) {
            const p = (y * 1024 + x) * 4;
            if (maskD[p + 3] < 128) continue;
            const dx = x - box.cx;
            const dy = y - box.cy;
            const dist = Math.hypot(dx, dy);
            const r = srcD[p], g = srcD[p + 1], b = srcD[p + 2];
            const lum = (r + g + b) / 3;
            if (dist > IRIS_R + 1.5 && lum > 100) {
              if (dx < 0) leftSample = [r, g, b];
              else if (!rightSample) rightSample = [r, g, b];
            }
          }

          const vertT = Math.max(0, Math.min(1, (y - 413) / 19));
          const shade = 0.74 + 0.26 * Math.sin(vertT * Math.PI * 0.85);
          const fallbackL = [Math.round(182 * shade), Math.round(166 * shade), Math.round(158 * shade)];
          const fallbackR = [Math.round(198 * shade), Math.round(182 * shade), Math.round(172 * shade)];
          const cL = leftSample || rightSample || fallbackL;
          const cR = rightSample || leftSample || fallbackR;

          for (let x = box.x0; x <= box.x1; x++) {
            const idx4 = (y * 1024 + x) * 4;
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

            if (dist > IRIS_R + 1.5 && lum > 95) {
              eyeData[idx4]     = r0;
              eyeData[idx4 + 1] = g0;
              eyeData[idx4 + 2] = b0;
            } else {
              const span = (box.cx + IRIS_R + 1.5) - (box.cx - IRIS_R - 1.5);
              const t = Math.max(0, Math.min(1, (x - (box.cx - IRIS_R - 1.5)) / span));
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

            // Project extreme top/bottom samples onto unobstructed mid ring so no lash shadow copies onto moving iris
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

            const alpha = d <= IRIS_R - 1.2 ? 255 : Math.max(0, Math.min(255, Math.round(255 * (1 - (d - (IRIS_R - 1.2)) / 1.8))));
            aD[outI + 3] = alpha;
          }
        }
      }
      aCtx.putImageData(atlasImg, 0, 0);

      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      const faceTex = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, faceTex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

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
    let ready = false;
    let last = performance.now();

    // Pointer screen coordinates (null until user moves mouse/touch)
    let clientX = window.innerWidth * 0.5;
    let clientY = window.innerHeight * 0.42;
    let hasPointer = false;

    let eyeShiftX = 0;
    let eyeShiftY = 0;
    let blinkVal = 0;
    let blinkPhase = -1;
    let blinkTimer = 0;
    let nextBlink = performance.now() + 2400;

    function updatePointer(x, y) {
      clientX = x;
      clientY = y;
      hasPointer = true;
    }

    window.addEventListener('mousemove', e => updatePointer(e.clientX, e.clientY), { passive: true });
    window.addEventListener('pointermove', e => updatePointer(e.clientX, e.clientY), { passive: true });
    window.addEventListener('touchstart', e => {
      if (e.touches && e.touches[0]) updatePointer(e.touches[0].clientX, e.touches[0].clientY);
    }, { passive: true });
    window.addEventListener('touchmove', e => {
      if (e.touches && e.touches[0]) updatePointer(e.touches[0].clientX, e.touches[0].clientY);
    }, { passive: true });

    let visible = true;
    new IntersectionObserver(es => { visible = es[0].isIntersecting; }, { threshold: 0 }).observe(canvas);

    function syncCanvasSize() {
      const r = Math.min(window.devicePixelRatio || 1, 2);
      const b = canvas.getBoundingClientRect();
      if (b.width > 0 && b.height > 0) {
        canvas.width = Math.round(b.width * r);
        canvas.height = Math.round(b.height * r);
        gl.viewport(0, 0, canvas.width, canvas.height);
      }
    }
    new ResizeObserver(syncCanvasSize).observe(canvas);
    syncCanvasSize();

    function frame(now) {
      requestAnimationFrame(frame);
      const dt = Math.min(0.04, (now - last) / 1000);
      last = now;
      if (!ready || !visible || !textures) return;

      // Calculate cursor offset directly relative to the eyes' actual screen position
      let targetEyeX = 0;
      let targetEyeY = 0;

      if (hasPointer) {
        const wRect = wrap.getBoundingClientRect();
        const eyeScreenX = wRect.left + wRect.width * (520.0 / 1024.0);
        const eyeScreenY = wRect.top + wRect.height * (421.5 / 1024.0);
        const dxPx = clientX - eyeScreenX;
        const dyPx = clientY - eyeScreenY;

        // Crisp angular eyeball travel across full visible sclera (reachable well inside screen bounds)
        targetEyeX = 0.0155 * Math.tanh(dxPx / 135.0);
        targetEyeY = 0.0062 * Math.tanh(dyPx / 105.0);
      }

      const eyeEase = 1 - Math.exp(-dt * 18);
      eyeShiftX += (targetEyeX - eyeShiftX) * eyeEase;
      eyeShiftY += (targetEyeY - eyeShiftY) * eyeEase;

      // Periodic natural blink
      if (!reduced) {
        if (blinkPhase >= 0) {
          const elapsed = now - blinkTimer;
          if (elapsed < 90) {
            blinkVal = elapsed / 90;
          } else if (elapsed < 220) {
            blinkVal = 1.0 - (elapsed - 90) / 130;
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

      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, textures.faceTex);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, textures.eyeTex);
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, textures.irisTex);

      gl.uniform2f(U.eyeShift, eyeShiftX, eyeShiftY);
      gl.uniform1f(U.blink, blinkVal);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }

    const img = new Image();
    img.onload = () => {
      syncCanvasSize();
      textures = prepareEyeTextures(img);
      if (fallback) fallback.style.visibility = 'hidden';
      ready = true;
      last = performance.now();
      requestAnimationFrame(frame);
    };
    img.src = 'assets/images/cherian_living_square.png?v=3.9';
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
