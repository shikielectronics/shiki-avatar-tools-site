(() => {
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const compact = matchMedia('(max-width: 760px)');
  const control = document.getElementById('motion-toggle');
  const docs = document.body.dataset.page.startsWith('docs');
  const hardwareLimited = (navigator.hardwareConcurrency || 4) <= 4 ||
    (navigator.deviceMemory || 4) <= 3 || navigator.connection?.saveData;
  const modes = {
    ambient: {density: .14, speed: .38, colors: ['#a487fa', '#6850ba']},
    hero: {density: 1, speed: .65, colors: ['#423075', '#7654bd', '#ac86ff', '#ded1ff', '#85aaff']},
    transmute: {density: .8, speed: .9, colors: ['#7443dc', '#a672f8', '#e1c6ff']},
    fitter: {density: .8, speed: .78, colors: ['#5d63d9', '#8f98ff', '#c2d3ff']},
    horizon: {density: .7, speed: .44, colors: ['#6949b5', '#af8fff', '#d8c4ff']}
  };
  const pointer = {x: .5, y: .42, strength: 0};
  const tau = 2 * Math.PI;
  let paused = readPause();
  let frame = 0;
  let last = 0;
  let time = 0;
  let costlyFrames = 0;
  let low = hardwareLimited;
  let scroll = window.scrollY;
  let ripple = null;

  function readPause() {
    try { return localStorage.getItem('shiki-motion') === 'pause'; } catch { return false; }
  }

  function random(seed) {
    const value = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
    return value - Math.floor(value);
  }

  function quality() {
    return low || compact.matches ? {ratio: 1, count: .55, interval: 1000 / 24} :
      {ratio: Math.min(devicePixelRatio || 1, 1.5), count: 1, interval: 1000 / 30};
  }

  function cssColor(scene, value, alpha) {
    scene.ctx.fillStyle = value;
    scene.ctx.globalAlpha = Math.max(0, Math.min(alpha, 1));
  }

  function dot(scene, x, y, size, color, alpha) {
    if (alpha < .025 || size <= 0) return;
    cssColor(scene, color, alpha);
    scene.ctx.fillRect(Math.round(x), Math.round(y), size, size);
  }

  // This fragment shader draws an ordered pixel field. The foreground remains semantic HTML.
  function shader(canvas) {
    const gl = canvas.getContext('webgl', {alpha: true, antialias: false,
      premultipliedAlpha: true, powerPreference: 'low-power', depth: false, stencil: false});
    if (!gl) return null;
    function compile(type, source) {
      const item = gl.createShader(type);
      gl.shaderSource(item, source);
      gl.compileShader(item);
      return item;
    }
    const vertex = compile(gl.VERTEX_SHADER, 'attribute vec2 a_position; void main(){gl_Position=vec4(a_position,0.,1.);}');
    const fragment = compile(gl.FRAGMENT_SHADER, [
      'precision mediump float;',
      'uniform vec2 resolution, pointer;',
      'uniform float tm, progress, intensity, spacing, light;',
      'void main(){',
      '  vec2 tile=floor(gl_FragCoord.xy/spacing);',
      '  vec2 p=(tile+.5)*spacing/resolution;',
      '  vec2 local=fract(gl_FragCoord.xy/spacing)-.5;',
      '  float wave=.50+.18*sin(p.x*6.8+progress*1.6+tm*.45);',
      '  float echo=.54+.15*cos(p.x*8.0-progress*1.3-tm*.32);',
      '  float signal=max(0.,1.-min(abs(p.y-wave),abs(p.y-echo))*7.);',
      '  float dither=(mod(tile.x,4.)+mod(tile.y*3.,4.)*4.)/16.;',
      '  float curl=max(0.,1.-length((p-pointer)*vec2(1.2,1.7))*3.4)*.36;',
      '  float energy=clamp(signal*.61+curl,0.,1.);',
      '  float figure=step(max(abs(local.x),abs(local.y)),.09+energy*.16);',
      '  float density=(.12+energy*.72)*step(dither,.16+energy*.70);',
      '  vec3 night=mix(vec3(.49,.31,.86),vec3(.75,.64,1.),energy);',
      '  vec3 day=mix(vec3(.32,.17,.67),vec3(.52,.36,.80),energy);',
      '  float alpha=figure*density*intensity;',
      '  gl_FragColor=vec4(mix(night,day,light)*alpha,alpha);',
      '}'
    ].join('\n'));
    const program = gl.createProgram();
    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.linkProgram(program);
    gl.deleteShader(vertex);
    gl.deleteShader(fragment);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      return null;
    }
    gl.useProgram(program);
    const location = gl.getAttribLocation(program, 'a_position');
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 3,-1, -1,3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(location);
    gl.vertexAttribPointer(location, 2, gl.FLOAT, false, 0, 0);
    const uniforms = Object.fromEntries(['resolution','pointer','tm','progress','intensity','spacing','light']
      .map(name => [name, gl.getUniformLocation(program, name)]));

    return (scene, t) => {
      gl.useProgram(program);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(uniforms.resolution, canvas.width, canvas.height);
      gl.uniform2f(uniforms.pointer, pointer.x, 1 - pointer.y);
      gl.uniform1f(uniforms.tm, t);
      gl.uniform1f(uniforms.progress, Math.min(8, scroll / Math.max(1, innerHeight)));
      gl.uniform1f(uniforms.intensity, docs ? .10 : .23);
      gl.uniform1f(uniforms.spacing, (compact.matches ? 15 : 11) * scene.ratio);
      gl.uniform1f(uniforms.light, root.dataset.theme === 'light' ? 1 : 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
  }

  function ambient(scene, t) {
    const {width, height, mode} = scene;
    const step = compact.matches ? 16 : 12;
    for (let x = 0; x < width; x += step) {
      const center = height * (.50 + .20 * Math.sin(x / width * 7 + t + scroll * .0015));
      for (let y = 0; y < height; y += step) {
        const strength = Math.max(0, 1 - Math.abs(y - center) / (height * .16));
        if (strength < .16 || random(x + y * 11) > .5) continue;
        dot(scene, x, y, 2, mode.colors[0], strength * (docs ? .12 : .23));
      }
    }
  }

  function hero(scene, t) {
    const {width, height, mode} = scene;
    const radius = Math.min(width * .36, height * .36);
    const centerX = width * .50;
    const centerY = height * .48;
    const tilt = -.53 + Math.sin(t * .28) * .10 + pointer.strength * (pointer.y - .5) * .36;
    const spin = .87 + t * .52 + (pointer.x - .5) * pointer.strength * .24;
    const detail = quality().count === 1 ? 100 : 72;
    const rings = detail === 100 ? 32 : 24;
    const cosTilt = Math.cos(tilt);
    const sinTilt = Math.sin(tilt);
    const cosSpin = Math.cos(spin);
    const sinSpin = Math.sin(spin);

    for (let ring = 0; ring < rings; ring++) {
      const angle = ring / rings * tau;
      const band = .37 + .055 * Math.sin(angle * 3 + t * 1.65);
      for (let i = 0; i < detail; i++) {
        const arc = i / detail * tau;
        const factor = .9 + band * Math.cos(angle + arc * 2);
        const x = Math.cos(arc) * factor;
        const y = Math.sin(arc) * factor;
        const z = band * Math.sin(angle + arc * 2);
        const along = x * cosSpin - z * sinSpin;
        const depth = x * sinSpin + z * cosSpin;
        const up = y * cosTilt - depth * sinTilt;
        const front = depth * cosTilt + y * sinTilt;
        const perspective = 2.7 / (3.1 + front * .75);
        const displacement = ripple ? Math.sin(arc * 6 - (time - ripple.started) * 9) *
          Math.max(0, 1 - (time - ripple.started) / 1.5) * .09 : 0;
        const brightness = Math.max(0, .32 - front * .38);
        const seed = random(i + ring * detail);
        if (seed + brightness < .45 || (ring % 4 === 1 && seed < .52)) continue;
        const color = mode.colors[Math.min(mode.colors.length - 1, Math.floor((brightness + seed * .34) * 5))];
        dot(scene, centerX + along * radius * perspective * (1 + displacement),
          centerY + up * radius * perspective * (1 + displacement),
          front < -.24 ? 2.6 : 1.7, color, .23 + brightness * .93);
      }
    }
    for (let i = 0; i < 90 * quality().count; i++) {
      const x = random(i * 3) * width;
      const y = random(i * 3 + 2) * height;
      dot(scene, x, y + Math.sin(t * .8 + i) * 7, i % 13 === 0 ? 3 : 1.5,
        mode.colors[i % 3], .22 + .23 * (1 + Math.sin(i + t)) / 2);
    }
  }

  function logoSamples(scene, img) {
    const sample = document.createElement('canvas');
    sample.width = 164;
    sample.height = Math.max(1, Math.round(sample.width * img.naturalHeight / img.naturalWidth));
    const ctx = sample.getContext('2d');
    if (!ctx || !img.naturalWidth) return;
    ctx.drawImage(img, 0, 0, sample.width, sample.height);
    const bytes = ctx.getImageData(0, 0, sample.width, sample.height).data;
    const points = [];
    for (let y = 1; y < sample.height; y += 3) {
      for (let x = 1; x < sample.width; x += 3) {
        if (bytes[(y * sample.width + x) * 4 + 3] > 100) {
          points.push([x / sample.width - .5, y / sample.height - .5]);
        }
      }
    }
    scene.logo = points;
  }

  function logoField(scene, t) {
    const {width, height, mode, name, logo} = scene;
    const fitter = name === 'fitter';
    const spread = scene.engaged ? 1 : .57;
    const cycle = (1 - Math.cos(t * 1.22)) * .5 * spread;
    const markWidth = scene.markWidth || Math.min(width * .42, 180);
    const markHeight = scene.markHeight || height * .46;
    const stride = quality().count === 1 ? 1 : 2;
    for (let i = 0; i < logo.length; i += stride) {
      const [x,y] = logo[i];
      const lane = random(i + 32) - .5;
      const noise = Math.sin(i * 34.9 + t * .86);
      const progress = cycle * (.35 + random(i + 9));
      const dx = fitter ? x * progress * .9 + noise * progress * .16 : lane * progress * 1.8;
      const dy = fitter ? -y * progress * .7 + Math.sin(x * 11 + t) * progress * .42 :
        noise * progress * 1.56;
      dot(scene, width / 2 + (x + dx) * markWidth, height / 2 + (y + dy) * markHeight,
        random(i * 5) > .8 ? 3 : 2, mode.colors[i % mode.colors.length], .075 + progress * .68);
    }
  }

  function horizon(scene, t) {
    const {width, height, mode} = scene;
    const spread = .55 + .45 * Math.sin(t * .96);
    for (let i = 0; i < scene.logo.length; i += compact.matches ? 3 : 2) {
      const [x, y] = scene.logo[i];
      const drift = (random(i + 8) - .5) * spread;
      dot(scene, width / 2 + x * scene.markWidth + drift * 110,
        height / 2 + y * scene.markHeight + Math.sin(i * 1.27 + t) * spread * 35,
        2, mode.colors[i % 3], .17 + spread * .40);
    }
    const columns = Math.ceil(width / (compact.matches ? 14 : 11));
    const lines = compact.matches ? 12 : 18;
    for (let row = 0; row < lines; row++) {
      const depth = row / lines;
      for (let column = 0; column < columns; column++) {
        const x = column / columns;
        const impulse = ripple ? Math.max(0, 1 - (time - ripple.started) / 1.5) : 0;
        const wave = Math.sin(x * 8.5 + depth * 4 - t * 2.2) * (.07 + depth * .17 + impulse * .045);
        const y = (.43 + depth * depth * .43 + wave + Math.cos(x * 4 + t + depth) * .08) * height;
        const grain = random(column + row * columns);
        const flicker = (1 + Math.sin(t * 2 + column * .14 + row * .33)) / 2;
        if (grain < depth * .3) continue;
        dot(scene, x * width, y, 1 + Math.round(depth * 2.4), mode.colors[row % 3],
          (.16 + flicker * .32 + grain * .26) * (1 - depth * .42));
      }
    }
  }

  const painters = {ambient, hero, transmute: logoField, fitter: logoField, horizon};

  function fallback(scene) {
    const previous = scene.canvas;
    const canvas = previous.cloneNode(false);
    previous.replaceWith(canvas);
    scene.canvas = canvas;
    scene.gpu = null;
    scene.ctx = canvas.getContext('2d');
    canvas.dataset.renderer = scene.ctx ? 'canvas' : 'css';
    resize(scene, scene.width, scene.height);
  }

  function resize(scene, width, height) {
    const preset = quality();
    const mark = scene.host.querySelector("img");
    scene.markWidth = mark?.clientWidth;
    scene.markHeight = mark?.clientHeight;
    scene.width = Math.max(1, width);
    scene.height = Math.max(1, height);
    scene.ratio = scene.name === 'ambient' ? (low || compact.matches ? .6 : .85) : preset.ratio;
    scene.canvas.width = Math.max(1, Math.round(scene.width * scene.ratio));
    scene.canvas.height = Math.max(1, Math.round(scene.height * scene.ratio));
    scene.ctx?.setTransform(scene.ratio, 0, 0, scene.ratio, 0, 0);
    render(scene);
  }

  function render(scene) {
    const t = time * scene.mode.speed;
    if (scene.gpu) {
      scene.gpu(scene, t);
    } else if (scene.ctx) {
      scene.ctx.clearRect(0, 0, scene.width, scene.height);
      painters[scene.name](scene, t);
      scene.ctx.globalAlpha = 1;
    }
  }

  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      const scene = scenes.find(item => item.host === entry.target);
      if (!scene) continue;
      scene.visible = entry.isIntersecting;
      if (scene.visible) scene.host.classList.add('in-view');
    }
    sync();
  }, {threshold: 0});
  const resizer = new ResizeObserver(entries => {
    for (const entry of entries) {
      const scene = scenes.find(item => item.host === entry.target);
      if (!scene) continue;
      const bounds = scene.canvas.getBoundingClientRect();
      resize(scene, bounds.width, bounds.height);
    }
  });
  const scenes = [...document.querySelectorAll('[data-pixel]')].map(canvas => {
    const name = canvas.dataset.pixel;
    const host = name === 'ambient' ? document.body : canvas.parentElement;
    const scene = {name, host, canvas, mode: modes[name], logo: [], visible: name === 'ambient',
      width: 1, height: 1, ratio: 1, engaged: false, ctx: null, gpu: null};
    if (name === 'ambient') {
      try { scene.gpu = shader(canvas); } catch {}
      if (scene.gpu) {
        canvas.dataset.renderer = 'webgl';
        canvas.addEventListener('webglcontextlost', event => {
          event.preventDefault();
          fallback(scene);
        });
      } else {
        fallback(scene);
      }
    } else {
      scene.ctx = canvas.getContext('2d');
      canvas.dataset.renderer = scene.ctx ? 'canvas' : 'css';
      const mark = host.querySelector('img');
      if (mark && ['transmute', 'fitter', 'horizon'].includes(name)) {
        mark.decode().then(() => { logoSamples(scene, mark); render(scene); }).catch(() => {});
      }
      const card = host.closest('.extension-card');
      if (card) {
        card.addEventListener('pointerenter', () => { scene.engaged = true; });
        card.addEventListener('pointerleave', () => { scene.engaged = card.matches(':focus-within'); });
        card.addEventListener('focusin', () => { scene.engaged = true; });
        card.addEventListener('focusout', event => { scene.engaged = card.contains(event.relatedTarget); });
      }
      observer.observe(host);
    }
    resizer.observe(host);
    return scene;
  });

  function tick(now) {
    frame = 0;
    if (paused || reduced.matches || document.hidden) return;
    if (now - last >= quality().interval) {
      const started = performance.now();
      time += Math.min(.075, (now - last) / 1000);
      last = now;
      if (ripple && time - ripple.started > 1.5) ripple = null;
      for (const scene of scenes) if (scene.visible) render(scene);
      costlyFrames = performance.now() - started > 9 ? costlyFrames + 1 : Math.max(0, costlyFrames - 1);
      if (!low && costlyFrames > 16) {
        low = true;
        for (const scene of scenes) resize(scene, scene.width, scene.height);
      }
    }
    frame = requestAnimationFrame(tick);
  }

  function updateControl() {
    const words = window.SHIKI_TRANSLATIONS;
    const key = paused ? 'motion_resume' : 'motion_pause';
    const label = (words[root.lang] || words.ja)[key];
    control.hidden = reduced.matches;
    control.setAttribute('aria-label', label);
    control.setAttribute('aria-pressed', String(paused));
    control.title = label;
  }

  function sync() {
    const stopped = paused || reduced.matches || document.hidden;
    root.classList.toggle('motion-paused', paused || reduced.matches);
    updateControl();
    if (stopped) {
      cancelAnimationFrame(frame);
      frame = 0;
    } else if (!frame) {
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }
  }

  control.addEventListener('click', () => {
    paused = !paused;
    try { localStorage.setItem('shiki-motion', paused ? 'pause' : 'play'); } catch {}
    sync();
  });
  document.addEventListener('shiki:languagechange', updateControl);
  document.addEventListener('visibilitychange', sync);
  reduced.addEventListener('change', sync);
  window.addEventListener('scroll', () => { scroll = window.scrollY; }, {passive: true});
  window.addEventListener('pointermove', event => {
    if (event.pointerType === 'touch' || paused || reduced.matches) return;
    pointer.x = event.clientX / Math.max(1, innerWidth);
    pointer.y = event.clientY / Math.max(1, innerHeight);
    pointer.strength = 1;
  }, {passive: true});
  for (const scene of scenes) {
    if (scene.name === 'hero' || scene.name === 'horizon') {
      scene.host.addEventListener('pointerdown', () => { if (!paused && !reduced.matches) ripple = {started: time}; });
    }
  }
  for (const link of document.querySelectorAll('[data-page-anchor]')) {
    const current = new URL(location.href);
    current.hash = link.dataset.pageAnchor;
    link.href = current.href;
  }
  new MutationObserver(() => {
    for (const scene of scenes) if (scene.visible) render(scene);
  }).observe(root, {attributes: true, attributeFilter: ['data-theme']});
  for (const scene of scenes) {
    const bounds = scene.canvas.getBoundingClientRect();
    resize(scene, bounds.width, bounds.height);
  }
  sync();
})();
