// Keep controller state local to this window. All actions follow the same game and LAN paths as touch.
(() => {
  const layouts = {
    xbox: { title: 'Xbox', labels: ['X', 'Y', 'B', 'RB', 'A'], start: '菜单' },
    ps: { title: 'PlayStation', labels: ['□', '△', '○', 'R1', '×'], start: 'OPTIONS' },
    standard: { title: '标准手柄', labels: ['左', '上', '右', 'R1', '下'], start: '开始' },
  };
  function family(id) {
    if (/054c|dualshock|dualsense|playstation|sony|\bps[345]\b/i.test(id)) return 'ps';
    if (/045e|xbox|xinput/i.test(id)) return 'xbox';
    return 'standard';
  }
  const buttons = [2, 3, 1, 5, 0];
  const history = new Map(),
    held = new Set();
  // XInput can post both edges of a quick tap between animation frames.
  const pending = [];
  let native = null,
    owner,
    layout,
    lastMenu,
    focus,
    repeat = 0,
    direction = '',
    suspended = false;
  let previousMouse;
  window.chrome.webview.addEventListener('message', ({ data }) => {
    if (typeof data !== 'string' || !data.startsWith('pad ')) return;
    const [, mask, x, y] = data.split(' ').map(Number);
    if (mask < 0) {
      native = null;
      pending.length = 0;
      return;
    }
    const state = { id: 'XInput', index: -1, axes: [x / 32768, y / 32768], mask };
    if (suspended || document.hidden) return;
    const tail = pending.length - 1;
    if (tail >= 0 && pending[tail].mask === mask) pending[tail] = state;
    else if (tail < 0 && native?.mask === mask) native = state;
    else {
      if (pending.length === 16) pending.shift();
      pending.push(state);
    }
  });

  function release() {
    if (pointers.delete('pad-stick') && scene === 'fight') move();
    for (const key of held) {
      pointers.delete('pad-' + key);
      if (scene === 'fight') syncAction(key);
    }
    held.clear();
    direction = '';
  }
  function mouseMode() {
    if (layout) release();
    layout = null;
    focus = null;
    direction = '';
  }
  window.addEventListener(
    'keydown',
    (e) => {
      if (!e.repeat) mouseMode();
    },
    true,
  );
  window.addEventListener('pointerdown', mouseMode, true);
  window.addEventListener('pointermove', (e) => {
    if (!previousMouse || Math.hypot(e.clientX - previousMouse.x, e.clientY - previousMouse.y) > 4) {
      previousMouse = { x: e.clientX, y: e.clientY };
      if ((e.movementX || e.movementY) && !held.size && !pointers.has('pad-stick')) mouseMode();
    }
  });
  window.addEventListener('blur', () => {
    suspended = true;
    pending.length = 0;
    release();
  });
  window.addEventListener('focus', () => {
    suspended = false;
  });
  function sample(device) {
    let mask = device.mask ?? 0;
    if (device.buttons) {
      for (let i = 0; i < 16; i++) if (device.buttons[i]?.pressed) mask |= 1 << i;
    }
    const dx = +!!(mask & 32768) - +!!(mask & 16384),
      dy = +!!(mask & 8192) - +!!(mask & 4096);
    let x = device.axes[0] || 0,
      y = device.axes[1] || 0;
    const r = Math.hypot(x, y),
      scale = r <= 0.2 ? 0 : Math.min(1, (r - 0.2) / 0.75) / r;
    x *= scale;
    y *= scale;
    if (dx || dy) {
      x = dx;
      y = dy;
    }
    return { x, y, mask };
  }

  function fight(input, pressed) {
    if (pressed(9)) {
      pause();
      release();
      return;
    }
    const { x, y, mask } = input;
    if (x || y) {
      pointers.set('pad-stick', { key: 'joy', x: joy.x + x * 62, y: joy.y + y * 62 });
      move();
    } else if (pointers.delete('pad-stick')) move();
    if (game.end) return;
    buttons.forEach((button, i) => {
      const key = controls[i][0],
        on = !!(mask & (1 << button));
      if (on && pressed(button)) {
        held.add(key);
        pointers.set('pad-' + key, { key });
        syncAction(key);
      } else if (!on && held.delete(key)) {
        pointers.delete('pad-' + key);
        syncAction(key);
      }
    });
  }

  function target() {
    // Resolve against this frame's buttons; no saved callbacks survive a transition.
    const group = scene + ':' + (lan.active ? lan.stage : '') + ':' + !!picker;
    if (!focus || group !== lastMenu) {
      lastMenu = group;
      const [x, y] =
        scene === 'menu'
          ? [277, 351]
          : scene === 'pause'
            ? [880, 573]
            : scene === 'select'
              ? draft.teams
                ? [180, 300]
                : [317, 476]
              : scene === 'lan'
                ? [420, 400]
                : [640, 570];
      focus = { x, y };
    }
    let best,
      score = Infinity;
    for (const h of hot) {
      const cost = Math.hypot(h.x - focus.x, h.y - focus.y);
      if (cost < score) {
        score = cost;
        best = h;
      }
    }
    if (best) focus = { x: best.x, y: best.y };
    return best;
  }

  function navigate(button, dir) {
    const dx = +(dir === 'right') - +(dir === 'left'),
      dy = +(dir === 'down') - +(dir === 'up');
    let best = Infinity;
    for (const h of hot) {
      const x = h.x - button.x,
        y = h.y - button.y;
      const ahead = x * dx + y * dy,
        side = Math.abs(x * dy - y * dx);
      if (ahead < 8) continue;
      const cost = ahead + 2.4 * side + (side * side) / ahead;
      if (cost < best) {
        best = cost;
        focus = { x: h.x, y: h.y };
      }
    }
  }

  function menu(input, pressed) {
    const { x, y } = input;
    const dir =
      Math.max(Math.abs(x), Math.abs(y)) < 0.44
        ? ''
        : Math.abs(x) > Math.abs(y)
          ? x < 0
            ? 'left'
            : 'right'
          : y < 0
            ? 'up'
            : 'down';
    const step = dir && (direction !== dir || time >= repeat);
    if (step) repeat = time + (direction === dir ? 0.15 : 0.35);
    direction = dir;
    if (picker) {
      if (pressed(1)) pickerKey('escape');
      else if (pressed(0)) pickerKey('enter');
      else if (pressed(2) && picker.random) pickCharacter(-1);
      else if (step) pickerKey('arrow' + dir);
      return;
    }
    if (scene === 'pause' && (pressed(1) || pressed(9))) {
      if (!lan.playing || lan.localPause) pause();
      return;
    }
    if (pressed(1)) {
      if (scene === 'end' && !lan.playing) scene = 'menu';
      else menuBack();
      return;
    }
    if (pressed(9) && scene === 'select') return acceptDraft();
    if (pressed(9) && scene === 'lan' && lan.stage === 'select') return lan.toggleReady();
    const button = target();
    if (!button) return;
    if (pressed(0)) {
      hot = [];
      button.fn();
    } else if (step) navigate(button, dir);
  }

  function poll() {
    let devices = [];
    try {
      devices = Array.from(navigator.getGamepads?.() || []).filter(
        (p) => p?.connected && p.mapping === 'standard',
      );
    } catch {
      /* XInput can still be used when browser input is unavailable. */
    }
    if (devices.some((p) => family(p.id) === 'xbox')) {
      // Never replay a second copy of an Xbox input when the standard API takes over.
      pending.length = 0;
      native = null;
    } else {
      if (pending.length) native = pending.shift();
      if (native) devices.push(native);
    }
    const ids = new Set(devices.map((p) => p.index + ':' + p.id));
    for (const id of history.keys()) if (!ids.has(id)) history.delete(id);
    if (owner && !ids.has(owner)) {
      owner = null;
      mouseMode();
    }
    for (const device of devices) {
      const id = device.index + ':' + device.id;
      const now = sample(device),
        old = history.get(id) || { x: 0, y: 0, mask: 0 };
      history.set(id, now);
      if (suspended || document.hidden) continue;
      const edge = now.mask & ~old.mask;
      const intent =
        edge ||
        (Math.hypot(now.x, now.y) > 0.1 &&
          (Math.hypot(old.x, old.y) <= 0.1 || Math.hypot(now.x - old.x, now.y - old.y) > 0.2));
      if (intent) {
        if (id !== owner) release();
        if (!layout) unlock();
        owner = id;
        layout = layouts[family(device.id)];
      }
      if (owner !== id || !layout) continue;
      const pressed = (index) => !!(edge & (1 << index));
      if (scene === 'fight' && !game.end) fight(now, pressed);
      else {
        if (held.size || pointers.has('pad-stick')) release();
        if (layout && !['resolve', 'finishing', 'fight'].includes(scene)) menu(now, pressed);
      }
    }
  }

  function draw() {
    if (!layout || picker || ['fight', 'resolve', 'finishing', 'art'].includes(scene)) return;
    const h = target();
    if (!h) return;
    c.save();
    c.strokeStyle = '#ffe099';
    c.shadowColor = '#ffb845';
    c.shadowBlur = 8;
    c.lineWidth = 3;
    for (const x of [-1, 1])
      for (const y of [-1, 1]) {
        const px = h.x + x * (h.w / 2 + 4),
          py = h.y + y * (h.h / 2 + 4);
        c.beginPath();
        c.moveTo(px - x * 15, py);
        c.lineTo(px, py);
        c.lineTo(px, py - y * 12);
        c.stroke();
      }
    c.restore();
  }
  function badge(i, x, y) {
    if (!layout || i === 3 || layout === layouts.standard) return false;
    const ps = layout === layouts.ps;
    const color = (
      ps
        ? ['#ff9fe6', '#62f9d8', '#ff818a', null, '#8ecbff']
        : ['#68ccff', '#ffda6e', '#ff8787', null, '#8ffb9d']
    )[i];
    if (!ps) {
      txt(layout.labels[i], x, y, 18, color);
      return true;
    }
    c.save();
    c.translate(x, y);
    c.strokeStyle = color;
    c.lineWidth = 2.3;
    c.lineJoin = 'round';
    c.lineCap = 'round';
    c.beginPath();
    if (i === 0) c.rect(-6, -6, 12, 12);
    if (i === 1) {
      c.moveTo(0, -7);
      c.lineTo(-7, 5.8);
      c.lineTo(7, 5.8);
      c.closePath();
    }
    if (i === 2) c.arc(0, 0, 6.4, 0, Math.PI * 2);
    if (i === 4) {
      c.moveTo(-5.5, -5.5);
      c.lineTo(5.5, 5.5);
      c.moveTo(-5.5, 5.5);
      c.lineTo(5.5, -5.5);
    }
    c.stroke();
    c.restore();
    return true;
  }
  window.desktopPad = {
    poll,
    draw,
    badge,
    get active() {
      return layout;
    },
  };
})();
