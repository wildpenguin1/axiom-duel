// Native CSS cursors keep the tip aligned with Windows clicks, including on scaled displays.
(() => {
  function needle(active, down) {
    const edge = down ? '#ffbd57' : active ? '#fffadd' : '#ffe3a2';
    const core = down ? '#f68b2f' : active ? '#58e9ff' : '#4988cb';
    const orbit = active
      ? `
      <g transform="rotate(-31 19 21)" fill="none">
        <ellipse cx="19" cy="21" rx="${down ? 9 : 14}" ry="5" stroke="#05142a" stroke-width="2.7"/>
        <ellipse cx="19" cy="21" rx="${down ? 9 : 14}" ry="5" stroke="${edge}" stroke-width="1.1"/>
        <circle cx="19" cy="16" r="1.8" fill="#fff9d4"/>
      </g>`
      : '';
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="38" height="40" viewBox="0 0 38 40">
      <defs>
        <linearGradient id="gold" x2=".35" y2="1">
          <stop stop-color="white"/><stop offset=".32" stop-color="${edge}"/>
          <stop offset=".7" stop-color="#ad6524"/><stop offset="1" stop-color="#ffe496"/>
        </linearGradient>
        <linearGradient id="glass" x2=".1" y2="1">
          <stop stop-color="#f4ffff"/><stop offset=".42" stop-color="${core}"/><stop offset="1" stop-color="#132855"/>
        </linearGradient>
      </defs>
      ${orbit}
      <path d="M3 3 29 20 18.5 21.5 24 32 19 35 13.5 24 7 32Z" transform="translate(.7 1.4)" fill="#031325" stroke="#031325" stroke-linejoin="round" stroke-width="3" opacity=".45"/>
      <path d="M3 3 29 20 18.5 21.5 24 32 19 35 13.5 24 7 32Z" fill="url(#gold)" stroke="#101b30" stroke-linejoin="round" stroke-width="2.5" paint-order="stroke"/>
      <path d="M5 6 24 19 16 20 21.8 31.6 19.5 32.8 13.9 21 8.1 27Z" fill="#0b1c39"/>
      <path d="M5 6 23.8 19 15 18Z" fill="url(#glass)"/>
      <path d="M5 6 12.5 19.7 8.3 26Z" fill="#183b72"/>
      <path d="m5 6 9.3 12.8-1.7.9Z" fill="${edge}"/>
      <path d="m14.4 16.7 2.8 2.5-1.1 3.5-3-2.7Z" fill="${core}" stroke="${edge}" stroke-width=".85"/>
      <path d="M3 3 25 18 7 7 6 17Z" fill="white" opacity=".67"/>
    </svg>`;
    return 'url("data:image/svg+xml,' + encodeURIComponent(svg) + '") 3 3, pointer';
  }
  const styles = {
    normal: needle(false, false),
    hover: needle(true, false),
    down: needle(true, true),
    fight: 'none',
  };
  window.addEventListener('DOMContentLoaded', () => {
    const root = document.documentElement;
    const surface = document.querySelector('canvas');
    if (!surface) return;
    surface.style.cursor = 'inherit';
    let pos,
      pressed = false;
    function update() {
      let state = 'normal';
      if ((scene === 'fight' && !game.end) || window.desktopPad?.active) state = 'fight';
      else if (pos && hot.some((h) => Math.abs(pos.x - h.x) <= h.w / 2 && Math.abs(pos.y - h.y) <= h.h / 2))
        state = pressed ? 'down' : 'hover';
      if (state !== root.dataset.cursor) {
        root.dataset.cursor = state;
        root.style.cursor = styles[state];
      }
    }
    for (const type of ['pointermove', 'pointerdown', 'pointerup', 'pointercancel']) {
      window.addEventListener(
        type,
        (e) => {
          if (e.pointerType !== 'mouse') return;
          pressed = !!(e.buttons & 1);
          pos = point(e);
          update();
        },
        true,
      );
    }
    window.addEventListener('blur', () => {
      pressed = false;
      update();
    });
    window.desktopPointer = update;
    update();
  });
})();
