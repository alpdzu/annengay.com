// White smoke that trails the cursor. Each frame bends the previous one with
// slowly drifting noise, blurs it into a rising haze, and adds new smoke where
// the cursor moved. It stops by itself once the smoke is gone.
(() => {
  if (!SITE.smoke || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const canvas = document.getElementById("smoke");
  const gl = canvas.getContext("webgl2", { antialias: false, depth: false, powerPreference: "low-power" });
  if (!gl) return;

  const RADIUS = 0.03;   // size of the trail, as a share of the screen height
  const BRIGHTNESS = 0.30; // 1 is pure white, lower is darker
  const FADE = 0.45;     // higher disappears faster
  // Milliseconds until even the slowest patch has faded to nothing.
  const GONE = 500 + 1000 * Math.log(1 + 1.2 * FADE / 0.04) / (1.2 * FADE);
  const ROWS = 256;      // detail of the simulation, small because smoke is soft

  const NOISE = `
    vec2 hash2(vec2 p) {
      p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
      return -1.0 + 2.0 * fract(sin(p) * 43758.5453);
    }
    float noise(vec2 p) {
      vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
      return mix(
        mix(dot(hash2(i), f), dot(hash2(i + vec2(1, 0)), f - vec2(1, 0)), u.x),
        mix(dot(hash2(i + vec2(0, 1)), f - vec2(0, 1)), dot(hash2(i + 1.0), f - 1.0), u.x), u.y);
    }`;
  const HEAD = `#version 300 es
    precision highp float;
    in vec2 uv; out vec4 color;
    uniform sampler2D prev; uniform float aspect, time;`;

  const VERTEX = `#version 300 es
    out vec2 uv;
    void main() {
      uv = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
      gl_Position = vec4(uv * 2.0 - 1.0, 0, 1);
    }`;

  const STEP = HEAD + NOISE + `
    uniform vec2 from, to; uniform float dt, ink, radius, fade;
    vec2 swirl(vec2 p) {
      float e = 0.05, n = noise(p);
      return vec2(noise(p + vec2(0, e)) - n, n - noise(p + vec2(e, 0))) / e;
    }
    void main() {
      vec2 p = uv * vec2(aspect, 1);
      vec2 flow = swirl(p * 2.2 + vec2(0, time * 0.12)) * 0.11
                + swirl(p * 5.5 - vec2(time * 0.2, 0)) * 0.05;
      // Thinner smoke is lighter: it rises, curls a little more and spreads out.
      float age = 1.0 - texture(prev, uv).r;
      flow = flow * (0.8 + 0.4 * age) + vec2(0, 0.02 + 0.06 * age);
      vec2 at = uv - flow * dt / vec2(aspect, 1), px = 0.020 / vec2(aspect, 1);
      float smoke = texture(prev, at).r;
      float around = 0.25 * (texture(prev, at + vec2(px.x, 0)).r + texture(prev, at - vec2(px.x, 0)).r
                           + texture(prev, at + vec2(0, px.y)).r + texture(prev, at - vec2(0, px.y)).r);
      smoke = mix(smoke, around, 1.0 - exp(-(4.0 + 14.0 * age) * dt));
      // Broad patches thin out sooner than others, so it goes unevenly, like haze.
      float tear = noise(p * vec2(4.5, 3.0) - vec2(0, time * 0.3));
      tear = smoothstep(-0.4, 0.5, tear);
      smoke = max(0.0, smoke * exp(-fade * (1.2 + 1.8 * tear) * dt) - 0.04 * dt);
      vec2 line = to - from, rel = p - from;
      float d = length(rel - line * clamp(dot(rel, line) / max(dot(line, line), 1e-6), 0.0, 1.0));
      smoke += (1.0 - smoke) * ink * exp(-d * d / (radius * radius));
      color = vec4(smoke, 0, 0, 1);
    }`;

  const SHOW = HEAD + NOISE + `
    void main() {
      vec2 p = uv * vec2(aspect, 1);
      vec2 bend = vec2(noise(p * 4.0 + time * 0.25), noise(p * 4.0 - time * 0.25 + 9.0)) * 0.03;
      float smoke = pow(smoothstep(0.0, 1.0, texture(prev, uv + bend).r), 0.75);
      smoke *= 0.82 + 0.45 * noise(p * 3.0 + vec2(time * 0.1, -time * 0.15));
      float grain = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233)) + time) * 43758.5453) - 0.5;
      smoke = clamp(smoke + grain * 0.05 * smoothstep(0.0, 0.25, smoke), 0.0, 1.0);
      color = vec4(smoke * ${BRIGHTNESS.toFixed(2)});
    }`;

  const program = (fragment) => {
    const built = gl.createProgram();
    for (const [type, code] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, fragment]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, code);
      gl.compileShader(shader);
      gl.attachShader(built, shader);
    }
    gl.linkProgram(built);
    if (!gl.getProgramParameter(built, gl.LINK_STATUS)) return null;
    const at = {};
    for (const name of ["aspect", "time", "from", "to", "dt", "ink", "radius", "fade"]) {
      at[name] = gl.getUniformLocation(built, name);
    }
    return { built, at };
  };
  const step = program(STEP), show = program(SHOW);
  if (!step || !show) return;

  gl.bindVertexArray(gl.createVertexArray());
  const smooth = gl.getExtension("EXT_color_buffer_float") || gl.getExtension("EXT_color_buffer_half_float");
  let buffers = [], cols = 0, aspect = 1;

  const resize = () => {
    // Half the size is plenty for something this soft, and a quarter of the work.
    canvas.width = Math.ceil(canvas.clientWidth / 2);
    canvas.height = Math.ceil(canvas.clientHeight / 2);
    aspect = canvas.width / Math.max(1, canvas.height);
    for (const b of buffers) { gl.deleteTexture(b.texture); gl.deleteFramebuffer(b.target); }
    cols = Math.max(1, Math.round(ROWS * aspect));
    buffers = [0, 1].map(() => {
      const texture = gl.createTexture(), target = gl.createFramebuffer();
      gl.bindTexture(gl.TEXTURE_2D, texture);
      if (smooth) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, cols, ROWS, 0, gl.RGBA, gl.HALF_FLOAT, null);
      else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, cols, ROWS, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, side, gl.CLAMP_TO_EDGE);
      for (const size of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, size, gl.LINEAR);
      gl.bindFramebuffer(gl.FRAMEBUFFER, target);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
      return { texture, target };
    });
  };

  // Positions use the screen height as 1, with y pointing up.
  const BURN = 2600;     // milliseconds a burst lasts
  let burnUntil = 0;
  let mouse = null, brush = null, lastMove = 0, lastFrame = 0, frame = 0;

  const tick = (now) => {
    // Fast screens ask for up to 255 pictures a second; about 70 are enough.
    if (now - lastFrame < 12) { frame = requestAnimationFrame(tick); return; }
    const dt = Math.min(0.05, (now - lastFrame) / 1000 || 0.016);
    lastFrame = now;
    const time = (now / 1000) % 1000;

    // A burst that needs no cursor: it runs along the bottom of the page.
    const burning = now < burnUntil;
    if (burning) {
      const part = 1 - (burnUntil - now) / BURN;
      mouse = [aspect * (0.5 + 0.55 * Math.sin(part * Math.PI * 5)), 0.08 + 0.3 * part + 0.06 * Math.sin(part * 40)];
      lastMove = now;
    }
    brush ??= mouse;
    const from = brush;
    const ease = 1 - Math.exp(-14 * dt);
    brush = [from[0] + (mouse[0] - from[0]) * ease, from[1] + (mouse[1] - from[1]) * ease];
    const speed = Math.hypot(brush[0] - from[0], brush[1] - from[1]) / dt;

    gl.useProgram(step.built);
    gl.bindFramebuffer(gl.FRAMEBUFFER, buffers[1].target);
    gl.viewport(0, 0, cols, ROWS);
    gl.bindTexture(gl.TEXTURE_2D, buffers[0].texture);
    gl.uniform1f(step.at.aspect, aspect);
    gl.uniform1f(step.at.time, time);
    gl.uniform1f(step.at.dt, dt);
    gl.uniform1f(step.at.radius, burning ? 0.09 : RADIUS);
    gl.uniform1f(step.at.fade, FADE);
    gl.uniform1f(step.at.ink, (1 - Math.exp(-26 * dt)) * Math.min(1, speed * 2));
    gl.uniform2f(step.at.from, from[0], from[1]);
    gl.uniform2f(step.at.to, brush[0], brush[1]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    buffers.reverse();

    gl.useProgram(show.built);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.bindTexture(gl.TEXTURE_2D, buffers[0].texture);
    gl.uniform1f(show.at.aspect, aspect);
    gl.uniform1f(show.at.time, time);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    frame = now - lastMove < GONE ? requestAnimationFrame(tick) : 0;
  };

  addEventListener("pointermove", (event) => {
    const box = canvas.getBoundingClientRect();
    mouse = [(event.clientX - box.left) / box.height, 1 - (event.clientY - box.top) / box.height];
    // After a pause, or on a new touch, start fresh instead of drawing a line across.
    if (!frame || !brush) brush = mouse;
    lastMove = performance.now();
    if (!frame) { lastFrame = 0; frame = requestAnimationFrame(tick); }
  }, { passive: true });
  addEventListener("pointerdown", (event) => { if (event.pointerType === "touch") brush = null; }, { passive: true });

  PAGE.burn = () => {
    burnUntil = performance.now() + BURN;
    mouse = brush = [0, 0.08];
    if (!frame) { lastFrame = 0; frame = requestAnimationFrame(tick); }
  };

  resize();
  new ResizeObserver(() => {
    if (Math.ceil(canvas.clientWidth / 2) !== canvas.width || Math.ceil(canvas.clientHeight / 2) !== canvas.height) resize();
  }).observe(canvas);
})();
