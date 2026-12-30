/**
 * Raw WebGL Curved Media-Plane Engine
 * Synchronizes subdivided quad planes to semantic DOM <img data-gl-media> bounding boxes.
 * Applies velocity-driven barrel/perspective curvature and inner parallax with idle sleep.
 */
(function () {
  'use strict';

  const VERT_SRC = `
    attribute vec2 aPos;
    attribute vec2 aUv;

    uniform vec2 uViewport;
    uniform vec4 uRect;       // x, y, w, h in CSS px (top-left origin)
    uniform float uVelX;
    uniform float uVelY;
    uniform float uBendMode;  // 0: strip X-skew/bow, 1: case Y-barrel, 2: subtle preview

    varying vec2 vUv;

    void main() {
      vUv = aUv;

      // Normalized local coord [-0.5, 0.5]
      vec2 local = aPos;

      float px = uRect.x + (local.x + 0.5) * uRect.z;
      float py = uRect.y + (local.y + 0.5) * uRect.w;

      if (uBendMode < 0.5) {
        // Home infinite horizontal strip: subtle shear + vertical edge bow
        float bow = (0.25 - local.y * local.y) * 4.0;
        px += uVelX * bow * 0.28;
        py += uVelX * (local.x * 0.08);
      } else if (uBendMode < 1.5) {
        // Case study vertical scroll planes: subtle perspective/barrel bend
        float cx = (0.25 - local.x * local.x) * 4.0;
        float sideTilt = local.x * (uVelY * 0.14);
        py -= uVelY * cx * 0.36;
        px += sideTilt * local.y * 0.18;
        py += (local.x * uVelY * 0.22);
      } else {
        // Works preview center stage: gentle vertical curvature
        float bow = (0.25 - local.x * local.x) * 4.0;
        py -= uVelY * bow * 0.24;
      }

      // Convert top-left CSS px to clip space [-1, 1]
      float clipX = (px / uViewport.x) * 2.0 - 1.0;
      float clipY = 1.0 - (py / uViewport.y) * 2.0;

      gl_Position = vec4(clipX, clipY, 0.0, 1.0);
    }
  `;

  const FRAG_SRC = `
    precision mediump float;

    varying vec2 vUv;

    uniform sampler2D uTex;
    uniform float uImageAspect;
    uniform float uPlaneAspect;
    uniform float uParallaxX;
    uniform float uHover;
    uniform float uAlpha;

    void main() {
      vec2 uv = vUv;

      // Subtle hover zoom (1.0 -> 1.055)
      float zoom = 1.0 + uHover * 0.055;
      uv = (uv - 0.5) / zoom + 0.5;

      // object-fit: cover aspect mapping
      vec2 scale = vec2(1.0, 1.0);
      if (uPlaneAspect > uImageAspect) {
        scale.y = uImageAspect / uPlaneAspect;
      } else {
        scale.x = uPlaneAspect / uImageAspect;
      }
      uv = (uv - 0.5) * scale + 0.5;

      // Gentle inner parallax clamped to safe border
      uv.x = clamp(uv.x + uParallaxX * 0.035, 0.002, 0.998);
      uv.y = clamp(uv.y, 0.002, 0.998);

      vec4 tex = texture2D(uTex, uv);
      gl_FragColor = vec4(tex.rgb, tex.a * uAlpha);
    }
  `;

  function compileShader(gl, type, source) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      gl.deleteShader(shader);
      return null;
    }
    return shader;
  }

  function createPlaneMesh(segX, segY) {
    const positions = [];
    const uvs = [];
    const indices = [];

    for (let y = 0; y <= segY; y++) {
      const v = y / segY;
      for (let x = 0; x <= segX; x++) {
        const u = x / segX;
        positions.push(u - 0.5, v - 0.5);
        uvs.push(u, v);
      }
    }

    const row = segX + 1;
    for (let y = 0; y < segY; y++) {
      for (let x = 0; x < segX; x++) {
        const a = y * row + x;
        const b = a + 1;
        const c = a + row;
        const d = c + 1;
        indices.push(a, c, b, b, c, d);
      }
    }

    return {
      positions: new Float32Array(positions),
      uvs: new Float32Array(uvs),
      indices: new Uint16Array(indices),
      count: indices.length
    };
  }

  function createStage(canvas) {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!canvas || reducedMotion) {
      return {
        supported: false,
        wake() {},
        renderNow() {},
        setVelocity() {},
        refreshTargets() {},
        dispose() {}
      };
    }

    const gl = canvas.getContext('webgl', {
      alpha: true,
      antialias: true,
      premultipliedAlpha: true,
      powerPreference: 'high-performance'
    });

    if (!gl) {
      return {
        supported: false,
        wake() {},
        renderNow() {},
        setVelocity() {},
        refreshTargets() {},
        dispose() {}
      };
    }

    const vs = compileShader(gl, gl.VERTEX_SHADER, VERT_SRC);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAG_SRC);
    const program = gl.createProgram();
    if (!vs || !fs || !program) {
      return {
        supported: false,
        wake() {},
        renderNow() {},
        setVelocity() {},
        refreshTargets() {},
        dispose() {}
      };
    }

    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      return {
        supported: false,
        wake() {},
        renderNow() {},
        setVelocity() {},
        refreshTargets() {},
        dispose() {}
      };
    }

    gl.useProgram(program);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

    const mesh = createPlaneMesh(24, 16);

    const posBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
    gl.bufferData(gl.ARRAY_BUFFER, mesh.positions, gl.STATIC_DRAW);
    const aPos = gl.getAttribLocation(program, 'aPos');
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    const uvBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, uvBuf);
    gl.bufferData(gl.ARRAY_BUFFER, mesh.uvs, gl.STATIC_DRAW);
    const aUv = gl.getAttribLocation(program, 'aUv');
    gl.enableVertexAttribArray(aUv);
    gl.vertexAttribPointer(aUv, 2, gl.FLOAT, false, 0, 0);

    const idxBuf = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuf);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.indices, gl.STATIC_DRAW);

    const uniforms = {
      viewport: gl.getUniformLocation(program, 'uViewport'),
      rect: gl.getUniformLocation(program, 'uRect'),
      velX: gl.getUniformLocation(program, 'uVelX'),
      velY: gl.getUniformLocation(program, 'uVelY'),
      bendMode: gl.getUniformLocation(program, 'uBendMode'),
      tex: gl.getUniformLocation(program, 'uTex'),
      imageAspect: gl.getUniformLocation(program, 'uImageAspect'),
      planeAspect: gl.getUniformLocation(program, 'uPlaneAspect'),
      parallaxX: gl.getUniformLocation(program, 'uParallaxX'),
      hover: gl.getUniformLocation(program, 'uHover'),
      alpha: gl.getUniformLocation(program, 'uAlpha')
    };

    const textureCache = new Map(); // src -> { tex, aspect, failed }
    const hoverMap = new WeakMap(); // img -> current smoothed hover
    let targets = [];
    let vw = window.innerWidth;
    let vh = window.innerHeight;
    let rafId = 0;
    let disposed = false;
    let lastActiveTime = performance.now();

    // Velocity state (smoothed inside rAF, zero per-frame object allocs)
    let targetVelX = 0;
    let targetVelY = 0;
    let curVelX = 0;
    let curVelY = 0;

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      vw = window.innerWidth;
      vh = window.innerHeight;
      canvas.width = Math.max(1, Math.floor(vw * dpr));
      canvas.height = Math.max(1, Math.floor(vh * dpr));
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.useProgram(program);
      gl.uniform2f(uniforms.viewport, vw, vh);
      wake();
    }

    function ensureTexture(img) {
      const src = img.currentSrc || img.getAttribute('src');
      if (!src) return null;
      const existing = textureCache.get(src);
      if (existing) return existing.failed ? null : existing;
      if (!img.complete || img.naturalWidth === 0) return null;

      try {
        const tex = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);

        const entry = { tex, aspect: img.naturalWidth / img.naturalHeight, failed: false };
        textureCache.set(src, entry);
        return entry;
      } catch (_err) {
        textureCache.set(src, { tex: null, aspect: 1, failed: true });
        return null;
      }
    }

    function refreshTargets() {
      for (let i = 0; i < targets.length; i++) {
        targets[i].classList.remove('gl-synced');
      }
      const activeView = document.querySelector('.view.is-active');
      targets = activeView ? Array.from(activeView.querySelectorAll('img[data-gl-media]')) : [];
      wake();
    }

    function setVelocity(vx, vy) {
      targetVelX = Math.max(-90, Math.min(90, vx));
      targetVelY = Math.max(-90, Math.min(90, vy));
      if (Math.abs(vx) > 0.05 || Math.abs(vy) > 0.05) {
        wake();
      }
    }

    function render(now) {
      rafId = 0;
      if (disposed || document.hidden) return;

      curVelX += (targetVelX - curVelX) * 0.16;
      curVelY += (targetVelY - curVelY) * 0.16;
      targetVelX *= 0.88;
      targetVelY *= 0.88;

      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(program);
      gl.uniform1f(uniforms.velX, curVelX);
      gl.uniform1f(uniforms.velY, curVelY);
      gl.activeTexture(gl.TEXTURE0);
      gl.uniform1i(uniforms.tex, 0);

      let anyAnimating = Math.abs(curVelX) > 0.06 || Math.abs(curVelY) > 0.06;

      for (let i = 0; i < targets.length; i++) {
        const img = targets[i];
        const rect = img.getBoundingClientRect();
        const isVisible =
          rect.width > 2 &&
          rect.height > 2 &&
          rect.bottom > -60 &&
          rect.top < vh + 60 &&
          rect.right > -60 &&
          rect.left < vw + 60;

        if (!isVisible) {
          if (img.classList.contains('gl-synced')) img.classList.remove('gl-synced');
          continue;
        }

        const entry = ensureTexture(img);
        if (!entry || !entry.tex) {
          anyAnimating = true; // retry after image loads
          continue;
        }

        // Works preview inactive slides skip rendering
        const isPreviewSlide = img.classList.contains('works-preview-img');
        if (isPreviewSlide && !img.classList.contains('is-active')) {
          img.classList.remove('gl-synced');
          continue;
        }

        const modeStr = img.getAttribute('data-gl-mode') || 'case';
        const bendMode = modeStr === 'strip' ? 0.0 : modeStr === 'preview' ? 2.0 : 1.0;

        const isHovered = img.closest('.strip-card:hover, .works-preview-btn:hover') ? 1.0 : 0.0;
        const prevHover = hoverMap.get(img) || 0.0;
        const curHover = prevHover + (isHovered - prevHover) * 0.14;
        hoverMap.set(img, curHover);
        if (Math.abs(isHovered - curHover) > 0.005) anyAnimating = true;

        const centerNorm = (rect.left + rect.width * 0.5) / vw - 0.5;
        const parallaxX = bendMode === 0.0 ? centerNorm : 0.0;

        gl.bindTexture(gl.TEXTURE_2D, entry.tex);
        gl.uniform4f(uniforms.rect, rect.left, rect.top, rect.width, rect.height);
        gl.uniform1f(uniforms.bendMode, bendMode);
        gl.uniform1f(uniforms.imageAspect, entry.aspect);
        gl.uniform1f(uniforms.planeAspect, rect.width / rect.height);
        gl.uniform1f(uniforms.parallaxX, parallaxX);
        gl.uniform1f(uniforms.hover, curHover);
        gl.uniform1f(uniforms.alpha, 1.0);

        gl.drawElements(gl.TRIANGLES, mesh.count, gl.UNSIGNED_SHORT, 0);

        if (!img.classList.contains('gl-synced')) {
          img.classList.add('gl-synced');
        }
      }

      if (anyAnimating) {
        lastActiveTime = now;
        rafId = requestAnimationFrame(render);
      } else if (now - lastActiveTime < 650) {
        rafId = requestAnimationFrame(render);
      }
    }

    function renderNow() {
      if (disposed || document.hidden) return;
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      render(performance.now());
    }

    function wake() {
      if (disposed || document.hidden) return;
      lastActiveTime = performance.now();
      if (!rafId) {
        rafId = requestAnimationFrame(render);
      }
    }

    function onVisibilityChange() {
      if (!document.hidden) wake();
    }

    function dispose() {
      disposed = true;
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      for (let i = 0; i < targets.length; i++) {
        targets[i].classList.remove('gl-synced');
      }
      textureCache.forEach((entry) => {
        if (entry.tex) gl.deleteTexture(entry.tex);
      });
      textureCache.clear();
      gl.deleteBuffer(posBuf);
      gl.deleteBuffer(uvBuf);
      gl.deleteBuffer(idxBuf);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    }

    window.addEventListener('resize', resize, { passive: true });
    document.addEventListener('visibilitychange', onVisibilityChange);
    resize();

    return {
      supported: true,
      wake,
      renderNow,
      setVelocity,
      refreshTargets,
      dispose
    };
  }

  window.WebGLStage = { createStage };
})();
