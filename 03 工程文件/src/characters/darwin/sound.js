'use strict';
// Keep a distinct, upper-mid register clear of the bass-heavy impact on the same tick.
// First pitch identifies the stage; the answering voice identifies the branch.
module.exports = function changeSound(f) {
  if (!sound || !audio) return;
  const root = [0, 392, 494, 587, 740, 880][f.evo] || 392;
  const leaf = f.flora;
  const level = f.id === localSide() ? 1 : 0.55;
  const now = audio.currentTime;
  const out = mixer();
  function play(delay, from, to, length, gain, type) {
    const v = audio.createOscillator(),
      env = audio.createGain(),
      start = now + delay;
    v.type = type;
    v.frequency.setValueAtTime(from, start);
    v.frequency.exponentialRampToValueAtTime(to, start + length * 0.34);
    env.gain.setValueAtTime(0.00001, start);
    env.gain.linearRampToValueAtTime(gain * level, start + 0.008);
    env.gain.exponentialRampToValueAtTime(gain * level * 0.31, start + length * 0.46);
    env.gain.exponentialRampToValueAtTime(0.00001, start + length);
    v.connect(env);
    env.connect(out);
    v.start(start);
    v.stop(start + length + 0.005);
  }
  // Animal: tight snap and rising whistle. Plant: hollow wooden attack with a bell overtone.
  noiseBurst(0.17, leaf ? 4800 : 3200, 0.31 * level, 0.026);
  // A second short burst follows the impact, like a shell click or leaves opening.
  const hiss = audio.createBufferSource(),
    band = audio.createBiquadFilter(),
    gain = audio.createGain();
  hiss.buffer = grit;
  band.type = 'bandpass';
  band.frequency.setValueAtTime(leaf ? 5100 : 1280, now + 0.043);
  band.frequency.exponentialRampToValueAtTime(leaf ? 2300 : 4100, now + 0.19);
  band.Q.value = leaf ? 0.76 : 1.7;
  gain.gain.setValueAtTime(0.0001, now + 0.043);
  gain.gain.linearRampToValueAtTime(level * (leaf ? 0.28 : 0.4), now + 0.065);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
  hiss.connect(band);
  band.connect(gain);
  gain.connect(out);
  hiss.start(now + 0.043, 0.15, 0.18);
  play(0.006, leaf ? 370 : 245, leaf ? 188 : 102, 0.094, 0.135, 'triangle');
  play(0.027, root * (leaf ? 1.025 : 0.965), root, 0.143, 0.123, leaf ? 'sine' : 'triangle');
  play(0.087, root * (leaf ? 1.51 : 1.3), root * (leaf ? 1.5 : 1.335), 0.178, 0.096, 'sine');
  play(0.091, root * (leaf ? 3 : 2.67), root * (leaf ? 3 : 2.67), 0.132, 0.056, 'sine');
};
