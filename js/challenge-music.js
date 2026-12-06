/* 情境挑戰：對話演練期間的背景音樂。
   - 內建配樂：用瀏覽器的 Web Audio 即時合成（不需要音樂檔），A 小調、每分鐘 132 拍，輕快但帶一點緊張感。
   - 自訂音樂：後台上傳的音樂檔（循環播放）。
   - 學員可以隨時開／關，選擇記在這台裝置的瀏覽器（disc_ch_music）。 */
const ChMusic = (() => {
  const PREF = "disc_ch_music";
  let ctx = null, audio = null, playing = false, cfg = null, fadeTimer = null;
  const userOn = () => { try { return localStorage.getItem(PREF) !== "0"; } catch { return true; } };
  const setUserOn = on => { try { localStorage.setItem(PREF, on ? "1" : "0"); } catch {} };

  /* ---------- 內建配樂（合成器）---------- */
  const BPM = 132, S16 = 60 / BPM / 4;
  const hz = n => 440 * Math.pow(2, (n - 69) / 12); // MIDI 音高 → 頻率
  // 4 小節循環：Am → F → G → E（E 大和弦帶出懸而未決的緊張感）
  const CHORDS = [[57, 60, 64], [53, 57, 60], [55, 59, 62], [52, 56, 59]];
  const BASS = [45, 41, 43, 40];
  const ARP = [0, 1, 2, 1, 0, 2, 1, 2, 0, 1, 2, 1, 0, 2, 1, 0]; // 16 分音符琶音
  let noiseBuf = null;
  function voice(out, type, f, t, dur, vol, cutoff) {
    const o = ctx.createOscillator(), g = ctx.createGain(), lp = ctx.createBiquadFilter();
    o.type = type; o.frequency.setValueAtTime(f, t);
    lp.type = "lowpass"; lp.frequency.setValueAtTime(cutoff, t);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(lp); lp.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.02);
  }
  function kick(out, t) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.12);
    g.gain.setValueAtTime(0.55, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.2);
  }
  function hat(out, t, vol) {
    if (!noiseBuf) { noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 0.1, ctx.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    const s = ctx.createBufferSource(), hp = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noiseBuf; hp.type = "highpass"; hp.frequency.value = 7000;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.04);
    s.connect(hp); hp.connect(g); g.connect(out); s.start(t); s.stop(t + 0.06);
  }
  function tick(out, t, i) {
    const bar = Math.floor(i / 16) % 4, s = i % 16, ch = CHORDS[bar];
    if (s % 4 === 0) kick(out, t);
    hat(out, t, s % 2 ? 0.09 : 0.035);                                              // 時鐘般的 16 分音符，製造緊迫感
    if (s % 2 === 0) voice(out, "sawtooth", hz(BASS[bar] - (s % 8 === 6 ? -12 : 0)), t, S16 * 1.6, 0.16, 520); // 斷奏低音
    const n = ch[ARP[s]] + 12 + (bar === 3 && s >= 12 ? 12 : 0);
    voice(out, "triangle", hz(n), t, S16 * 0.9, 0.11, 3200);                         // 撥弦感琶音
    if (s === 0 || s === 10) voice(out, "square", hz(ch[2] + 24), t, S16 * 2.5, 0.025, 2400); // 高音點綴
  }
  /* 每次播放是一個獨立的 session（自己的音量節點與排程器）；停止時繼續演奏到淡出結束才收掉，不會影響下一次播放 */
  let sess = null;
  function startSynth(vol) {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    if (!ctx) ctx = new AC();
    ctx.resume && ctx.resume();
    const out = ctx.createGain(); out.gain.setValueAtTime(0.0001, ctx.currentTime);
    out.gain.exponentialRampToValueAtTime(Math.max(0.001, vol * 0.5), ctx.currentTime + 1.2);
    out.connect(ctx.destination);
    const s = { out, step: 0, nextT: ctx.currentTime + 0.05, timer: null };
    const schedule = () => { while (s.nextT < ctx.currentTime + 0.12) { tick(out, s.nextT, s.step); s.step++; s.nextT += S16; } };
    s.timer = setInterval(schedule, 25); schedule();
    sess = s;
  }
  function stopSynth(ms) {
    const s = sess; if (!ctx || !s) return; sess = null;
    const t = ctx.currentTime, g = s.out.gain;
    g.cancelScheduledValues(t); g.setValueAtTime(Math.max(0.0001, g.value), t); g.exponentialRampToValueAtTime(0.0001, t + Math.max(ms, 30) / 1000);
    setTimeout(() => { clearInterval(s.timer); setTimeout(() => { try { s.out.disconnect(); } catch {} }, 300); }, ms);
  }

  /* ---------- 自訂音樂檔 ---------- */
  function startFile(url, vol) {
    if (!audio || audio.dataset.src !== url) { if (audio) audio.pause(); audio = new Audio(url); audio.dataset.src = url; audio.loop = true; audio.preload = "auto"; }
    clearInterval(fadeTimer);
    audio.volume = 0; audio.currentTime = 0;
    const p = audio.play(); if (p && p.catch) p.catch(() => {});
    const target = vol; fadeTimer = setInterval(() => { audio.volume = Math.min(target, audio.volume + target / 20); if (audio.volume >= target) clearInterval(fadeTimer); }, 60);
  }
  function stopFile(ms) {
    if (!audio) return; const a = audio; clearInterval(fadeTimer);
    const v0 = a.volume, n = Math.max(1, Math.round(ms / 50)); let k = 0;
    fadeTimer = setInterval(() => { k++; a.volume = Math.max(0, v0 * (1 - k / n)); if (k >= n) { clearInterval(fadeTimer); a.pause(); } }, 50);
  }

  /* ---------- 對外介面 ---------- */
  const available = c => !!c && c.mode !== "off";
  function start(c) {                 // c＝getChallengeCfg(SITE).music；請在使用者點擊時呼叫（瀏覽器才允許出聲）
    cfg = c; if (!available(c) || !userOn()) return;
    stop(0); playing = true;
    const vol = c.volume / 100;
    if (c.mode === "custom") startFile(c.url, vol); else startSynth(vol);
  }
  function stop(ms = 800) {
    if (!playing) return; playing = false;
    if (cfg && cfg.mode === "custom") stopFile(ms); else stopSynth(ms);
  }
  function toggle() { const on = !userOn(); setUserOn(on); if (on) start(cfg); else stop(300); return on; }
  return { start, stop, toggle, userOn, available, isPlaying: () => playing };
})();
