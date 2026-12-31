'use strict';
const { draw, ground, props } = require('./motion.js');
const { icon, resource } = require('./ink.js');
const guide = [
  [
    '短按或按住 0.3 秒选招。先造物可控场，先格物命中后有 3 秒可造物追击。',
    [
      '运笔',
      '五段 · 横向踏步',
      '攻击对手的淡色参考像，自己的青色成像会从另一侧打中对手。成像只复制普攻伤害。',
    ],
    [
      '造物',
      '5.5 秒 · 石油 / 铜鉴',
      '点按泼油，油迹可燃。长按立镜 8 秒，拦截敌方飞行物。布镜和像的普攻合计最多一豆。',
    ],
    [
      '格物',
      '6 秒 · 阳燧 / 鸣弦',
      '点按聚光，长按拨弦震起对手。命中后 2.65 秒内再按缩地追身，途中可被打断。合计一豆。',
    ],
    [
      '沧海桑田',
      '25 秒 · 四豆起',
      '每篇少耗一豆，满四篇免费。发动时用掉全部篇章。组合技可重复记录，新篇替换最旧一篇。',
    ],
  ],
  [
    '先造物再格物。让光或声波触及油面、镜面。新物件优先，每件只记一次。',
    ['烈火燎原', '石油 → 阳燧 · 火', '点燃相连的油面和油迹。奥义追加灼烧。'],
    ['墨海翻涌', '石油 → 鸣弦 · 浪', '墨浪沿油面推进，可扫地。奥义扩大纵向范围。'],
    ['交叉光束', '铜鉴 → 阳燧 · 光', '镜面将光束折回，交汇处伤害提高。奥义提升穿透一击的伤害。'],
    ['同声相应', '铜鉴 → 鸣弦 · 鸣', '4.8 秒内挥笔会引起镜面震荡。奥义追加震荡伤害。'],
  ],
  [
    '先格物命中再造物。完成组合即可记篇。接力获胜后，未消耗的篇章按原顺序保留。',
    ['爆燃', '阳燧 → 石油 · 爆', '在目标身后引爆，将其炸回笔尖前。奥义强化最后一击。'],
    ['移形换影', '阳燧 → 铜鉴 · 镜', '依对手位置立镜，让参考像落在笔前。奥义可通过己方成像捕捉。'],
    ['龙吸水', '鸣弦 → 石油 · 风', '墨龙卷聚拢目标后抛起，可扫地。奥义可扫地并卷近目标。'],
    ['余音绕梁', '鸣弦 → 铜鉴 · 震', '对手身后立镜，三次延迟震荡。奥义结束后还有余震追击。'],
  ],
];
function drill(kind, enemy = false) {
  start(true, true);
  game.bot = false;
  const f = game.f[enemy ? 1 : 0],
    o = game.f[1 - f.id];
  f.x = enemy ? 1150 : 590;
  f.y = o.y = 535;
  o.x = f.x + f.d * (kind === 0 ? 586 : kind === 1 ? 325 : 190);
  f.mp = 0;
  if (kind === 0) {
    f.oneLong = true;
    game.start(f, 'one');
  } else if (kind === 1) {
    game.start(f, 'two');
  } else {
    f.pages = [1, 4, 3, 7];
    o.hp = 2150;
    game.refillOpponent = false;
    game.start(f, 'ult');
  }
}
module.exports = {
  draw,
  ground,
  camera(f, local) {
    if (!f.mirror) return;
    // Widen the view to include both reflections while keeping the local fighter in frame.
    const mid = (f.mirror.x + local.x) / 2;
    const focusX = local === f ? f.mirror.x : mid;
    return { wide: true, focusX: Math.max(local.x - 400, Math.min(local.x + 400, focusX)) };
  },
  props,
  icon,
  resource,
  opaqueCutscene: true,
  cutscene: require('./panorama.js'),
  names: (f) => [
    '运笔',
    f.oneHeld ? '铜鉴' : '造物',
    f.follow ? '缩地' : f.hold ? '鸣弦' : '格物',
    '沧海桑田',
  ],
  skillCD: (f, i) => (i === 3 ? f.ultCD : undefined),
  duration: (f, i) => (i === 3 ? 25 : undefined),
  badge(f, r, i) {
    if (i === 2 && f.follow) ring(0, 0, r - 3, r - 3, '#8fffea', 4, null, -pi / 2, (tau * f.follow) / 2.65);
    if ((i === 1 && f.oneHeld) || (i === 2 && f.hold && !f.follow))
      ring(0, 0, r - 3, r - 3, '#ffca58', 3, null, -pi / 2, tau * Math.min(1, (f.a?.t || 0) / 0.3));
  },
  fullName: '沈 括',
  latin: 'S H E N   K U O',
  discipline: '天 文 与 博 物',
  portraits: [{ key: 'skPortrait', x: 0.5, y: 0.3, scene: true, background: 1 }],
  duel: [0.5, 0.26, 1.02],
  gallery: [0.5, 0.27, 1.06],
  tile: ['#733520', 9],
  tabs: ['梦溪笔谈', '先造物', '先格物'],
  preview: (page) => ({ guidePage: page, pages: [] }),
  guide,
  pauseGuide: [
    ['造物', '短按石油，长按铜鉴。对手的像仅作参考，己方的像同步普攻。'],
    ['格物', '短按阳燧，长按鸣弦。命中再按，缩地追身。'],
    ['梦溪笔谈', '两招正反组合可写四篇。每篇少耗一豆，奥义发动消耗全部篇章。'],
  ],
  training: [
    ['铜鉴夹击', () => drill(0)],
    ['阳燧起手', () => drill(1)],
    ['满篇奥义', () => drill(2)],
  ],
  avoid: ['闪避阳燧', () => drill(1, true)],
  event(k, f, v) {
    if (k === 'clangS') {
      for (const n of [490, 736, 1225]) tone(n, 0.25, 0.046);
    }
    if (k === 'sunS') {
      tone(930, 0.19, 0.055);
      tone(1860, 0.15, 0.024);
    }
    if (k === 'pluckS') {
      for (const n of [196, 294, 392, 588]) tone(n, 0.36, 0.047);
    }
    if (k === 'inkS') {
      noiseBurst(0.19, 680, 0.11);
      tone(102, 0.14, 0.064);
    }
    if (k === 'writeS') {
      tone([294, 330, 392, 440, 196, 247, 523, 587][v], 0.23, 0.085);
      noiseBurst(0.09, 1460, 0.052);
    }
    if (k === 'breakS') {
      noiseBurst(v === 4 ? 0.82 : 0.32, 390 + 230 * v, 0.14);
      tone([98, 147, 196, 220, 55][v], 0.53, 0.14);
      shake = Math.max(shake, v === 4 ? 28 : 10);
    }
  },
  inkFinish: {
    art: 'skEnd',
    title: '沧海桑田',
    verse: '山海有迹，岁月无声。',
    titleArt: 'skTitle',
    verseArt: 'skVerse',
  },
};
