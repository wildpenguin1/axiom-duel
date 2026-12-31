// Local peers exchange ordered controller frames, never remote commands or game objects.
// P1/P2 keep identical simulation order. Camera and private effects use localSide().
function localSide() {
  return lan.playing ? lan.side : 0;
}
function duelSignature(g) {
  return JSON.stringify([
    g.end?.id,
    g.end?.art,
    Math.round(g.time * 60) || 0,
    g.lab?.signature(),
    ...g.f.map((f) => [
      f.hp,
      f.mp,
      Math.round(f.x * 100),
      Math.round(f.y * 100),
      Math.round(f.z * 100),
      f.a?.k,
      Math.round(f.escapeLag * 120),
      f.cd.map((n) => Math.round(n * 120)),
      f.g,
      f.space,
      f.domain?.bank,
      f.stock,
      f.dragScale,
      f.gates?.length,
      Math.round((f.dragTime || 0) * 120),
      f.character.signature?.(f),
    ]),
  ]);
}
const lan = {
  active: false,
  playing: false,
  open() {
    this.active = true;
    this.leave();
  },
  leave(message = '') {
    window.LocalMatch.close();
    this.playing = false;
    this.side = 0;
    this.scanFailed = false;
    this.stage = 'home';
    scene = 'lan';
    picker = null;
    this.message = message;
    this.rooms = new Map();
    this.addresses = [];
    this.peer = '';
    this.mine = this.theirs = null;
    this.rtt = null;
    this.ping = 0;
    this.revealAt = 0;
    this.reserve = null;
    this.ip = '';
    this.round = 0;
    this.nextPause = false;
    this.pad = null;
    this.remote = new Map();
    this.hashes = new Map();
    this.checks = new Map();
    keys.clear();
    pointers.clear();
    hot = [];
    if (bus && sound) bus.gain.value = 0.88;
  },
  back() {
    if (picker) {
      picker = null;
      return;
    }
    if (this.playing) {
      if (scene === 'fight' && !game.end) this.pause();
      else if (scene === 'pause' || scene === 'end') this.leave();
      return;
    }
    if (this.stage === 'home') {
      this.leave();
      this.active = false;
      scene = 'menu';
      return;
    }
    this.leave();
  },
  connect(request) {
    this.leave();
    this.side = request.startsWith('host') ? 0 : 1;
    this.stage = this.side === 0 ? 'host' : request === 'scan' ? 'scan' : 'join';
    this.mode = this.side === 0 ? Number(request.slice(-1)) : 0;
    window.LocalMatch.open(request);
  },
  key(k) {
    if (picker) {
      pickerKey(k);
      return;
    }
    if (k === 'escape') return this.back();
    if (k === 'enter' && this.stage === 'select') return this.toggleReady();
    if (this.stage === 'scan') {
      if (k === 'enter') return this.dial();
      if (k === 'backspace') this.ip = this.ip.slice(0, -1);
      else if (/^[.0-9]$/.test(k) && this.ip.length < 15) this.ip += k;
      this.message = '';
    }
  },
  dial() {
    const a = this.ip.split('.');
    if (
      a.length !== 4 ||
      a.some((v) => !/^\d{1,3}$/.test(v) || +v > 255) ||
      !(
        +a[0] === 10 ||
        (+a[0] === 192 && +a[1] === 168) ||
        (+a[0] === 172 && +a[1] >= 16 && +a[1] <= 31) ||
        (+a[0] === 169 && +a[1] === 254)
      )
    ) {
      this.message = '请输入房主显示的局域网 IPv4 地址';
      return;
    }
    this.connect(this.ip);
  },
  send(...fields) {
    window.LocalMatch.send(JSON.stringify(fields));
  },
  select() {
    this.stage = 'select';
    this.mine = this.theirs = null;
    this.ticket = this.peerTicket = this.revealAt = 0;
    this.confirmed = false;
    this.seats = Array(this.mode).fill(null);
    this.lastPing = 0;
    this.ping = 0;
  },
  choose(i) {
    if (this.mine) return;
    openPicker(
      '我的阵容   /   第 ' + (i + 1) + ' 位',
      heroes.indexOf(this.seats[i]),
      (idx) => {
        const other = this.seats.indexOf(heroes[idx]);
        if (other >= 0) this.seats[other] = this.seats[i];
        this.seats[i] = heroes[idx] ?? null;
      },
      true,
    );
  },
  toggleReady() {
    if (this.mine) this.cancelReady();
    else this.ready();
  },
  ready() {
    if (this.stage !== 'select' || this.mine || picker) return;
    this.mine = shuffleTeam(heroes, this.seats, this.seats.map(Boolean));
    this.send('ready', ++this.ticket);
    this.lockPair();
  },
  cancelReady() {
    if (this.stage !== 'select' || !this.mine || this.revealAt) return;
    this.mine = null;
    this.send('withdraw', this.ticket);
  },
  // Both peers confirm the same pair of ready tickets before either exposes
  // a lineup. This makes a withdrawal crossing a peer's Ready harmless.
  lockPair() {
    if (!this.mine || !this.theirs || this.revealAt) return;
    this.send('lock', this.ticket, this.peerTicket);
    this.revealAt = time + 10;
  },
  nextFighter() {
    if (game.next?.both || game.next?.loser === this.side) {
      const index = game.relay.index[this.side] + 1;
      this.send('replacement', this.round, index, this.mine[index]);
    }
  },
  canAdvance() {
    if (game.next.loser === this.side) return true;
    const index = game.relay.index[1 - this.side] + 1;
    if (!this.reserve) {
      if (game.fall.ground > 12) this.leave('等待换人超时，请重新建房。');
      return false;
    }
    if (game.relay.teams[1 - this.side][index] !== this.reserve) return this.invalid();
    this.reserve = null;
    return true;
  },
  launch(opponent) {
    const teams = this.side ? [opponent, this.mine] : [this.mine, opponent];
    this.revealAt = 0;
    this.playing = true;
    this.stage = 'game';
    if (this.mode === 1) choices.splice(0, 2, ...teams.map((a) => a[0]));
    start(
      false,
      false,
      this.mode === 3
        ? new Relay(
            teams,
            teams.map((t) => t.map(() => true)),
          )
        : null,
    );
  },
  invalid() {
    throw Error('Invalid match packet');
  },
  receive(packet) {
    const [kind, a, b, d] = packet;
    if (kind === 'accept' && this.stage === 'waiting') {
      this.select();
      return;
    }
    if (kind === 'ping' && Number.isSafeInteger(a)) {
      this.send('pong', a);
      return;
    }
    if (kind === 'pong') {
      if (a !== this.ping) return;
      this.rtt = Math.max(0, Math.round(performance.now() - a));
      this.ping = 0;
      return;
    }
    if (this.stage === 'select') {
      if (kind === 'ready' && !this.theirs && a === this.peerTicket + 1) {
        this.theirs = true;
        this.peerTicket = a;
        this.lockPair();
        return;
      }
      if (kind === 'withdraw' && this.theirs && a === this.peerTicket && !this.confirmed) {
        this.theirs = null;
        this.revealAt = 0;
        return;
      }
      if (kind === 'lock' && this.theirs && a === this.peerTicket) {
        // Our previous readiness was cancelled before that request arrived.
        if (Number.isSafeInteger(b) && b > 0 && (b < this.ticket || (b === this.ticket && !this.mine)))
          return;
        if (b !== this.ticket || !this.revealAt || this.confirmed) return this.invalid();
        this.confirmed = true;
        this.drawSeed = Math.floor(Math.random() * 4294967296);
        this.send('team', this.mine, this.drawSeed);
        return;
      }
      if (kind === 'team' && this.confirmed && this.revealAt) {
        if (
          !Array.isArray(a) ||
          a.length !== this.mode ||
          new Set(a).size !== this.mode ||
          !a.every((id) => heroes.includes(id)) ||
          !Number.isInteger(b) ||
          b < 0 ||
          b > 4294967295
        )
          return this.invalid();
        this.drawSeed = (this.drawSeed ^ b) >>> 0;
        this.launch(a);
        return;
      }
    }
    if (!this.playing) return this.invalid();
    if (
      kind === 'replacement' &&
      game.relay &&
      a === this.round &&
      !this.reserve &&
      b === game.relay.index[1 - this.side] + 1 &&
      b < 3 &&
      heroes.includes(d) &&
      game.relay.teams[1 - this.side][b] === d
    ) {
      this.reserve = d;
      return;
    }
    if (kind === 'pause' || kind === 'resume') {
      // KO playback runs on each display clock. A faster peer can already be
      // pausing the next intro while this client is still showing the last KO.
      if (!Number.isInteger(a) || a < 1 || a > this.round + (game.relay ? 1 : 0)) return this.invalid();
      if (a > this.round) this.nextPause = kind === 'pause';
      else if (a === this.round && !game.end) {
        this.remotePause = kind === 'pause';
        this.applyPause();
      }
      return;
    }
    if (kind === 'verify' && Number.isSafeInteger(a) && typeof b === 'string' && b.length <= 600) {
      this.compare(this.checks, this.hashes, a, b);
      return;
    }
    if (kind === 'input' && Number.isInteger(a) && Number.isInteger(b)) {
      if (a < this.round) return;
      if (
        a > this.round + 1 ||
        b < 0 ||
        b > (a === this.round ? this.frame + 18 : 10) ||
        this.remote.size > 24
      )
        return this.invalid();
      if (
        !Array.isArray(d) ||
        d.length < 2 ||
        d.length > 34 ||
        !d.every(Number.isInteger) ||
        Math.abs(d[0]) > 127 ||
        Math.abs(d[1]) > 127 ||
        d.slice(2).some((v) => v < 0 || v > 65535)
      )
        return this.invalid();
      if (a === this.round && b < this.frame) return;
      this.remote.set(a + ':' + b, d);
      return;
    }
    this.invalid();
  },
  compare(own, other, key, value) {
    if (other.has(key)) {
      if (other.get(key) !== value) throw Error('desync');
      other.delete(key);
    } else {
      if (own.size > 10) this.invalid();
      own.set(key, value);
    }
  },
  pump() {
    try {
      if (this.revealAt && time > this.revealAt) return this.leave('对方未完成选人同步，请重新建房。');
      const events = window.LocalMatch.poll();
      for (const msg of events.split('\n')) {
        if (!msg) continue;
        const [type, info, mode] = msg.split(' ');
        if (type === 'room' && this.stage === 'scan') this.rooms.set(info, { mode, at: time });
        if (type === 'address') this.addresses.push(info);
        if (type === 'peer') {
          this.peer = info;
          this.mode = Number(mode);
          this.stage = this.side ? 'waiting' : 'approve';
        }
        if (type === 'error') {
          if (this.stage === 'scan') {
            this.scanFailed = true;
            this.message = '自动发现不可用，请直接输入房主地址。';
            continue;
          }
          if (
            this.playing &&
            ((game.end && !game.next && !game.relay) ||
              scene === 'end' ||
              (game.end &&
                (game.relay?.index[1 - game.end.id] === 2 ||
                  (game.end.id === -1 && game.relay?.index.includes(2)))))
          )
            continue;
          return this.leave(
            this.playing
              ? '连接已断开，本局未判负。请重新建房。'
              : '连接失败，请检查同一网络、游戏版本和房间状态。',
          );
        }
        if (type === 'data') this.receive(JSON.parse(msg.slice(5)));
      }
      if (this.peer && !this.ping && time - (this.lastPing || 0) > 1.5) {
        this.lastPing = time;
        this.ping = Math.floor(performance.now());
        this.send('ping', this.ping);
      }
    } catch (err) {
      this.leave(err.message === 'desync' ? '战斗状态不一致，已停止本局。' : '数据异常，已断开连接。');
    }
  },
  beginRound() {
    game.bot = false;
    this.round = game.relay?.round || 1;
    if (this.round === 1) game.lab?.seed(this.drawSeed);
    for (const f of game.f)
      if (f.pollen != null) f.pollen = (this.drawSeed ^ Math.imul(this.round * 2 + f.id, 2654435761)) >>> 0;
    this.frame = this.sent = this.clock = 0;
    this.stable = 0;
    this.reserve = null;
    this.local = new Map();
    this.pad = { dx: 0, dy: 0 };
    this.edges = [];
    this.localPause = false;
    this.remotePause = this.nextPause;
    this.nextPause = false;
    if (this.remotePause) scene = 'pause';
    this.stall = 0;
    for (const k of this.remote.keys()) if (!k.startsWith(this.round + ':')) this.remote.delete(k);
  },
  release() {
    if (!this.pad) return;
    this.pad.dx = this.pad.dy = 0;
    this.edges = [5, 6, 7, 8, 9];
  },
  button(key, on) {
    if (game.f[this.side].selecting && key !== 'dodge') {
      if (on && (key === 'one' || key === 'two') && this.edges.length < 32)
        this.edges.push(key === 'one' ? 11 : 12);
      return;
    }
    if (key === 'sow' && on && this.edges.length < 32) this.edges.push(10);
    const i = controls.findIndex((c) => c[0] === key);
    if (i >= 0 && this.edges.length < 32) this.edges.push(i + (on ? 0 : 5));
  },
  swipe(dx, dy) {
    if (this.edges.length < 32) this.edges.push(100 + Math.round((Math.atan2(dy, dx) + pi) * 1000));
  },
  apply(f, input, index) {
    f.dx = input[0] / 127;
    f.dy = input[1] / 127;
    for (const code of input.slice(2)) {
      // Delayed or repeated route edges cannot cast a real skill after choosing.
      if (code === 11 || code === 12) {
        if (f.selecting) game.input(f, code === 11 ? 'one' : 'two');
        continue;
      }
      if (code >= 100) {
        const angle = (code - 100) / 1000 - pi;
        game.steerDodge(f, Math.cos(angle) * 100, Math.sin(angle) * 100);
        continue;
      }
      if (code === 10 && f.character.chord) game.input(f, f.character.chord);
      if (code >= 10) continue;
      const key = controls[code % 5][0],
        on = code < 5;
      if (f.selecting && key !== 'dodge') continue;
      if (on && f.character.ownsInput?.(f)) {
        game.input(f, key);
        continue;
      }
      if (key === 'one' || key === 'two') {
        const flag = key === 'one' ? 'oneHeld' : 'hold';
        if (on) {
          f[key + 'Frame'] = index;
          f[key + 'Long'] = false;
        } else if (f[flag]) f[key + 'Long'] = index - f[key + 'Frame'] >= 60 * f.character.longPress;
        f[flag] = on;
      }
      if (key === 'atk') f.auto = on;
      if (key === 'ult') f.character.holdUlt?.(f, on);
      if (on) game.input(f, key);
      if (!f.character.ownsInput?.(f) && key === 'dodge' && f.a?.k === 'dodge')
        f.a.awaitSwipe = on && !f.a.steered && Math.hypot(f.dx, f.dy) < 0.15;
    }
    if (f.oneHeld && index - f.oneFrame >= 60 * f.character.longPress) f.oneLong = true;
    if (f.hold && index - f.twoFrame >= 60 * f.character.longPress) f.twoLong = true;
  },
  // Sample at 60 Hz even if the peer's previous frame is still in transit.
  // Keep the render clock separate: a late packet must not cause a double step next draw.
  step(dt) {
    if (game.end) return;
    const windowSize = 9;
    // Round to the nearest tick, carrying fractions so small vsync variations
    // don't alternate a skipped frame and a double step on a 60 Hz display.
    this.clock += dt * 60;
    let due = Math.floor(this.clock + 0.5 + 1e-8);
    this.clock -= due;
    if (!due) return;
    for (let i = 0; i < due && this.sent - this.frame < windowSize; i++) {
      const sample = [Math.round(this.pad.dx * 127), Math.round(this.pad.dy * 127), ...this.edges];
      const local = game.f[this.side];
      // Preview the frog landing locally. Only transmit aim with the committed dive.
      if (local.a?.k === 'perch' && !this.edges.includes(1)) sample[0] = sample[1] = 0;
      this.edges = [];
      this.local.set(this.sent, sample);
      this.send('input', this.round, this.sent++, sample);
    }

    // Waits build a small jitter reserve naturally. Drain sustained surplus gradually.
    const ready = (i) => this.local.has(i) && this.remote.has(this.round + ':' + i);
    const spare = this.frame + due;
    if (ready(spare)) {
      this.stable += dt;
      if (this.stable >= 0.8 || (ready(spare + 3) && this.stable >= 0.1)) {
        due++;
        this.stable = 0;
      }
    } else this.stable = 0;
    while (due-- > 0 && !game.end) {
      const key = this.round + ':' + this.frame;
      if (!ready(this.frame)) {
        if (!this.stall) this.stall = time;
        if (time - this.stall > 12) this.leave('等待对方超时，本局未判负。');
        break;
      }
      this.stall = 0;
      const pair = [this.local.get(this.frame), this.remote.get(key)];
      this.local.delete(this.frame);
      this.remote.delete(key);
      for (let i = 0; i < 2; i++) this.apply(game.f[i], pair[i ^ this.side], this.frame);
      game.tick(1 / 120);
      if (!game.end) game.tick(1 / 120);
      this.frame++;
      if (this.frame % 60 === 0 || game.end) {
        const stamp = this.round * 10000000 + this.frame,
          value = duelSignature(game);
        this.send('verify', stamp, value);
        try {
          this.compare(this.hashes, this.checks, stamp, value);
        } catch {
          this.leave('战斗状态不一致，已停止本局。');
          break;
        }
      }
    }
  },
  pause() {
    if (game.end) return;
    this.localPause = !this.localPause;
    this.send(this.localPause ? 'pause' : 'resume', this.round);
    this.applyPause();
  },
  applyPause() {
    if (game.end) return;
    scene = this.localPause || this.remotePause ? 'pause' : 'fight';
    this.clock = this.stable = this.stall = 0;
    clearInput();
  },
  pausePanel() {
    rect(0, 0, 1280, 720, '#041226df');
    txt(this.remotePause ? '对方已暂停' : '联机暂停', 640, 245, 43, paper, 'center', true);
    txt('双方取消暂停后继续对战', 640, 315, 21, gold);
    btn('退出房间', 476, 429, 235, 65, () => this.leave());
    if (this.localPause) btn('继续对战', 804, 429, 235, 65, () => this.pause(), true);
    musicButton(1100, 70);
  },
  status() {
    txt('本机 P' + (this.side + 1) + '   ' + (this.rtt == null ? '' : this.rtt + ' ms'), 640, 148, 16, white);
    if (this.stall && time - this.stall > 0.24) {
      rect(464, 266, 352, 66, '#071735ed');
      txt('等待对方同步…', 640, 299, 26, gold);
    }
  },
  draw() {
    sky();
    rect(0, 0, 1280, 720, grad(0, 720, '#06152ad9', '#030c1efa'));
    btn('‹  返回', 102, 54, 149, 50, () => this.back());
    txt('局 域 网 对 战', 640, 58, 36, paper, 'center', true);
    if (this.stage === 'home') {
      txt('连接同一 Wi-Fi，或由一台手机开启热点供另一台加入', 640, 150, 22, '#c8defb');
      for (const [i, label, detail, request] of [
        [0, '1v1 单挑', '各选一位角色', 'host1'],
        [1, '3v3 接力', '各自排列三位不同角色', 'host3'],
        [2, '加入房间', '自动发现或输入地址', 'scan'],
      ]) {
        const x = 257 + i * 383;
        rect(x - 168, 220, 336, 290, '#0c2344ee');
        rect(x - 168, 220, 336, 4, i === 2 ? gold : blue);
        txt(label, x, 304, 38, paper, 'center', true);
        txt(detail, x, 367, 20, '#b2d6fa');
        btn(i === 2 ? '查找房间' : '创建房间', x, 448, 258, 58, () => this.connect(request), true, 24);
      }
      txt(
        this.message || '仅在可信的本地网络中使用，双方游戏版本须一致。',
        640,
        597,
        22,
        this.message ? gold : paper,
      );
      return;
    }
    if (this.stage === 'scan') {
      txt('附近房间', 260, 141, 25, gold);
      let i = 0;
      for (const [ip, room] of this.rooms) {
        if (time - room.at > 4) {
          this.rooms.delete(ip);
          continue;
        }
        if (i < 6)
          btn(room.mode + 'v' + room.mode + '     ' + ip, 271, 206 + 74 * i++, 421, 60, () =>
            this.connect(ip),
          );
      }
      if (!i) txt(this.scanFailed ? '请手动加入' : '正在搜索…', 267, 303, 23, paper);
      txt('手动输入房主地址', 881, 139, 23, gold);
      rect(631, 177, 500, 59, '#0e2d50');
      txt(this.ip || '例如 192.168.1.8', 881, 206, 27, this.ip ? paper : '#93abc6');
      [...'123456789.0←'].forEach((k, n) =>
        btn(
          k,
          717 + (n % 3) * 164,
          282 + Math.floor(n / 3) * 70,
          149,
          58,
          () => this.key(k === '←' ? 'backspace' : k),
          false,
          26,
        ),
      );
      btn('加入房间', 880, 592, 468, 63, () => this.dial(), true, 24);
      txt(this.message || '未发现房间时，可直接输入房主显示的地址。', 640, 670, 19, paper);
      return;
    }
    if (this.stage === 'select') {
      txt(
        'P' + (this.side + 1) + '    /    我的阵容     ·     ' + this.mode + 'v' + this.mode,
        640,
        128,
        25,
        gold,
      );
      this.seats.forEach((id, i) => {
        const x = 640 + (i - (this.mode - 1) / 2) * 283,
          idx = heroes.indexOf(id);
        c.save();
        c.beginPath();
        c.rect(x - 118, 172, 236, 295);
        c.clip();
        if (idx < 0) mystery(x - 118, 172, 236, 295);
        else portrait(idx, 0, x - 118, 172, 236, 295, 0.5, 0.32, 1.1);
        rect(x - 118, 356, 236, 111, grad(356, 457, '#02133100', '#021024'));
        fitName(idx < 0 ? '随机' : heroNames[idx], x, 428, 218, 32);
        c.restore();
        if (!this.mine) {
          hot.push({ x, y: 319, w: 236, h: 294, fn: () => this.choose(i) });
          btn(this.mode === 1 ? '选择角色' : ['首发', '接力', '压阵'][i], x, 502, 236, 48, () =>
            this.choose(i),
          );
        }
      });
      txt(this.theirs ? '对方已准备' : '对方选人中', 640, 565, 20, this.theirs ? gold : paper);
      if (!this.mine) btn('准备开战', 640, 632, 316, 68, () => this.ready(), true, 26);
      else if (this.revealAt) txt('双方就绪，正在同步阵容…', 640, 628, 25, gold);
      else btn('取消准备', 640, 632, 316, 68, () => this.cancelReady(), false, 26);
      return;
    }
    const host = this.stage === 'host',
      approve = this.stage === 'approve';
    txt(
      host ? '等待玩家加入' : approve ? '确认对手' : this.stage === 'join' ? '正在连接…' : '等待房主确认',
      640,
      210,
      42,
      paper,
      'center',
      true,
    );
    if (host) {
      txt('房主地址    /    ' + this.mode + 'v' + this.mode, 640, 303, 23, blue);
      txt(this.addresses.join('     ') || '正在获取地址…', 640, 378, 31, gold);
      txt('让对方在「加入房间」中选择你的地址，或手动输入。', 640, 511, 22, paper);
    } else if (this.peer) {
      txt(this.mode + 'v' + this.mode + '    /    ' + this.peer, 640, 321, 28, gold);
      if (approve) {
        btn('拒绝', 492, 449, 235, 63, () => this.connect('host' + this.mode));
        btn(
          '允许加入',
          788,
          449,
          235,
          63,
          () => {
            this.send('accept');
            this.select();
          },
          true,
        );
      }
    }
  },
};
