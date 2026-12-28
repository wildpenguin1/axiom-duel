// Retire queued events from the previous room on every close, including a scan-to-join transition.
(() => {
  if (location.href !== 'https://game.axiom.invalid/index.html') return;
  const port = window.chrome.webview;
  let serial = 0;
  const queue = [];
  port.addEventListener('message', ({ data }) => {
    const prefix = serial + ' ';
    if (!data.startsWith(prefix)) return;
    if (queue.length >= 128) {
      window.LocalMatch.close();
      queue.push('error slow');
    } else queue.push(data.slice(prefix.length));
  });
  window.LocalMatch = Object.freeze({
    open(request) {
      queue.length = 0;
      port.postMessage('open ' + ++serial + ' ' + request);
    },
    close() {
      serial++;
      queue.length = 0;
      port.postMessage('close');
    },
    send(text) {
      port.postMessage('send ' + text);
    },
    poll() {
      return queue.splice(0, 48).join('\n');
    },
  });
  function keyboard(e) {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    // The mobile back action leaves a paused LAN room. Esc only toggles our own pause.
    if (e.key === 'Escape' && e.type === 'keydown' && scene === 'pause' && lan.playing) {
      e.preventDefault();
      e.stopImmediatePropagation();
      if (!e.repeat && lan.localPause) lan.pause();
    } else if (e.code === 'F11') {
      e.preventDefault();
      if (e.type === 'keydown' && !e.repeat) port.postMessage('fullscreen');
    } else if (/^Key[A-Z]$/.test(e.code)) {
      // Physical keys keep working with a Chinese IME or a non-QWERTY keyboard layout.
      e.preventDefault();
      Object.defineProperty(e, 'key', { value: e.code.slice(3).toLowerCase() });
    }
  }
  window.addEventListener('keydown', keyboard, true);
  window.addEventListener('keyup', keyboard, true);
})();
