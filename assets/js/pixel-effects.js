(() => {
  'use strict';

  const root = document.documentElement;
  const hosts = [...document.querySelectorAll('[data-pixel-effect]')];
  const toggles = [...document.querySelectorAll('[data-motion-toggle]')];
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  const pointerInput = matchMedia('(pointer: fine)');
  const motionKey = 'shiki-motion';
  const compactQuality = (navigator.hardwareConcurrency ?? 8) <= 4
    || (navigator.deviceMemory ?? 8) <= 4;
  const quality = compactQuality
    ? { density: 0.78, pixelRatio: 1.2, area: 800000, gpuFps: 23, canvasFps: 16 }
    : { density: 1, pixelRatio: 1.6, area: 1250000, gpuFps: 28, canvasFps: 19 };
  const tau = Math.PI * 2;
  const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

  if (!hosts.length && !toggles.length) return;

  const clamp = (value, min = 0, max = 1) => Math.max(min, Math.min(max, value));
  const smooth = (min, max, value) => {
    const step = clamp((value - min) / (max - min));
    return step * step * (3 - 2 * step);
  };
  const random = (x, y) => {
    const value = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
    return value - Math.floor(value);
  };

  const palettes = {
    violet: { dark: [[139, 77, 247], [224, 194, 255]], light: [[92, 40, 198], [127, 76, 233]] },
    periwinkle: { dark: [[113, 126, 241], [208, 218, 255]], light: [[66, 75, 179], [114, 129, 222]] },
  };

  // All scenes emit the same screen-space points for both rendering paths.
  function point(surface, x, y, size, alpha) {
    if (alpha < 0.008 || x < -4 || x > surface.width + 4 || y < -4 || y > surface.height + 4) return;

    const offset = surface.count * 4;
    surface.points[offset] = Math.round(x);
    surface.points[offset + 1] = Math.round(y);
    surface.points[offset + 2] = size;
    surface.points[offset + 3] = clamp(alpha);
    surface.count += 1;
  }

  function terrain(surface, time, input, mode) {
    const { width, height } = surface;
    const hero = mode === 'hero';
    const error = mode === 'error';
    const columns = Math.round(clamp(width / (hero ? 10 : 12), 56, 142) * quality.density);
    const rows = Math.round((hero ? 49 : 28) * quality.density);
    const phase = time * (hero ? 0.52 : 0.28) + input.scroll * 0.7;
    const cursor = input.x * 0.18;
    const base = hero ? 0.17 : error ? 0.44 : 0.33;

    for (let row = 0; row < rows; row += 1) {
      const depth = row / (rows - 1);
      const spread = 0.28 + depth * 0.87;
      const rise = depth ** 1.48;
      const distanceFade = smooth(0.02, 0.25, depth);
      for (let column = 0; column <= columns; column += 1) {
        const axis = column / columns * 2 - 1;
        const across = axis * spread;
        const crest = Math.sin(axis * 5.2 - depth * 7.1 + phase);
        const crossing = Math.cos(axis * 8.7 + depth * 6.3 - phase * 0.79);
        const ripple = Math.sin(Math.hypot((axis + 0.34 - cursor) * 1.1, depth - 0.63) * 13.4 - phase);
        const lift = crest * 0.43 + crossing * 0.19 + ripple * 0.38;
        const outer = 1 - smooth(0.68, 1.04, Math.abs(across));
        const x = width * (0.5 + across * 0.54 + cursor * depth * 0.12);
        const elevation = (0.035 + depth * 0.24) * lift;
        const y = height * (base + rise * (hero ? 0.93 : 0.65) + elevation + input.y * 0.035 * depth);
        const highlight = smooth(-0.36, 0.81, crest * 0.54 + ripple * 0.46);
        const band = 0.76 + 0.24 * Math.sin(depth * 33 + axis * 2.2);
        const broken = error && (Math.abs(axis - depth * 0.4) < 0.14 || random(column, row) < 0.18);
        if (broken) continue;

        const strength = (0.26 + highlight * 0.69) * distanceFade * outer * band;
        point(surface, x, y, 0.74 + depth * (hero ? 2.35 : 1.47), strength * (hero ? 1 : error ? 0.54 : 0.57));
      }
    }
  }

  function field(surface, time, input, quiet) {
    const { width, height } = surface;
    const spacing = Math.max(quiet ? 22 : 16, Math.sqrt(width * height / 6200)) / quality.density;
    const focusX = width * (0.52 + input.x * 0.23);
    const focusY = height * (0.48 + input.y * 0.22);
    const maxDistance = Math.max(width, height);

    for (let y = spacing * 0.5; y < height; y += spacing) {
      for (let x = spacing * 0.5; x < width; x += spacing) {
        const u = x / width;
        const v = y / height;
        const lens = Math.hypot(x - focusX, (y - focusY) * 1.45) / maxDistance;
        const phase = lens * 30 - time * 0.62 - input.scroll * 1.3;
        const interference = Math.sin(phase + u * 11) * Math.cos(u * 11 + v * 5 + time * 0.26);
        const envelope = (1 - smooth(0.1, 0.8, lens)) * smooth(0.01, 0.26, v) * smooth(0, 0.24, 1 - v);
        const gain = quiet ? 0.12 : 0.21;
        const alpha = (0.25 + smooth(-0.2, 0.93, interference) * 0.75) * envelope * gain;
        point(surface, x, y, 0.9 + Math.max(0, interference) * 0.55, alpha);
      }
    }
  }

  function transmute(surface, time, input, progress) {
    const { width, height } = surface;
    const radius = Math.min(width * 0.37, height * 0.42);
    const burst = Math.sin(progress ** 0.72 * Math.PI) ** 1.65;
    const angle = -0.29 + burst * (0.14 + Math.sin(time * 0.7) * 0.06);
    const sinAngle = Math.sin(angle);
    const cosAngle = Math.cos(angle);
    const centerX = width * 0.5;
    const centerY = height * 0.53;

    for (let face = 0; face < 3; face += 1) {
      for (let row = 0; row <= 23; row += 1) {
        const v = row / 23 - 0.5;
        for (let column = 0; column <= 27; column += 1) {
          const u = column / 27 - 0.5;
          const x = (u - v) * (face === 2 ? 1.18 : 1);
          const depth = (u + v) * 0.58;
          const wave = Math.sin(u * 6 + v * 5 + face * 2);
          const y = depth + face * 0.35 - 0.35 + wave * 0.145;
          const seed = random(column + face * 51, row + 3);
          const debrisAngle = tau * seed;
          const fragment = burst * (0.18 + seed * 0.55);
          const wobble = burst * input.x * 0.06 * (face - 1);
          const uScreen = x * cosAngle - y * sinAngle + Math.cos(debrisAngle) * fragment + wobble;
          const vScreen = x * sinAngle + y * cosAngle + Math.sin(debrisAngle) * fragment;
          const edge = Math.max(Math.abs(u), Math.abs(v));
          const flares = smooth(0.06, 0.99, wave) * 0.31;
          const alpha = (0.2 + flares + face * 0.084 + smooth(0.37, 0.5, edge) * 0.22) * (1 - burst * seed * 0.29);
          point(surface, centerX + uScreen * radius * 1.71, centerY + vScreen * radius * 1.26, 1.0 + face * 0.46 + flares, alpha);
        }
      }
    }
  }

  function fitter(surface, time, input, progress) {
    const { width, height } = surface;
    const radius = Math.min(width * 0.31, height * 0.39);
    const elastic = progress < 1 ? Math.sin(progress * tau * 1.6) * (1 - progress) ** 2 : 0;
    const turn = -0.32 + elastic * Math.sin(time * 0.9) * 0.09;
    const sinTurn = Math.sin(turn);
    const cosTurn = Math.cos(turn);

    for (let ring = 0; ring < 16; ring += 1) {
      const around = ring / 16 * tau;
      for (let column = 0; column < 124; column += 1) {
        const angle = column / 124 * tau;
        const seam = Math.sin(angle * 3 + around * 2);
        const tube = 0.25 + seam * 0.066 + elastic * Math.sin(angle + around) * 0.19;
        const section = 1 + Math.cos(around) * tube;
        const bend = Math.cos(angle * 2) * 0.19 + elastic * Math.sin(angle * 2) * 0.32;
        const x = Math.cos(angle) * section * (1 + elastic * 0.29);
        const y = Math.sin(angle) * section * 0.58 + Math.sin(around) * tube * 0.81 + bend;
        const xScreen = x * cosTurn - y * sinTurn;
        const yScreen = x * sinTurn + y * cosTurn;
        const front = (Math.sin(angle) + Math.sin(around) * 0.8 + 1.8) / 3.6;
        point(surface, width * 0.5 + (xScreen * 1.14 + elastic * input.x * 0.035) * radius, height * 0.52 + yScreen * radius, 0.98 + front * 1.25, 0.13 + front ** 1.55 * 0.63);
      }
    }
  }

  function dynamics(surface, time, input, progress) {
    const { width, height } = surface;
    const scale = Math.min(width * 0.32, height * 0.85);
    const pulse = Math.sin(progress * Math.PI);
    const phase = time * 1.4;
    const tilt = -0.21 + pulse * 0.10;
    const cosine = Math.cos(tilt);
    const sine = Math.sin(tilt);

    for (let ribbon = 0; ribbon < 3; ribbon += 1) {
      const direction = ribbon === 1 ? -1 : 1;
      for (let lane = 0; lane < 5; lane += 1) {
        const radius = 0.76 + ribbon * 0.14 + lane * 0.036;
        for (let step = 0; step < 112; step += 1) {
          const angle = step / 112 * tau;
          const signal = Math.sin(angle * 2 - phase * direction + ribbon * 2.1);
          const sweep = smooth(-0.21, 1, signal);
          const flare = pulse * 0.06 + sweep * 0.065;
          const x = Math.cos(angle) * (radius + flare) * 1.25;
          const y = Math.sin(angle) * (radius + flare) * 0.46 + Math.sin(angle * 2 + ribbon) * 0.12;
          const alpha = 0.08 + sweep * (0.36 + pulse * 0.17) + (4 - lane) * 0.018;
          point(surface, width * 0.5 + (x * cosine - y * sine + input.x * 0.03) * scale,
            height * 0.51 + (x * sine + y * cosine) * scale, 1 + sweep, alpha);
        }
      }
    }
  }

  const scenes = {
    hero: { draw: (surface, time, input) => terrain(surface, time, input, 'hero'), continuous: true },
    ambient: { draw: (surface, time, input) => field(surface, time, input, false), continuous: true },
    transmute: { draw: transmute, duration: 960 },
    fitter: { draw: fitter, duration: 850, palette: 'periwinkle' },
    dynamics: { draw: dynamics, duration: 860, continuous: true },
    footer: { draw: (surface, time, input) => terrain(surface, time, input, 'footer'), continuous: true },
    quiet: { draw: (surface, time, input) => field(surface, time, input, true) },
    error: { draw: (surface, time, input) => terrain(surface, time, input, 'error'), continuous: true },
  };

  function makeGpu() {
    const stage = document.createElement('canvas');
    const gl = stage.getContext('webgl', { alpha: true, antialias: false, depth: false, preserveDrawingBuffer: true });
    if (!gl) return null;

    const sources = [
      [gl.VERTEX_SHADER, `
        attribute vec4 a_point;
        uniform vec2 u_size;
        uniform float u_ratio;
        varying float v_alpha;
        void main() {
          vec2 position = (a_point.xy * u_ratio + vec2(0.5)) / u_size;
          gl_Position = vec4(position.x * 2.0 - 1.0, 1.0 - position.y * 2.0, 0.0, 1.0);
          gl_PointSize = max(1.0, floor(a_point.z * u_ratio + 0.5));
          v_alpha = a_point.w;
        }`],
      [gl.FRAGMENT_SHADER, `
        precision mediump float;
        uniform vec3 u_base;
        uniform vec3 u_glint;
        uniform float u_ratio;
        varying float v_alpha;
        float bayer2(vec2 cell) {
          return mod(2.0 * cell.x + 3.0 * cell.y, 4.0);
        }
        void main() {
          vec2 tile = mod(floor(gl_FragCoord.xy / u_ratio), 4.0);
          float threshold = (4.0 * bayer2(mod(tile, 2.0)) + bayer2(floor(tile / 2.0))) / 16.0;
          float alpha = floor(v_alpha * 16.0 + threshold) / 16.0;
          gl_FragColor = vec4(mix(u_base, u_glint, pow(v_alpha, 1.8)), alpha);
        }`],
    ];

    const program = gl.createProgram();
    for (const [type, source] of sources) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return null;
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }

    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;

    const pointLocation = gl.getAttribLocation(program, 'a_point');
    const sizeLocation = gl.getUniformLocation(program, 'u_size');
    const ratioLocation = gl.getUniformLocation(program, 'u_ratio');
    const baseLocation = gl.getUniformLocation(program, 'u_base');
    const glintLocation = gl.getUniformLocation(program, 'u_glint');
    const buffer = gl.createBuffer();
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.enableVertexAttribArray(pointLocation);
    gl.vertexAttribPointer(pointLocation, 4, gl.FLOAT, false, 0, 0);
    gl.enable(gl.BLEND);
    gl.enable(gl.SCISSOR_TEST);
    gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(0, 0, 0, 0);

    stage.addEventListener('webglcontextlost', () => {
      gpu = null;
      invalidate();
    }, { once: true });

    return (surface, colors) => {
      if (gl.isContextLost()) return false;

      const { canvas, context, scale, points, count } = surface;
      const { width, height } = canvas;
      if (stage.width < width) stage.width = width;
      if (stage.height < height) stage.height = height;

      gl.viewport(0, stage.height - height, width, height);
      gl.scissor(0, stage.height - height, width, height);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(sizeLocation, width, height);
      gl.uniform1f(ratioLocation, scale);
      gl.uniform3fv(baseLocation, colors[0].map(channel => channel / 255));
      gl.uniform3fv(glintLocation, colors[1].map(channel => channel / 255));
      gl.bufferData(gl.ARRAY_BUFFER, points.subarray(0, count * 4), gl.DYNAMIC_DRAW);
      gl.drawArrays(gl.POINTS, 0, count);
      context.drawImage(stage, 0, 0, width, height, 0, 0, width, height);
      return true;
    };
  }

  function drawCanvas(surface, colors) {
    const { context, scale, points, count } = surface;
    const stops = colors.map(color => color.join(','));
    const shades = Array.from({ length: 17 }, (_, index) => {
      const tint = (index / 16) ** 1.8;
      if (index === 0 || index === 16) return `rgb(${stops[index / 16]})`;
      const channels = colors[0].map((value, channel) => Math.round(value * (1 - tint) + colors[1][channel] * tint));
      return `rgb(${channels.join(',')})`;
    });

    for (let index = 0; index < count * 4; index += 4) {
      const x = points[index];
      const y = points[index + 1];
      const size = Math.max(1, Math.round(points[index + 2] * scale));
      const coverage = Math.floor(points[index + 3] * 16 + bayer[(y & 3) * 4 + (x & 3)] / 16);
      if (coverage === 0) continue;

      context.globalAlpha = coverage / 16;
      context.fillStyle = shades[coverage];
      context.fillRect(Math.round(x * scale - size * 0.5), Math.round(y * scale - size * 0.5), size, size);
    }

    context.globalAlpha = 1;
  }

  const surfaces = hosts.flatMap(host => {
    const scene = scenes[host.dataset.pixelEffect];
    if (!scene) return [];

    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d', { alpha: true });
    if (!context) return [];

    canvas.className = 'pixel-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    host.append(canvas);
    return [{ host, scene, canvas, context, dirty: true, visible: false, entered: false, start: -Infinity, points: new Float32Array(7600 * 4) }];
  });

  let gpu = null;
  let stored;
  let paused;
  let frame = 0;
  let previous = 0;
  let nextDraw = 0;
  let elapsed = 0;
  const pointer = { x: 0, y: 0, scroll: 0 };
  const target = { x: 0, y: 0, scroll: 0 };
  const still = { x: 0, y: 0, scroll: 0 };

  try {
    gpu = surfaces.length ? makeGpu() : null;
  } catch {
    // The same point buffer is used with Canvas2D when WebGL is unavailable.
  }

  try {
    stored = localStorage.getItem(motionKey);
  } catch {
    // In-memory controls stay available if persistence is blocked.
  }

  function stop() {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    previous = 0;
    nextDraw = 0;
  }

  function schedule() {
    if (!frame && !document.hidden && surfaces.some(surface => surface.visible)) frame = requestAnimationFrame(render);
  }

  function invalidate() {
    for (const surface of surfaces) surface.dirty = true;
    schedule();
  }

  function syncMotion() {
    paused = preference.matches || stored === 'off';
    if (paused) root.dataset.motion = 'off';
    else delete root.dataset.motion;
    root.dataset.motionReason = preference.matches ? 'system' : paused ? 'user' : 'active';

    for (const button of toggles) {
      button.hidden = false;
      button.setAttribute('aria-pressed', String(paused));
      if (preference.matches) button.setAttribute('aria-disabled', 'true');
      else button.removeAttribute('aria-disabled');
    }

    if (paused) {
      stop();
      for (const surface of surfaces) surface.start = -Infinity;
    }
    invalidate();
  }

  function resize(surface) {
    const { width, height } = surface.host.getBoundingClientRect();
    if (width < 1 || height < 1) return;

    const scale = Math.min(devicePixelRatio || 1, quality.pixelRatio, 1600 / width, 1000 / height, Math.sqrt(quality.area / (width * height)));
    const pixelWidth = Math.max(1, Math.round(width * scale));
    const pixelHeight = Math.max(1, Math.round(height * scale));
    surface.width = width;
    surface.height = height;
    surface.scale = scale;
    if (surface.canvas.width !== pixelWidth) surface.canvas.width = pixelWidth;
    if (surface.canvas.height !== pixelHeight) surface.canvas.height = pixelHeight;
    surface.dirty = true;
  }

  function render(now) {
    frame = 0;
    if (document.hidden) return;

    const delta = previous ? Math.min(now - previous, 55) : 0;
    previous = now;
    if (!paused) elapsed += delta / 1000;
    const fps = gpu ? quality.gpuFps : quality.canvasFps;
    if (!paused && now < nextDraw) {
      schedule();
      return;
    }

    for (const axis of ['x', 'y', 'scroll']) pointer[axis] += (target[axis] - pointer[axis]) * 0.14;

    let animating = false;
    for (const surface of surfaces) {
      if (!surface.visible || !surface.width || !surface.height) continue;

      const { scene, context, canvas } = surface;
      const progress = !paused && scene.duration ? clamp((now - surface.start) / scene.duration) : 1;
      const moving = !paused && (scene.continuous || progress < 1);
      animating ||= moving;
      if (!moving && !surface.dirty) continue;

      surface.dirty = progress < 1;
      surface.count = 0;
      scene.draw(surface, moving ? elapsed : 0, moving ? pointer : still, progress);
      const palette = palettes[scene.palette || 'violet'];
      const colors = root.dataset.theme === 'light' ? palette.light : palette.dark;
      context.clearRect(0, 0, canvas.width, canvas.height);
      if (!gpu || !gpu(surface, colors)) drawCanvas(surface, colors);
    }

    const interval = 1000 / fps;
    nextDraw = nextDraw > now - interval ? nextDraw + interval : now + interval;
    if (animating) schedule();
    else previous = 0;
  }

  function play(surface) {
    const now = performance.now();
    if (paused || !surface.visible || !surface.scene.duration || now - surface.start < surface.scene.duration * 1.2) return;

    surface.start = now;
    surface.dirty = true;
    schedule();
  }

  function recordScroll() {
    target.scroll = window.scrollY / Math.max(innerHeight, 1);
  }

  function setVisibility(surface, visible, ratio) {
    surface.visible = visible;
    if (!visible || surface.entered || ratio < 0.24) return;

    surface.entered = true;
    if (surface.host.dataset.pixelEffect === 'footer') {
      surface.host.closest('.footer-stage')?.setAttribute('data-in-view', '');
    }
    play(surface);
  }

  function scheduleVisible() {
    if (surfaces.some(surface => surface.visible)) schedule();
    else stop();
  }

  function measureVisibility() {
    for (const surface of surfaces) {
      const rect = surface.host.getBoundingClientRect();
      const width = Math.max(0, Math.min(rect.right, innerWidth) - Math.max(rect.left, 0));
      const height = Math.max(0, Math.min(rect.bottom, innerHeight) - Math.max(rect.top, 0));
      const area = width * height;
      setVisibility(surface, area > 0, area / (rect.width * rect.height || 1));
    }
    scheduleVisible();
  }

  const index = new Map(surfaces.map(surface => [surface.host, surface]));
  const observesVisibility = typeof IntersectionObserver === 'function';
  if (observesVisibility) {
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        setVisibility(index.get(entry.target), entry.isIntersecting, entry.intersectionRatio);
      }
      scheduleVisible();
    }, { threshold: [0, 0.24] });

    for (const surface of surfaces) observer.observe(surface.host);
  } else if (surfaces.length) {
    window.addEventListener('scroll', measureVisibility, { passive: true });
    window.addEventListener('resize', measureVisibility, { passive: true });
  }

  if ('ResizeObserver' in window) {
    const observer = new ResizeObserver(entries => {
      for (const entry of entries) resize(index.get(entry.target));
      schedule();
    });
    for (const surface of surfaces) observer.observe(surface.host);
  } else {
    window.addEventListener('resize', () => {
      for (const surface of surfaces) resize(surface);
      schedule();
    }, { passive: true });
  }

  for (const surface of surfaces) {
    resize(surface);
    if (!surface.scene.duration) continue;

    const interaction = surface.host.closest('[data-pixel-interaction]') || surface.host.parentElement;
    interaction?.addEventListener('pointerenter', () => play(surface));
    interaction?.addEventListener('focusin', () => play(surface));
  }

  for (const button of toggles) {
    button.addEventListener('click', () => {
      if (preference.matches) return;

      stored = paused ? 'on' : 'off';
      try {
        localStorage.setItem(motionKey, stored);
      } catch {
        // The current page still honors the new value.
      }
      syncMotion();
    });
  }

  preference.addEventListener('change', syncMotion);
  if (surfaces.length) {
    window.addEventListener('pointermove', event => {
      if (paused || !pointerInput.matches || event.pointerType === 'touch') return;

      target.x = (event.clientX / Math.max(innerWidth, 1) - 0.5) * 2;
      target.y = (event.clientY / Math.max(innerHeight, 1) - 0.5) * 2;
    }, { passive: true });
    document.documentElement.addEventListener('pointerleave', () => {
      target.x = 0;
      target.y = 0;
    });
    window.addEventListener('scroll', recordScroll, { passive: true });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) stop();
      else schedule();
    });
    new MutationObserver(invalidate).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
    recordScroll();
  }

  syncMotion();
  if (!observesVisibility && surfaces.length) measureVisibility();
})();
