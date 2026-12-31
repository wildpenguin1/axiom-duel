// The scene and its props stay in Canvas2D. Render only the jointed actor on a shared transparent surface.
const portraitRig = (() => {
  const { box, cols, rows, stride, patterns } = portraitData;
  const rad = Math.PI / 180,
    { sin, cos } = Math;
  const identity = [1, 0, 0, 1, 0, 0];
  function hinge(m, x, y, degrees, dx = 0, dy = 0) {
    const s = sin(degrees * rad),
      r = cos(degrees * rad);
    const [a, b, c, d, e, f] = m;
    const A = a * r + c * s,
      B = b * r + d * s,
      C = c * r - a * s,
      D = d * r - b * s;
    return [
      A,
      B,
      C,
      D,
      e + (a - A) * x + (c - C) * y + a * dx + c * dy,
      f + (b - B) * x + (d - D) * y + b * dx + d * dy,
    ];
  }
  function point([a, b, c, d, e, f], x, y) {
    return [a * x + c * y + e, b * x + d * y + f];
  }
  function pose(key, fx) {
    const {
      bone: [x, y, nx, ny],
      arm,
      other,
      cloth,
    } = patterns[key];
    const { t, breath: b, beat: p, trail: f, accent: z, recoil: r, prepare: u, look: l, follow: g } = fx;
    const idle = 0.36 * sin(1.69 * t + 0.38),
      late = sin(1.69 * t - 0.18);
    // Spine and neck lead at different times. The wrist can overshoot and settle
    // even while the elbow holds. Angles are LOCAL, in degrees.
    const act = {
      impact: () => [
        -1.3 * p + 0.8 * l,
        4 * f - 3.6 * l + 1.3 * idle,
        4 * p + 1.3 * b,
        -4 * f,
        -2 * r,
        -4 * p,
        4 * f,
        0,
      ],
      cosmos: () => [
        1.4 * l,
        -6 * p + 5 * g + 2 * b,
        -5.5 * p + 3 * l,
        -12 * p + 8 * u + 6 * l + 3 * idle,
        9 * r - 5 * l,
        5 * f,
        -3 * g,
        0,
      ],
      scholar: () => [
        0.4 * b,
        4.3 * f - 3.1 * l + 1.1 * idle,
        -1.4 * p,
        -1.8 * z + 2 * l,
        4 * r - 2 * g,
        1.5 * l,
        -2 * l,
        0,
      ],
      relativity: () => [
        -1.5 * p,
        6 * p - 3.5 * g + 1.4 * idle,
        7 * p - 3 * l + 1.1 * b,
        9 * f + 5 * z - 6 * u - 5 * g + 2 * b,
        -6 * f,
        3 * l,
        2 * g,
        0,
      ],
      gaPortrait: () => [
        1.5 * p - 1 * l,
        -5 * f + 4 * l + 1.3 * idle,
        5 * p - 2 * u + 1 * b,
        2 * f - 4 * l,
        0,
        -5 * l + 2 * g,
        -3 * g,
        0,
      ],
      mePortrait: () => [
        1.8 * p,
        -6 * f + 4 * l + 1.2 * b,
        -5 * p + 3 * u + 1 * b,
        -9 * p + 4 * r + 6 * g + 1.7 * idle,
        6 * f - 4 * r,
        4 * l,
        -4 * g,
        0,
      ],
      daHero: () => [
        -1.4 * p,
        5.3 * f - 4 * l + 1.2 * idle,
        3 * p - 3 * l + 1 * b,
        -11 * p + 3 * u + 5 * g - 1.5 * b,
        3 * f,
        -3 * l,
        -3 * g,
        0,
      ],
      teCover: () => [
        1.4 * p,
        -5.2 * f + 3 * l + 1.6 * b,
        5 * p - 3 * l,
        -12 * p + 5 * r + 6 * g + 2 * idle,
        5 * f,
        3 * f,
        -2 * p + 3 * l,
        1.6 * r,
      ],
      skPortrait: () => [
        -0.92 * p + 0.69 * l,
        -1.1 * f + 2.2 * l + 0.5 * idle,
        3.3 * p - 1.8 * u + 0.52 * b,
        4.3 * p - 1.4 * u + 1.18 * late,
        3.5 * f - 3 * r - 2 * u,
        -0.93 * g + 0.45 * b,
        -3.6 * l + 0.55 * idle,
        3 * g,
      ],
      vnPortrait: () => [
        -1.5 * p,
        4.5 * f - 5 * l + 1.4 * idle,
        8 * p - 3 * u - 3 * l + 1 * b,
        -19 * p + 12 * r + 7 * g + 2.4 * idle,
        4 * f,
        3 * l,
        -6 * g,
        0,
      ],
      atSplash: () => [
        -2.7 * p + 1.2 * l,
        5.4 * f - 4.4 * l + 1.5 * b,
        -7 * p + 3 * u + 3 * l + 0.9 * b,
        13 * p - 8 * u - 9 * l + 2 * r + 1.5 * idle,
        -6 * f + 4 * g,
        2 * p,
        -3 * p,
        0,
      ],
      atCandy: () => [
        -2.4 * p + 1.6 * l,
        7 * f - 6 * l + 2 * idle,
        -6 * p + 4 * u + 6 * l + 2 * b,
        12 * p - 10 * u - 11 * g + 4 * idle,
        -11 * f + 6 * r,
        6.5 * p - 4 * l,
        8 * f - 6 * g,
        5 * r,
      ],
    }[key]();
    const gesture = fx.action;
    const [body, chin, upper, flex, C, D, E, F] = act;
    const lean = body + gesture.lean,
      nod = chin * 0.71 + gesture.nod;
    const A = upper + gesture.lift,
      B = flex + gesture.turn;
    const seated = key === 'scholar';
    const spine = hinge(
      identity,
      x,
      y,
      lean * (seated ? 0.74 : 0.62),
      seated ? 0.65 * b : 0,
      (seated ? 0.42 : 0.74) * (-b + 0.73 * u - 0.46 * p),
    );
    // Side inclination rotates the skull about the top of the neck. No separate
    // translation of the face, and no scale applied to a bone in any pose.
    const head = hinge(spine, nx, ny, nod * (seated ? 0.42 : 0.67));
    const bones = [identity, spine, head];
    function chain([ax, ay, ex, ey, wx, wy], upperAngle, flexion, wrist) {
      const upper = hinge(spine, ax, ay, upperAngle);
      const lower = hinge(upper, ex, ey, flexion);
      bones.push(upper, lower, hinge(lower, wx, wy, wrist));
    }
    // Solve the two fixed-length links using the wrist target and the elbow
    // branch in the original drawing. Never switch branches to reach a prop.
    function grasp([ax, ay, ex, ey, wx, wy], target) {
      const [a, b] = point(spine, ax, ay),
        [u, v] = point(target, wx, wy);
      const l = Math.hypot(ex - ax, ey - ay),
        r = Math.hypot(wx - ex, wy - ey);
      const d = Math.hypot(u - a, v - b);
      const bend = (ex - ax) * (wy - ay) - (ey - ay) * (wx - ax);
      const angle =
        Math.atan2(v - b, u - a) -
        Math.sign(bend) * Math.acos(Math.max(-1, Math.min(1, (l * l + d * d - r * r) / (2 * l * d))));
      const elbowX = a + l * cos(angle),
        elbowY = b + l * sin(angle);
      const upper = hinge(
        spine,
        ax,
        ay,
        (angle - Math.atan2(ey - ay, ex - ax)) / rad - lean * (seated ? 0.74 : 0.62),
      );
      const lower = hinge(
        upper,
        ex,
        ey,
        (Math.atan2(v - elbowY, u - elbowX) - Math.atan2(wy - ey, wx - ex) - Math.atan2(upper[1], upper[0])) /
          rad,
      );
      bones.push(upper, lower, target);
    }
    let prop = identity;
    switch (key) {
      case 'atSplash':
        // The strip pivots at the reel. Both ends and its punched rows share one transform.
        prop = hinge(identity, 138, 175, gesture.drive);
        grasp(arm, prop);
        grasp(other, identity);
        break;
      case 'impact':
        prop = hinge(spine, 174, 128, 0.34 * b, 0, -2.2 * p + 1.04 * l - 0.68 * b + gesture.drive);
        grasp(arm, prop);
        grasp(other, prop);
        break;
      case 'teCover':
        chain(arm, A * 0.67, B * 0.64, C);
        grasp(other, bones[4]);
        break;
      case 'scholar':
        grasp(arm, identity);
        grasp(other, identity);
        break;
      case 'vnPortrait':
        chain(arm, A * 0.78, B * 0.72, C);
        grasp(other, identity);
        break;
      case 'daHero':
        chain(arm, A * 0.65, B * 0.45, C);
        prop = bones[5];
        // The far arm is almost straight in projection. Close the elbow
        // on the recovery instead of extending through the straight pose.
        chain(other, D * 0.6, -E * 0.6, F);
        break;
      case 'atCandy':
        chain(arm, A - 2 * p + u - 4 * gesture.drive, B + 4 * p - 2 * u + 8 * gesture.drive, C);
        chain(other, D * 0.57, E * 0.48, F * 0.8);
        prop = hinge(identity, 145, 162, -3.8 * f + 2.7 * l + 1.2 * b);
        break;
      case 'mePortrait':
        chain(arm, A * 0.72, B * 0.56, C);
        chain(other, D * 0.71, E * 0.74, F);
        break;
      case 'relativity':
        chain(arm, A * 0.65, B * 0.61, C);
        chain(other, D * 0.71, E * 0.74, F);
        break;
      default:
        chain(arm, A * 0.78, B * 0.76, C + gesture.wrist);
        chain(other, D * 0.71, E * 0.74, F);
    }
    cloth.forEach(([ax, ay, amplitude], i) => {
      const sway =
        0.48 * sin(t * 2.25 - i * 0.87) +
        0.22 * sin(t * 3.3 - i) +
        0.58 * f -
        0.58 * p +
        0.54 * g -
        0.38 * l +
        0.23 * late;
      const parent = key === 'daHero' && !i ? head : key === 'gaPortrait' && !i ? bones[3] : key === 'skPortrait' && !i ? bones[4] : spine;
      bones.push(hinge(parent, ax, ay, sway * amplitude));
    });
    bones.push(prop);
    return bones;
  }

  // Build-time skin weights are decoded only when a character becomes visible.
  function mesh(key) {
    const weights = atob(portraitData.weights[key]);
    const vertices = new Float32Array((cols + 1) * (rows + 1) * stride);
    let pos = 0,
      i = 0;
    for (let j = 0; j <= rows; j++)
      for (let k = 0; k <= cols; k++) {
        vertices[i++] = box[0] + (box[2] * k) / cols;
        vertices[i++] = box[1] + (box[3] * j) / rows;
        let left = 4095,
          code;
        while ((code = weights.charCodeAt(pos++)) < 240) {
          const v = (code & 15) * 256 + weights.charCodeAt(pos++);
          vertices[i + (code >> 4)] = v / 4095;
          left -= v;
        }
        vertices[i + code - 240] = left / 4095;
        i += 12;
      }
    if (pos !== weights.length) throw Error('Portrait skin is incomplete');
    return vertices;
  }
  function create(surface) {
    surface.width = 1344;
    surface.height = 756;
    const gl = surface.getContext('webgl', {
      alpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      premultipliedAlpha: true,
    });
    if (!gl) return;
    const program = gl.createProgram();
    function shader(type, source) {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, source);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(sh));
      gl.attachShader(program, sh);
      gl.deleteShader(sh);
    }
    const terms = Array.from(
      { length: 12 },
      (_, i) => 'm[' + i + ']*w' + (i >> 2) + '[' + (i % 4) + ']',
    ).join('+');
    shader(
      gl.VERTEX_SHADER,
      `
 attribute vec2 p; attribute vec4 w0,w1,w2;
 uniform vec4 box; uniform mat3 m[12]; varying vec2 uv;
 void main(){
 uv=(p-box.xy)/box.zw;
 vec3 v=(${terms})*vec3(p,1.);
 gl_Position=vec4((v.xy-vec2(180.,101.25))/vec2(189.,-106.3125),0.,1.);
 }`,
    );
    shader(
      gl.FRAGMENT_SHADER,
      `
 precision highp float; uniform vec4 box; uniform sampler2D img; varying vec2 uv;
// Gaze is confined to the eye opening. Keep the socket, the frame of
// the glasses and both lid contours in the skull's rigid coordinate frame.
uniform vec4 eyeA, eyeB, direction;
// Sample local skin below the inked lash line. The upper lid follows the
// curvature of the socket, staying in the head's texture coordinates.
uniform float lid;
vec4 blink(vec4 base,vec2 p,vec4 eye,float angle){
 vec2 axis=vec2(cos(angle),sin(angle)),down=vec2(-axis.y,axis.x);
 vec2 d=vec2(dot(p-eye.xy,axis),dot(p-eye.xy,down))/eye.zw;
 if(abs(d.x)>1.09 || abs(d.y)>2.1)return base;
 float arch=max(0.,1.-d.x*d.x);
 float open=-1.12*arch;
 float edge=mix(open,.88*arch,lid);
 float alpha=(1.-smoothstep(.88,1.08,abs(d.x)))*smoothstep(0.,.23,lid);
 float mask=smoothstep(open-.65,open-.1,d.y)*(1.-smoothstep(edge-.09,edge+.22,d.y));
 float slide=clamp((edge-d.y)/max(.01,edge-open+.48),0.,1.);
 float offset=2.31+.47*slide;
 vec2 skin=p+down*(offset-d.y)*eye.w;
 vec4 shaded=texture2D(img,(skin-box.xy)/box.zw);
 shaded.rgb*=.47+.23*sin(3.14159*slide);
 float lash=1.-smoothstep(.02,.28,abs(d.y-edge));
 return mix(mix(base,shaded,alpha*mask),vec4(.104,.05,.04,1.),alpha*lash*.91);
}
vec2 glance(vec2 p,vec4 eye,float angle){
 vec2 axis=vec2(cos(angle),sin(angle));
 vec2 up=vec2(-axis.y,axis.x);
 vec2 d=vec2(dot(p-eye.xy,axis),dot(p-eye.xy,up))/eye.zw;
 float mask=1.-smoothstep(.46,1.,dot(d,d));
 return mask*(axis*eye.z*direction.x*.275+up*eye.w*direction.y*.34);
}
void main(){
 vec2 p=box.xy+uv*box.zw;
 vec2 shift=vec2(0.);
 if(eyeA.z>0. && abs(p.y-eyeA.y)<24. && abs(p.x-eyeA.x)<48.){
    shift=glance(p,eyeA,direction.z)+glance(p,eyeB,direction.w);
 }
 vec4 color=texture2D(img,uv-shift/box.zw);
 if(lid>0. && abs(p.y-eyeA.y)<10. && abs(p.x-eyeA.x)<36.){
   color=blink(color,p,eyeA,direction.z);
   color=blink(color,p,eyeB,direction.w);
 }
 gl_FragColor=color;
}`,
    );
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    const indices = new Uint16Array(rows * cols * 6);
    for (let j = 0, n = 0; j < rows; j++)
      for (let k = 0; k < cols; k++) {
        const a = j * (cols + 1) + k,
          b = a + cols + 1;
        indices.set([a, b, a + 1, a + 1, b, b + 1], n);
        n += 6;
      }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    const locations = ['p', 'w0', 'w1', 'w2'].map((k) => gl.getAttribLocation(program, k));
    const bounds = gl.getUniformLocation(program, 'box'),
      mat = gl.getUniformLocation(program, 'm[0]');
    const matrices = new Float32Array(108),
      cache = new Map();
    const loc = (name) => gl.getUniformLocation(program, name),
      eyeA = loc('eyeA'),
      eyeB = loc('eyeB'),
      direction = loc('direction'),
      lid = loc('lid');
    return (key, img, bones, fx) => {
      const { eyes, action } = fx;
      for (let i = 0; i < 2; i++) {
        const [x, y, w, h] = eyes[i] || [0, 0, 0, 1];
        gl.uniform4f(i ? eyeB : eyeA, x, y, w, h);
      }
      gl.uniform4f(direction, action.gazeX, action.gazeY, eyes[0]?.[4] || 0, eyes[1]?.[4] || 0);
      gl.uniform1f(lid, fx.lid || 0);
      if (gl.isContextLost()) return;
      let item = cache.get(key);
      if (!item) {
        if (cache.size >= 2) {
          const old = cache.keys().next().value,
            entry = cache.get(old);
          gl.deleteBuffer(entry.buffer);
          gl.deleteTexture(entry.tex);
          cache.delete(old);
        }
        item = { tex: gl.createTexture(), buffer: gl.createBuffer() };
        gl.bindTexture(gl.TEXTURE_2D, item.tex);
        for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
          gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
        gl.bindBuffer(gl.ARRAY_BUFFER, item.buffer);
        gl.bufferData(gl.ARRAY_BUFFER, mesh(key), gl.STATIC_DRAW);
        if (gl.getError() !== gl.NO_ERROR) throw Error('Portrait texture or vertex upload failed');
        cache.set(key, item);
      }
      gl.bindTexture(gl.TEXTURE_2D, item.tex);
      gl.bindBuffer(gl.ARRAY_BUFFER, item.buffer);
      locations.forEach((loc, i) => {
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc, i ? 4 : 2, gl.FLOAT, false, 4 * stride, i ? (4 * i - 2) * 4 : 0);
      });
      bones.forEach(([a, b, c, d, e, f], i) => matrices.set([a, b, 0, c, d, 0, e, f, 1], 9 * i));
      gl.uniform4fv(bounds, box);
      gl.uniformMatrix3fv(mat, false, matrices);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawElements(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, 0);
      return surface;
    };
  }
  let render;
  function stage(key, actor, fx) {
    const bones = pose(key, fx);
    let image;
    try {
      if (render === undefined) {
        render = null;
        if (typeof document !== 'undefined') {
          const canvas = document.createElement('canvas');
          canvas.addEventListener('webglcontextlost', (e) => e.preventDefault());
          canvas.addEventListener('webglcontextrestored', () => {
            render = undefined;
          });
          render = create(canvas) || null;
        }
      }
      image = render?.(key, actor, bones, fx);
    } catch (error) {
      console.warn('Portrait renderer unavailable', error);
      render = null;
    }
    // A lost graphics context must never leave a hand or eyelid floating in space.
    return {
      draw() {
        if (image) c.drawImage(image, -9, -5.0625, 378, 212.625);
        else c.drawImage(actor, ...box);
      },
      attach(i, fn) {
        if (!fn) return;
        c.save();
        if (image) c.transform(...bones[i]);
        fn();
        c.restore();
      },
      at(i, x, y) {
        return image ? point(bones[i], x, y) : [x, y];
      },
    };
  }
  return { stage, pose, mesh, point };
})();
