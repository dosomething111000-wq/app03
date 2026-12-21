let ctx: AudioContext | null = null;
let noise: AudioBufferSourceNode | null = null;

function context() {
  if (typeof window === "undefined") return null;
  const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!ctx) ctx = new Ctor();
  return ctx;
}

export const ambient = {
  start() {
    const audio = context();
    if (!audio || noise) return;
    void audio.resume();
    const seconds = 2;
    const buffer = audio.createBuffer(1, audio.sampleRate * seconds, audio.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < data.length; i += 1) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      data[i] = last * 3.2;
    }
    const source = audio.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    const filter = audio.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 640;
    const gain = audio.createGain();
    gain.gain.value = 0.045;
    source.connect(filter);
    filter.connect(gain);
    gain.connect(audio.destination);
    source.start();
    noise = source;
  },
  stop() {
    noise?.stop();
    noise?.disconnect();
    noise = null;
  },
};

export function chime() {
  const audio = context();
  if (!audio) return;
  void audio.resume();
  const now = audio.currentTime;
  [523, 659, 784].forEach((freq, index) => {
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = "sine";
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.05, now + 0.02 + index * 0.08);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.4 + index * 0.08);
    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start(now + index * 0.08);
    osc.stop(now + 0.5 + index * 0.08);
  });
}
