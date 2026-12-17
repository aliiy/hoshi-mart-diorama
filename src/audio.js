/** Procedural, opt-in soundscape. Nothing is created until the visitor enables it. */
export function createSoundscape() {
  let ctx = null;
  let master = null;
  let rainSource = null;
  let rainFilter = null;
  let rainGain = null;
  let humGain = null;
  let noiseBuffer = null;
  let enabled = false;
  let token = 0;
  let lastWeatherUpdate = -10;
  let lastChimeKey = '';
  let lastStep = 0;

  function build() {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) throw new Error('Web Audio is unavailable');
    ctx = new AudioCtor();
    master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);

    const length = Math.floor(ctx.sampleRate * 3);
    noiseBuffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    let smooth = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      smooth = smooth * 0.72 + white * 0.28;
      data[i] = smooth;
    }

    rainSource = ctx.createBufferSource();
    rainSource.buffer = noiseBuffer;
    rainSource.loop = true;
    rainFilter = ctx.createBiquadFilter();
    rainFilter.type = 'bandpass';
    rainFilter.frequency.value = 2200;
    rainFilter.Q.value = 0.42;
    rainGain = ctx.createGain();
    rainGain.gain.value = 0.055;
    rainSource.connect(rainFilter).connect(rainGain).connect(master);
    rainSource.start();

    humGain = ctx.createGain();
    humGain.gain.value = 0.006;
    const humFilter = ctx.createBiquadFilter();
    humFilter.type = 'lowpass';
    humFilter.frequency.value = 220;
    humFilter.connect(humGain).connect(master);
    const humA = ctx.createOscillator();
    humA.type = 'sine';
    humA.frequency.value = 59;
    const humB = ctx.createOscillator();
    humB.type = 'triangle';
    humB.frequency.value = 118;
    const humBLevel = ctx.createGain();
    humBLevel.gain.value = 0.35;
    humA.connect(humFilter);
    humB.connect(humBLevel).connect(humFilter);
    humA.start();
    humB.start();
  }

  function tone(frequency, when, duration, level, type = 'sine') {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(frequency, when);
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.exponentialRampToValueAtTime(level, when + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + duration);
    osc.connect(gain).connect(master);
    osc.start(when);
    osc.stop(when + duration + 0.03);
  }

  function shopChime() {
    if (!enabled || !ctx) return;
    const now = ctx.currentTime + 0.015;
    tone(659.25, now, 0.48, 0.045, 'sine');
    tone(830.61, now + 0.16, 0.64, 0.04, 'sine');
    tone(1318.5, now + 0.02, 0.2, 0.012, 'triangle');
  }

  function footstep(surface, strength = 1) {
    if (!enabled || !ctx) return;
    const source = ctx.createBufferSource();
    source.buffer = noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = surface === 'indoor' ? 'lowpass' : 'bandpass';
    filter.frequency.value = surface === 'indoor' ? 620 : surface === 'road' ? 1050 : 1450;
    filter.Q.value = surface === 'indoor' ? 0.4 : 0.8;
    const gain = ctx.createGain();
    const now = ctx.currentTime;
    const peak = (surface === 'indoor' ? 0.018 : 0.026) * Math.max(0.3, strength);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(peak, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + (surface === 'indoor' ? 0.075 : 0.13));
    source.connect(filter).connect(gain).connect(master);
    source.start(now, Math.random() * 1.8, 0.18);
    source.stop(now + 0.2);
  }

  const soundscape = {
    async enable() {
      const mine = ++token;
      if (!ctx) build();
      await ctx.resume();
      if (mine !== token) return false;
      enabled = true;
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setTargetAtTime(0.72, ctx.currentTime, 0.18);
      return true;
    },
    disable() {
      token++;
      enabled = false;
      if (ctx) {
        master.gain.cancelScheduledValues(ctx.currentTime);
        master.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.08);
      }
      return false;
    },
    async toggle() {
      return enabled ? soundscape.disable() : soundscape.enable();
    },
    update(time, state, weatherRain = 1) {
      const currentStep = state.stepCounter || 0;
      if (!enabled || !ctx) {
        lastStep = currentStep;
        return;
      }
      if (time - lastWeatherUpdate < 0.08) return;
      lastWeatherUpdate = time;
      const rainAmount = Math.max(0, Math.min(1.2, weatherRain));
      const gust = state.gust || 0;
      rainGain.gain.setTargetAtTime(0.0001 + rainAmount * (0.045 + gust * 0.03), ctx.currentTime, 0.18);
      rainFilter.frequency.setTargetAtTime(1650 + gust * 2100 + rainAmount * 300, ctx.currentTime, 0.14);
      rainFilter.Q.setTargetAtTime(0.42 + gust * 0.55, ctx.currentTime, 0.14);
      humGain.gain.setTargetAtTime(0.005 + (state.interiorFocus || 0) * 0.004, ctx.currentTime, 0.2);

      if (state.phase === 'active' && state.door > 0.52) {
        const key = `${state.eventIndex}:${state.start}`;
        if (key !== lastChimeKey) {
          lastChimeKey = key;
          shopChime();
        }
      }
      if (currentStep > lastStep) footstep(state.stepSurface, state.stepStrength);
      lastStep = currentStep;
    },
    get enabled() {
      return enabled;
    },
    get state() {
      if (!ctx) return 'off';
      return enabled ? ctx.state : 'muted';
    },
  };
  return soundscape;
}
