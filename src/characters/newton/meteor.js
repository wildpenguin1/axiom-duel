'use strict';
// Analytic sphere in camera space. The fragment shader samples rotating molten strata
// in 3D; the shock front and ejecta have their own ground-space timelines.
let renderCore;
function makeCore() {
  const layer = document.createElement('canvas');
  layer.width = 960;
  layer.height = 540;
  const gl = layer.getContext('webgl', {
    alpha: true,
    depth: false,
    antialias: false,
    premultipliedAlpha: false,
  });
  if (!gl) return null;
  const prog = gl.createProgram();
  function add(type, source) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, source);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(sh));
    gl.attachShader(prog, sh);
  }
  add(gl.VERTEX_SHADER, 'attribute vec2 xy;void main(){gl_Position=vec4(xy,0.,1.);}');
  add(
    gl.FRAGMENT_SHADER,
    `precision highp float;
 uniform vec3 info;
 float h(vec3 p){
 p=fract(p*.1031);p+=dot(p,p.zyx+33.33);return fract((p.x+p.y)*p.z);
 }
 float n(vec3 p){
 vec3 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
 vec3 d=vec3(0.,1.,0.);
 return mix(mix(mix(h(i),h(i+d.yxx),u.x),mix(h(i+d.xyx),h(i+d.yyx),u.x),u.y),
 mix(mix(h(i+d.xxy),h(i+d.yxy),u.x),mix(h(i+d.xyy),h(i+d.yyy),u.x),u.y),u.z);
 }
 float rock(vec3 p){
 return .51*n(p)+.26*n(p*2.15)+.14*n(p*4.3)+.065*n(p*9.)+.035*n(p*21.);
 }
 void main(){
 float t=info.x;
 vec2 q=(vec2(gl_FragCoord.x,540.-gl_FragCoord.y)/.75-vec2(640.,info.y))/info.z;
 float l=length(q);
 if(l>1.26)discard;
 float vapor=n(vec3(q*vec2(28.,6.),t*2.1)+vec3(0.,t*4.,0.));
 float edge=l+.017*(n(vec3(q*30.,t*.34))-.5);
 if(edge>=1.){
 float f=(edge-1.)*(8.+vapor*13.);
 gl_FragColor=vec4(1.,.13+.76*exp(-f*4.),.027+exp(-f*7.),max(0.,1.-f*.64));return;
 }
 vec3 norm=vec3(q,sqrt(max(0.,1.-l*l)));
 float a=t*.28+.2;vec3 p=norm;p.yz=mat2(cos(a),-sin(a),sin(a),cos(a))*p.yz;p.x+=t*.04;
 float cr=rock(p*4.);
 float v=rock(p*11.+cr*.94);
 float fiss=abs(cr-.53+.14*(v-.5));
 float lava=(.015+.007*sin(t*6.+v*14.))/(.005+fiss);
 lava+=.32*pow(v,3.)+.85*pow(l,8.);
 float shine=pow(l,14.)*(1.1+vapor)+pow(l,3.)*.22;
 vec3 basalt=vec3(.105,.061,.093)*(.4+v*1.44)+vec3(.13,.10,.11)*floor(v*5.)*.21;
 vec3 heat=vec3(1.28,.22,.016)*lava*lava+vec3(.64,.11,.01)*lava;
 vec3 col=basalt+heat+vec3(1.,.39,.048)*shine+vec3(.1,.23,.42)*max(0.,lava-1.48);
 gl_FragColor=vec4(col,1.);
 }`,
  );
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw Error('meteor shader');
  gl.useProgram(prog);
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const pos = gl.getAttribLocation(prog, 'xy'),
    info = gl.getUniformLocation(prog, 'info');
  gl.enableVertexAttribArray(pos);
  gl.vertexAttribPointer(pos, 2, gl.FLOAT, false, 0, 0);
  return (t, y, r) => {
    if (gl.isContextLost()) return false;
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform3f(info, t, y, r);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    c.drawImage(layer, 0, 0, 1280, 720);
    return true;
  };
}
function fallbackCore(t, y, r) {
  c.save();
  c.translate(640, y);
  c.rotate(t * 0.16);
  const gr = c.createRadialGradient(0, 0, r * 0.12, 0, 0, r);
  ['#1d1021', '#55172a', '#9c2816', '#ff5216', '#ffe481'].forEach((v, i) =>
    gr.addColorStop([0, 0.6, 0.87, 0.97, 1][i], v),
  );
  ring(0, 0, r, r, '#fff2b8', 6, gr);
  c.clip();
  for (let j = 0; j < 156; j++) {
    const a = hash(j) * tau,
      l = r * Math.sqrt(hash(j + 96)),
      x = Math.cos(a) * l,
      h = Math.sin(a) * l;
    const s = r * (0.035 + hash(j + 55) * 0.15) * (1 - (0.5 * l) / r);
    const p = Array.from({ length: 7 }, (_, k) => [
      x + s * Math.cos(k * 0.91),
      h + s * Math.sin(k * 0.91) * (0.54 + hash(j + k) * 0.52),
    ]);
    path(p, ['#3d1f26', '#611c20', '#271629', '#49202a'][j % 4], '#f84a13', 3);
    if (j % 4 === 0) path(p.slice(2, 5), null, gold, 1.8 + Math.sin(t * 5 + j));
  }
  c.restore();
}
function meteor(a) {
  const t = a.t,
    arrival = progress(t, 0, 0.86),
    collision = progress(t, 0.84, 1.38),
    burn = progress(t, 0.87, 2.53);
  const alpha = progress(t, 0, 0.18) * (1 - progress(t, 3.54, 0.7));
  c.save();
  c.globalAlpha = alpha * 0.93;
  rect(0, 0, 1280, 720, grad(0, 670, '#020321', '#480f28'));
  for (let i = 0; i < 98; i++) {
    const d = hash(i + 126) * 6.28,
      p = (hash(i) + t * 0.19) % 1;
    const x = 640 + Math.cos(d) * 820 * p,
      y = 218 + Math.sin(d) * 560 * p;
    path(
      [
        [x, y],
        [x + 1, y + 1],
        [x - Math.cos(d) * 19, y - Math.sin(d) * 13],
      ],
      i % 2 ? gold : white,
    );
  }
  const r = 80 + 684 * arrival ** 2 + 182 * collision;
  const y = -175 + arrival * 653 - r + collision * 194;
  glow(640, y, r * 1.38, '#ff5414', 0.94);
  if (renderCore === undefined) {
    try {
      renderCore = makeCore();
    } catch {
      renderCore = null;
    }
  }
  c.save();
  c.globalAlpha *= 1 - progress(t, 2.19, 1.15);
  if (t < 3.34) {
    if (!renderCore || !renderCore(t, y, r)) fallbackCore(t, y, r);
    for (let i = 0; i < 78; i++) {
      const phase = i * 2.4,
        base = phase + 0.22 * t,
        w = (hash(i + 5) + t * 1.8) % 1;
      const fn = (s) => {
        const theta = base + 0.06 * Math.sin(phase + s * 5 + t * 7);
        return [
          640 + Math.cos(theta) * r * (0.986 + 0.14 * s),
          y + Math.sin(theta) * r * (0.98 + 0.027 * s) - s * r * 0.41,
        ];
      };
      ribbon(fn, 0.01, w, 18 * (1 - w), i % 3 ? '#ffcb5188' : '#ff351ac9', 8);
    }
  }
  c.restore();
  if (t > 0.81) {
    const pulse = 1 - ((t - 0.81) % 0.6) / 0.6;
    glow(640, 515, 955, '#ff5d13', 0.92, 0.29);
    glow(640, 486, 901, '#ffca5b', 0.85 * pulse, 0.065);
    for (let j = 0; j < 34; j++) {
      const x = 1280 * hash(j + 2),
        l = clamp((t - 0.81 - abs(x - 640) / 1650) * 2, 0, 1);
      const h = (127 + hash(j + 1) * 315) * l * (0.63 + 0.24 * Math.sin(j + 8 * t) + 0.25 * pulse);
      const fn = (s) => [x + (x - 640) * 0.29 * s + 32 * Math.sin(9 * s + j + 9 * t) * s, 582 - h * s];
      ribbon(fn, 0, l, 46, '#ff461cb0', 11);
      ribbon(fn, 0, l * 0.8, 21, '#ffd966eb', 10);
    }
    for (let i = 0; i < 124; i++) {
      const p = (t * (0.34 + hash(i) * 0.55) + hash(i + 7)) % 1,
        x = hash(i + 194) * 1380 - 50 + (p - 0.5) * (i % 2 ? -152 : 152),
        h = 594 - p * 632;
      const w = 2 + hash(i + 15) * 9;
      path(
        [
          [x, h],
          [x + w * 0.71, h - 4],
          [x + w, h + 2],
          [x + 13, h + w * 3],
        ],
        i % 4 ? '#ffc266' : '#201429',
      );
    }
    for (let j = 0; j < 4; j++) shock(640, 516, 1010, progress(t, 0.84 + j * 0.6, 0.87), false);
    rect(0, 541, 1280, 179, grad(541, 720, '#fd592700', '#5a1b2c'));
    if (burn > 0.6) glow(640, 565, 730, '#ff5a1c', 0.55 * (1 - burn), 0.12);
  }
  c.restore();
}

module.exports = meteor;
