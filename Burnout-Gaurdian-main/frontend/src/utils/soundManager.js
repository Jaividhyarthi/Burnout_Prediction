const AudioContext = window.AudioContext || window.webkitAudioContext;

function playTone(frequency, duration, type = 'sine', volume = 0.3) {
  try {
    const ctx = new AudioContext();
    const oscillator = ctx.createOscillator();
    const gainNode = ctx.createGain();
    oscillator.connect(gainNode);
    gainNode.connect(ctx.destination);
    oscillator.frequency.value = frequency;
    oscillator.type = type;
    gainNode.gain.setValueAtTime(volume, ctx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    oscillator.start(ctx.currentTime);
    oscillator.stop(ctx.currentTime + duration);
    setTimeout(() => ctx.close(), (duration + 0.1) * 1000);
  } catch {}
}

export const sounds = {
  xpEarn: () => {
    playTone(523, 0.12); setTimeout(() => playTone(659, 0.12), 100); setTimeout(() => playTone(784, 0.2), 200);
  },
  checkinComplete: () => {
    playTone(440, 0.15); setTimeout(() => playTone(554, 0.25), 120);
  },
  bossDefeated: () => {
    [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => playTone(f, 0.18, 'square', 0.2), i * 120));
    setTimeout(() => playTone(1047, 0.4, 'sine', 0.25), 500);
  },
  bossHit: () => {
    playTone(220, 0.08, 'sawtooth', 0.15); setTimeout(() => playTone(180, 0.1, 'sawtooth', 0.1), 60);
  },
  badgeEarned: () => {
    [784, 988, 1175, 1568].forEach((f, i) => setTimeout(() => playTone(f, 0.15, 'sine', 0.18), i * 80));
  },
  goldenHour: () => {
    [440, 440, 554].forEach((f, i) => setTimeout(() => playTone(f, 0.2, 'square', 0.2), i * 250));
  },
  streakMaintained: () => {
    playTone(659, 0.12); setTimeout(() => playTone(880, 0.2), 130);
  },
  rankUp: () => {
    [262, 330, 392, 523, 659, 784, 1047].forEach((f, i) => setTimeout(() => playTone(f, 0.14, 'triangle', 0.2), i * 100));
  },
  otpSuccess: () => {
    playTone(880, 0.1); setTimeout(() => playTone(1047, 0.2), 100);
  },
  diaryUnlock: () => playTone(330, 0.08, 'sine', 0.1),
};

export function isSoundEnabled() {
  return localStorage.getItem('soundEnabled') !== 'false';
}

export function setSoundEnabled(enabled) {
  localStorage.setItem('soundEnabled', enabled ? 'true' : 'false');
}

export function playSound(soundName) {
  if (isSoundEnabled() && sounds[soundName]) {
    sounds[soundName]();
  }
}
