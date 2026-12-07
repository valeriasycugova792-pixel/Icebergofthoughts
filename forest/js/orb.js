/* =====================================================================
   Сфера внутреннего мира: органичный стеклянный объект на чистом WebGL.
   Без библиотек. Внутри несколько слоёв и светящееся ядро, оттенки синего,
   фиолетового и светлых тонов. Медленно вращается и «дышит», слегка
   поворачивается за курсором и откликается на наведение.
   Если WebGL недоступен или устройство слабое, показывается CSS-версия.
   ===================================================================== */
(() => {
  const root = document.querySelector("[data-orb]");
  if (!root) return;
  const canvas = root.querySelector(".orb__canvas");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
  let dead = false;

  /* слабые устройства сразу получают облегчённую версию */
  const cores = navigator.hardwareConcurrency || 4;
  const mem = navigator.deviceMemory || 4;
  if (cores <= 2 || mem <= 2) return useCss();

  const gl = canvas.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: "low-power" });
  if (!gl) return useCss();

  const VERT = "attribute vec2 a;void main(){gl_Position=vec4(a,0.0,1.0);}";
  const FRAG = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 uRes; uniform float uT; uniform vec2 uM; uniform float uHover; uniform float uAppear;

mat2 rot(float a){ float s = sin(a), c = cos(a); return mat2(c, -s, s, c); }

float wob(vec3 p, float t, float k){
  return sin(p.x * 2.1 + t * 0.50) * sin(p.y * 1.9 - t * 0.40) * sin(p.z * 2.3 + t * 0.35) * 0.10 * k
       + sin(p.x * 4.3 - t * 0.60 + p.y * 3.1) * sin(p.z * 3.7 + t * 0.45) * 0.028 * k;
}
float mapO(vec3 p, float t, float k){ return (length(p) - 1.0 - wob(p, t, k)) * 0.7; }
float mapI(vec3 p, float t, float k){
  vec3 q = p * vec3(1.0, 1.08, 1.0);
  return (length(q) - 0.60 - 0.06 * k * sin(p.x * 3.0 + t * 0.7) * sin(p.y * 2.7 - t * 0.5) * sin(p.z * 3.2 + t * 0.3)) * 0.7;
}
vec3 nrmO(vec3 p, float t, float k){
  vec2 e = vec2(0.002, -0.002);
  return normalize(e.xyy * mapO(p + e.xyy, t, k) + e.yyx * mapO(p + e.yyx, t, k) + e.yxy * mapO(p + e.yxy, t, k) + e.xxx * mapO(p + e.xxx, t, k));
}
vec3 nrmI(vec3 p, float t, float k){
  vec2 e = vec2(0.002, -0.002);
  return normalize(e.xyy * mapI(p + e.xyy, t, k) + e.yyx * mapI(p + e.yyx, t, k) + e.yxy * mapI(p + e.yxy, t, k) + e.xxx * mapI(p + e.xxx, t, k));
}
/* переливы: синий, фиолетовый, светлый, розово-сиреневый */
vec3 pal(float x){
  vec3 a = vec3(0.34, 0.56, 1.00), b = vec3(0.52, 0.38, 1.00), c = vec3(0.93, 0.95, 1.00), d = vec3(0.98, 0.72, 0.95);
  x = fract(x) * 4.0;
  vec3 col = mix(a, b, smoothstep(0.0, 1.0, x));
  col = mix(col, c, smoothstep(1.0, 2.0, x));
  col = mix(col, d, smoothstep(2.0, 3.0, x));
  col = mix(col, a, smoothstep(3.0, 4.0, x));
  return col;
}

