// Each physical contact must use exactly one event stream. A WebView can lose
// pointer capture while the corresponding Android touch is still on the glass.
function bindSurfaceInput(surface, press, drag, lift) {
  const touch = navigator.maxTouchPoints > 0 && 'ontouchstart' in window && !window.chrome?.webview;
  if (touch) {
    const active = new Set();
    const id = (finger) => 'touch:' + finger.identifier;
    function track(e) {
      if (e.cancelable) e.preventDefault();
      const start = e.type === 'touchstart';
      const move = e.type === 'touchmove';
      // Reconcile the full list before accepting a new press. Android may reuse
      // an identifier immediately after a gesture or a missing touchend.
      const live = new Set(Array.from(e.touches, id));
      const changed = new Map(Array.from(e.changedTouches, (p) => [id(p), p]));
      for (const key of active) {
        if (live.has(key) && !(start && changed.has(key))) continue;
        active.delete(key);
        lift(key, e.type === 'touchend' ? changed.get(key) : null);
      }
      for (const [key, p] of changed) {
        if (start && p.target === surface) {
          active.add(key);
          press(key, p);
        } else if (move && active.has(key)) drag(key, p);
      }
    }
    for (const type of ['touchstart', 'touchmove', 'touchend', 'touchcancel'])
      surface.addEventListener(type, track, { passive: false });
    surface.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  // Keep pointer input for mouse, pen and runtimes without Touch Events.
  surface.onpointerdown = (e) => {
    if (touch && e.pointerType === 'touch') return;
    if (!press(e.pointerId, e)) return;
    try {
      surface.setPointerCapture(e.pointerId);
    } catch {
      // A quick tap can already have ended. Window handlers still see the release.
    }
  };
  window.addEventListener('pointermove', (e) => drag(e.pointerId, e));
  window.addEventListener('pointerup', (e) => lift(e.pointerId, e));
  window.addEventListener('pointercancel', (e) => lift(e.pointerId, null));
  surface.onlostpointercapture = (e) => {
    if (!e.buttons) lift(e.pointerId, null);
  };
}