void main(){
  vec2 uv = (gl_FragCoord.xy * 2.0 - uRes) / min(uRes.x, uRes.y);
  float t = uT, k = 1.0 + 0.4 * uHover;
  vec3 ro = vec3(0.0, 0.0, 3.6) * (1.0 + (1.0 - uAppear) * 0.35);
  vec3 rd = normalize(vec3(uv, -2.7));
  float yaw = t * 0.10 + uM.x * 0.55, pitch = -uM.y * 0.35 + 0.15 * sin(t * 0.13);
  mat2 ry = rot(yaw), rx = rot(pitch);
  ro.xz *= ry; rd.xz *= ry; ro.yz *= rx; rd.yz *= rx;
  vec3 L1 = normalize(vec3(-0.55, 0.70, 0.85)); L1.xz *= ry; L1.yz *= rx;
  vec3 L2 = normalize(vec3(0.70, -0.30, 0.60)); L2.xz *= ry; L2.yz *= rx;

  vec3 col = vec3(0.0); float alpha = 0.0;
  float b = dot(ro, rd), c = dot(ro, ro) - 1.35 * 1.35, h = b * b - c;
  if (h > 0.0) {
    float tt = -b - sqrt(h), far = -b + sqrt(h), md = 10.0; bool hit = false;
    for (int i = 0; i < 44; i++) {
      vec3 p = ro + rd * tt; float d = mapO(p, t, k); md = min(md, d);
      if (d < 0.002) { hit = true; break; }
      tt += d; if (tt > far) break;
    }
    if (hit) {
      vec3 p = ro + rd * tt, n = nrmO(p, t, k), v = -rd;
      float fres = pow(1.0 - max(dot(n, v), 0.0), 2.6);
      vec3 rr = refract(rd, n, 0.80);
      /* внутренний слой */
      float ti = 0.02, glow = 0.0; bool hi = false; vec3 pi = p;
      for (int j = 0; j < 20; j++) {
        pi = p + rr * ti; float di = mapI(pi, t, k);
        glow += exp(-abs(di) * 7.0) * 0.05;
        if (di < 0.003) { hi = true; break; }
        ti += di; if (ti > 2.6) break;
      }
      vec3 inner = vec3(0.0); float ia = 0.0;
      if (hi) {
        vec3 ni = nrmI(pi, t, k);
        float fi = pow(1.0 - max(dot(ni, -rr), 0.0), 2.0), ld = max(dot(ni, L1), 0.0);
        inner = pal(0.55 + 0.35 * ni.y + 0.01 * t) * (0.35 + 0.65 * ld) + fi * pal(0.10 + ni.x * 0.2);
        ia = 0.75;
      }
      /* светящееся ядро */
      vec3 cc = vec3(0.08 * sin(t * 0.5), 0.06 * cos(t * 0.4), 0.0);
      float tc = clamp(dot(cc - p, rr), 0.0, 3.0), dcore = length(p + rr * tc - cc), coreG = exp(-dcore * dcore * 14.0);
      vec3 coreCol = mix(vec3(0.85, 0.90, 1.00), vec3(1.00, 0.82, 0.96), 0.5 + 0.5 * sin(t * 0.4));
      /* плёнка на поверхности и отражения */
      vec3 film = pal(0.62 * dot(n, normalize(vec3(0.3, 0.8, 0.5))) + fres * 0.55 + t * 0.015);
      vec3 refl = reflect(rd, n);
      vec3 env = mix(vec3(0.62, 0.70, 1.00), vec3(0.98, 0.99, 1.00), smoothstep(-0.6, 0.8, refl.y));
      float spec1 = pow(max(dot(refl, L1), 0.0), 70.0), spec2 = pow(max(dot(refl, L2), 0.0), 40.0) * 0.5;
      vec3 base = inner * ia + coreCol * coreG * 0.9 + glow * pal(0.2 + t * 0.02);
      col = base * (1.0 - fres * 0.55) + film * fres * 0.9 + env * fres * 0.35 + (spec1 + spec2) * vec3(1.0);
      col += mix(vec3(0.78, 0.84, 1.00), pal(0.66 + n.y * 0.15), 0.5) * 0.6;
      alpha = clamp(0.26 + ia * 0.55 + coreG * 0.5 + fres * 0.7 + spec1 + spec2 + glow * 0.5, 0.0, 1.0);
    } else {
      /* мягкий край без «лесенки» */
      float e = 1.0 - smoothstep(0.0, 0.03, md);
      col = (pal(0.7 + t * 0.01) * 0.9 + 0.1) * e * 0.6; alpha = e * 0.5;
    }
  }
  col = clamp(col, 0.0, 1.0);
  gl_FragColor = vec4(col * alpha, alpha);
}`;

  const sh = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src); gl.compileShader(s);
    return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
  };
  const vs = sh(gl.VERTEX_SHADER, VERT), fs = sh(gl.FRAGMENT_SHADER, FRAG);
  if (!vs || !fs) return useCss();
  const prog = gl.createProgram();
  gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return useCss();
  gl.useProgram(prog);
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, "a");
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const U = (n) => gl.getUniformLocation(prog, n);
  const uRes = U("uRes"), uT = U("uT"), uM = U("uM"), uHover = U("uHover"), uAppear = U("uAppear");
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); useCss(); });

  /* размер: чем слабее устройство, тем ниже разрешение (подстраивается само) */
  let quality = Math.min(window.devicePixelRatio || 1, 1.5) * (innerWidth < 700 ? 0.7 : 0.85);
  const resize = () => {
    const size = Math.max(160, root.clientWidth);
    const px = Math.min(700, Math.round(size * quality));
    if (canvas.width !== px) { canvas.width = px; canvas.height = px; }
    gl.viewport(0, 0, px, px);
  };
  resize();
  addEventListener("resize", () => { resize(); if (reduce) draw(2.4); });

  /* курсор и наведение */
  let tmx = 0, tmy = 0, mx = 0, my = 0, th = 0, hv = 0, appearT0 = 0;
  if (fine && !reduce) {
    addEventListener("mousemove", (e) => {
      const r = root.getBoundingClientRect();
      tmx = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width - 0.5) * 2));
      tmy = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height - 0.5) * 2));
    }, { passive: true });
    root.addEventListener("mouseenter", () => { th = 1; });
    root.addEventListener("mouseleave", () => { th = 0; });
  }

  const draw = (t, appear = 1) => {
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(uRes, canvas.width, canvas.height);
    gl.uniform1f(uT, t); gl.uniform2f(uM, mx, my); gl.uniform1f(uHover, hv); gl.uniform1f(uAppear, appear);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  if (reduce) { draw(2.4); root.classList.add("is-on"); return; }

  /* цикл: не чаще ~40 кадров/с, пауза вне экрана и в фоновой вкладке, автоподбор качества */
  let visible = true, last = 0, acc = 0, frames = 0;
  if ("IntersectionObserver" in window) new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(root);
  const loop = (now) => {
    if (dead) return;
    requestAnimationFrame(loop);
    if (!visible || document.hidden) { last = 0; return; }
    if (last && now - last < 24) return;
    const dt = last ? now - last : 16;
    last = now;
    if (!appearT0) appearT0 = now;
    mx += (tmx - mx) * 0.05; my += (tmy - my) * 0.05; hv += (th - hv) * 0.05;
    const a = Math.min(1, (now - appearT0) / 2200), appear = 1 - Math.pow(1 - a, 3);
    draw(now / 1000, appear);
    if (a < 0.05) root.classList.add("is-on");
    acc += dt; frames++;
    if (frames === 45) {
      const avg = acc / frames; acc = 0; frames = 0;
      if (avg > 34) { quality *= 0.78; if (quality < 0.42) { useCss(); return; } resize(); }
    }
  };
  requestAnimationFrame(loop);
})();
