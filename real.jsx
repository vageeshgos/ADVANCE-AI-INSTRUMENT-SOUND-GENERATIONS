import { useState, useRef, useEffect, useCallback } from "react";

//  PAKHAWAJ SYNTH ENGINE (Web Audio API)


class PakhawajEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.reverbNode = null;
    this.analyser = null;
    this.basePitch = 146.8;
    this.bpm = 80;
    this.reverbAmount = 0.25;
    this.isPlaying = false;
    this.stopFlag = false;
  }

  init() {
    if (this.ctx) return;
    this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = 0.85;
    this.analyser = this.ctx.createAnalyser();
    this.analyser.fftSize = 2048;
    this.masterGain.connect(this.analyser);
    this.analyser.connect(this.ctx.destination);
    this._createReverb();
  }

  async _createReverb() {
    const sr = this.ctx.sampleRate;
    const len = sr * 1.5;
    const buf = this.ctx.createBuffer(2, len, sr);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.5);
      }
    }
    this.reverbNode = this.ctx.createConvolver();
    this.reverbNode.buffer = buf;
    const wet = this.ctx.createGain();
    wet.gain.value = this.reverbAmount;
    this.reverbNode.connect(wet);
    wet.connect(this.masterGain);
  }

  _osc(freq, type, duration, startTime) {
    const o = this.ctx.createOscillator();
    o.type = type;
    o.frequency.value = freq;
    o.start(startTime);
    o.stop(startTime + duration);
    return o;
  }

  _noise(duration, startTime) {
    const sr = this.ctx.sampleRate;
    const buf = this.ctx.createBuffer(1, sr * duration, sr);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.start(startTime);
    src.stop(startTime + duration);
    return src;
  }

  _env(param, a, peak, d, s, sDur, r, startTime) {
    param.setValueAtTime(0, startTime);
    param.linearRampToValueAtTime(peak, startTime + a);
    param.linearRampToValueAtTime(s, startTime + a + d);
    param.setValueAtTime(s, startTime + a + d + sDur);
    param.linearRampToValueAtTime(0, startTime + a + d + sDur + r);
  }

  playBol(bolName, time) {
    this.init();
    const t = time || this.ctx.currentTime;
    const fn = this.bols[bolName];
    if (fn) fn.call(this, t);
  }

  _synthDin(t) {
    const f = this.basePitch;
    const dur = 0.75;
    const g = this.ctx.createGain();
    g.connect(this.masterGain);
    if (this.reverbNode) {
      const rg = this.ctx.createGain();
      rg.gain.value = 0.3;
      g.connect(this.reverbNode);
    }
    this._env(g.gain, 0.005, 0.7, 0.12, 0.4, 0.3, 0.25, t);
    [1, 2, 3, 4, 5, 6].forEach((h, i) => {
      const amp = [1, 0.7, 0.25, 0.45, 0.12, 0.3][i];
      const o = this._osc(f * h, "sine", dur, t);
      const og = this.ctx.createGain();
      og.gain.value = amp * 0.15;
      o.connect(og);
      og.connect(g);
    });
    const n = this._noise(0.008, t);
    const ng = this.ctx.createGain();
    ng.gain.value = 0.08;
    const nf = this.ctx.createBiquadFilter();
    nf.type = "lowpass";
    nf.frequency.value = 3000;
    n.connect(nf);
    nf.connect(ng);
    ng.connect(g);
  }

  _synthTa(t) {
    const f = this.basePitch * Math.pow(2, 1 / 12);
    const dur = 0.7;
    const g = this.ctx.createGain();
    g.connect(this.masterGain);
    if (this.reverbNode) g.connect(this.reverbNode);
    this._env(g.gain, 0.003, 0.65, 0.08, 0.35, 0.28, 0.3, t);
    [1, 2, 3, 4, 5, 6, 7, 8].forEach((h, i) => {
      const amp = [0.8, 0.6, 0.5, 0.4, 0.3, 0.2, 0.12, 0.08][i];
      const o = this._osc(f * h, "sine", dur, t);
      const og = this.ctx.createGain();
      og.gain.value = amp * 0.12;
      o.connect(og);
      og.connect(g);
    });
    const n = this._noise(0.006, t);
    const ng = this.ctx.createGain();
    ng.gain.value = 0.1;
    const nf = this.ctx.createBiquadFilter();
    nf.type = "bandpass";
    nf.frequency.value = 4000;
    n.connect(nf);
    nf.connect(ng);
    ng.connect(g);
  }

  _synthGhe(t) {
    const f = this.basePitch / 2;
    const dur = 0.9;
    const g = this.ctx.createGain();
    g.connect(this.masterGain);
    if (this.reverbNode) g.connect(this.reverbNode);
    this._env(g.gain, 0.008, 0.8, 0.2, 0.35, 0.35, 0.3, t);
    const o1 = this.ctx.createOscillator();
    o1.type = "sine";
    o1.frequency.setValueAtTime(f * 1.5, t);
    o1.frequency.exponentialRampToValueAtTime(f, t + 0.15);
    o1.start(t);
    o1.stop(t + dur);
    const o1g = this.ctx.createGain();
    o1g.gain.value = 0.3;
    o1.connect(o1g);
    o1g.connect(g);
    [1, 2, 3].forEach((h, i) => {
      const amp = [1, 0.5, 0.15][i];
      const o = this._osc(f * h, "sine", dur, t);
      const og = this.ctx.createGain();
      og.gain.value = amp * 0.2;
      o.connect(og);
      og.connect(g);
    });
    const sub = this._osc(f * 0.5, "sine", dur, t);
    const sg = this.ctx.createGain();
    this._env(sg.gain, 0.01, 0.2, 0.25, 0.1, 0.25, 0.25, t);
    sub.connect(sg);
    sg.connect(g);
    const lp = this.ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 400;
    g.connect(lp);
    const lpg = this.ctx.createGain();
    lpg.gain.value = 0.5;
    lp.connect(lpg);
    lpg.connect(this.masterGain);
    const n = this._noise(0.015, t);
    const ng = this.ctx.createGain();
    ng.gain.value = 0.12;
    const nfilt = this.ctx.createBiquadFilter();
    nfilt.type = "lowpass";
    nfilt.frequency.value = 800;
    n.connect(nfilt);
    nfilt.connect(ng);
    ng.connect(g);
  }

  _synthDha(t) {
    this._synthGhe(t);
    this._synthTa(t);
  }

  _synthDhin(t) {
    this._synthGhe(t);
    this._synthDin(t);
  }

  _synthTita(t) {
    const half = 30 / this.bpm;
    this._synthTi(t);
    this._synthTa(t + half);
  }

  _synthTi(t) {
    const f = this.basePitch * 1.05;
    const dur = 0.3;
    const g = this.ctx.createGain();
    g.connect(this.masterGain);
    this._env(g.gain, 0.002, 0.5, 0.04, 0.15, 0.1, 0.12, t);
    [1, 2, 3].forEach((h, i) => {
      const amp = [1, 0.4, 0.2][i];
      const o = this._osc(f * h, "sine", dur, t);
      const og = this.ctx.createGain();
      og.gain.value = amp * 0.12;
      o.connect(og);
      og.connect(g);
    });
  }

  _synthNa(t) {
    const f = this.basePitch;
    const dur = 0.65;
    const g = this.ctx.createGain();
    g.connect(this.masterGain);
    if (this.reverbNode) g.connect(this.reverbNode);
    this._env(g.gain, 0.004, 0.6, 0.1, 0.4, 0.3, 0.2, t);
    [1, 2, 3, 4, 5].forEach((h, i) => {
      const amp = [1, 0.75, 0.5, 0.3, 0.15][i];
      const o = this._osc(f * h, "sine", dur, t);
      const og = this.ctx.createGain();
      og.gain.value = amp * 0.13;
      o.connect(og);
      og.connect(g);
    });
  }

  _synthKat(t) {
    const f = this.basePitch * 0.9;
    const dur = 0.15;
    const g = this.ctx.createGain();
    g.connect(this.masterGain);
    this._env(g.gain, 0.002, 0.5, 0.03, 0.05, 0.01, 0.06, t);
    const o = this._osc(f, "sine", dur, t);
    const og = this.ctx.createGain();
    og.gain.value = 0.15;
    o.connect(og);
    og.connect(g);
    const n = this._noise(0.012, t);
    const ng = this.ctx.createGain();
    ng.gain.value = 0.2;
    n.connect(ng);
    ng.connect(g);
  }

  _synthKe(t) {
    const f = this.basePitch / 2 * 1.1;
    const dur = 0.4;
    const g = this.ctx.createGain();
    g.connect(this.masterGain);
    this._env(g.gain, 0.005, 0.5, 0.08, 0.15, 0.1, 0.15, t);
    [1, 2].forEach((h, i) => {
      const amp = [0.8, 0.3][i];
      const o = this._osc(f * h, "sine", dur, t);
      const og = this.ctx.createGain();
      og.gain.value = amp * 0.15;
      o.connect(og);
      og.connect(g);
    });
  }

  _synthGin(t) {
    const f = this.basePitch / 2;
    const dur = 0.7;
    const g = this.ctx.createGain();
    g.connect(this.masterGain);
    if (this.reverbNode) g.connect(this.reverbNode);
    this._env(g.gain, 0.006, 0.65, 0.12, 0.35, 0.3, 0.2, t);
    [1, 2, 3, 4].forEach((h, i) => {
      const amp = [1, 0.6, 0.3, 0.12][i];
      const o = this._osc(f * h, "sine", dur, t);
      const og = this.ctx.createGain();
      og.gain.value = amp * 0.15;
      o.connect(og);
      og.connect(g);
    });
  }

  _synthRa(t) {
    const gap = 0.06;
    for (let i = 0; i < 4; i++) {
      setTimeout(() => this._synthTi(this.ctx.currentTime), i * gap * 1000);
    }
  }

  get bols() {
    return {
      din: this._synthDin, ta: this._synthTa, ghe: this._synthGhe,
      dha: this._synthDha, dhin: this._synthDhin, tita: this._synthTita,
      ti: this._synthTi, na: this._synthNa, kat: this._synthKat,
      ke: this._synthKe, gin: this._synthGin, ra: this._synthRa,
      dhum: this._synthDin, tak: this._synthTa, tin: this._synthKat,
    };
  }

  async playSequence(bolString, onBeat, onDone) {
    this.init();
    this.stopFlag = false;
    this.isPlaying = true;
    const tokens = bolString.toLowerCase().replace(/\|/g, "").split(/\s+/).filter(Boolean);
    const beatDur = 60 / this.bpm;

    for (let i = 0; i < tokens.length; i++) {
      if (this.stopFlag) break;
      const bol = tokens[i];
      if (onBeat) onBeat(i, bol);
      if (bol !== "-" && bol !== ".") {
        this.playBol(bol);
      }
      const wait = bol === "." ? beatDur * 0.25 : beatDur;
      await new Promise((r) => setTimeout(r, wait * 1000));
    }
    this.isPlaying = false;
    if (onDone) onDone();
  }

  stop() {
    this.stopFlag = true;
    this.isPlaying = false;
  }
}

//  TALA PRESETS


const TALAS = [
  { id: "chautal", name: "Chautal", beats: 14, desc: "Dhrupad's heart — 14 beats", bols: "dha dha | din ta | tita dha | din ta | tita kat | ghe dhin | ghe dhin" },
  { id: "teental", name: "Teental", beats: 16, desc: "Universal 16-beat cycle", bols: "dha dhin dhin dha | dha dhin dhin dha | dha tin tin ta | ta dhin dhin dha" },
  { id: "jhaptal", name: "Jhaptal", beats: 10, desc: "Lively 10-beat groove", bols: "dhin na | dhin dhin na | tin na | dhin dhin na" },
  { id: "sultal", name: "Sultal", beats: 10, desc: "Powerful 10-beat pattern", bols: "dha dha | din ta | kat dha | tita kat | ghe dhin" },
  { id: "groove", name: "Producer Beat", beats: 16, desc: "Modern production loop", bols: "dha - ghe din | - ta - ghe | dha din ta tita | ghe - dhin -" },
  { id: "tihaii", name: "Tihaii", beats: 24, desc: "Energetic triple cadence", bols: "dha tita din din | ta tita kat ghe | dha tita din din | ta tita kat ghe | dha tita din din | ta tita kat ghe" },
];

//  BOL PAD DATA


const BOL_PADS = [
  { bol: "din", label: "दिन", sub: "Din", type: "treble", key: "Q", desc: "Center strike — bell-like ring" },
  { bol: "ta", label: "ता", sub: "Ta", type: "treble", key: "W", desc: "Edge brush — bright shimmer" },
  { bol: "na", label: "ना", sub: "Na", type: "treble", key: "E", desc: "Open ring — resonant" },
  { bol: "tita", label: "तिट", sub: "Tita", type: "treble", key: "R", desc: "Quick double stroke" },
  { bol: "kat", label: "कत", sub: "Kat", type: "treble", key: "T", desc: "Muted — dry, short" },
  { bol: "ti", label: "ति", sub: "Ti", type: "treble", key: "Y", desc: "Quick light tap" },
  { bol: "ghe", label: "घे", sub: "Ghe", type: "bass", key: "A", desc: "Full palm bass — thunder" },
  { bol: "ke", label: "के", sub: "Ke", type: "bass", key: "S", desc: "Light bass tap" },
  { bol: "gin", label: "गिन", sub: "Gin", type: "bass", key: "D", desc: "Open bass ring" },
  { bol: "ra", label: "र", sub: "Ra", type: "bass", key: "F", desc: "Finger roll" },
  { bol: "dha", label: "धा", sub: "Dha", type: "combo", key: "Z", desc: "Ghe + Ta — full voice" },
  { bol: "dhin", label: "धिन", sub: "Dhin", type: "combo", key: "X", desc: "Ghe + Din — deep ring" },
];


//  WAVEFORM VISUALIZER


function Waveform({ engine }) {
  const canvasRef = useRef(null);
  const animRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const draw = () => {
      animRef.current = requestAnimationFrame(draw);
      if (!engine.analyser) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        return;
      }
      const bufLen = engine.analyser.frequencyBinCount;
      const data = new Uint8Array(bufLen);
      engine.analyser.getByteTimeDomainData(data);
      ctx.fillStyle = "rgba(15, 12, 8, 0.3)";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.lineWidth = 2;
      ctx.strokeStyle = "#c8956c";
      ctx.shadowBlur = 8;
      ctx.shadowColor = "#c8956c";
      ctx.beginPath();
      const sliceW = canvas.width / bufLen;
      let x = 0;
      for (let i = 0; i < bufLen; i++) {
        const v = data[i] / 128.0;
        const y = (v * canvas.height) / 2;
        i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
        x += sliceW;
      }
      ctx.lineTo(canvas.width, canvas.height / 2);
      ctx.stroke();
      ctx.shadowBlur = 0;
    };
    draw();
    return () => cancelAnimationFrame(animRef.current);
  }, [engine]);

  return <canvas ref={canvasRef} width={800} height={100} style={{ width: "100%", height: 80, borderRadius: 8 }} />;
}



const TABS = ["pads", "composer", "talas", "guide"];

export default function PakhawajApp() {
  const engineRef = useRef(new PakhawajEngine());
  const [tab, setTab] = useState("pads");
  const [activePad, setActivePad] = useState(null);
  const [bpm, setBpm] = useState(80);
  const [pitch, setPitch] = useState(146.8);
  const [reverb, setReverb] = useState(0.25);
  const [composerBols, setComposerBols] = useState("dha - ghe din | - ta - ghe | dha din ta tita | ghe - dhin -");
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentBeat, setCurrentBeat] = useState(-1);
  const [loop, setLoop] = useState(false);
  const loopRef = useRef(false);

  useEffect(() => { loopRef.current = loop; }, [loop]);

  useEffect(() => {
    engineRef.current.bpm = bpm;
    engineRef.current.basePitch = pitch;
    engineRef.current.reverbAmount = reverb;
  }, [bpm, pitch, reverb]);

  const hitPad = useCallback((bol) => {
    engineRef.current.init();
    engineRef.current.playBol(bol);
    setActivePad(bol);
    setTimeout(() => setActivePad(null), 200);
  }, []);

  useEffect(() => {
    const handler = (e) => {
      const key = e.key.toUpperCase();
      const pad = BOL_PADS.find((p) => p.key === key);
      if (pad && !e.repeat) hitPad(pad.bol);
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [hitPad]);

  const playSequence = async (bolStr) => {
    engineRef.current.init();
    setIsPlaying(true);
    setCurrentBeat(-1);
    const doPlay = async () => {
      await engineRef.current.playSequence(
        bolStr,
        (i, b) => setCurrentBeat(i),
        () => {}
      );
      if (loopRef.current && !engineRef.current.stopFlag) {
        await doPlay();
      }
    };
    await doPlay();
    setIsPlaying(false);
    setCurrentBeat(-1);
  };

  const stopPlayback = () => {
    engineRef.current.stop();
    setIsPlaying(false);
    setCurrentBeat(-1);
  };

  // ── Styles ──
  const colors = {
    bg: "#0f0c08", card: "#1a1510", border: "#2a2318",
    gold: "#c8956c", goldBright: "#e8b88a", goldDim: "#8a6a4a",
    treble: "#c8956c", bass: "#6a8fc8", combo: "#c87a8a",
    text: "#e8dcd0", textDim: "#8a7e70",
  };

  return (
    <div style={{
      minHeight: "100vh", background: colors.bg, color: colors.text,
      fontFamily: "'Palatino Linotype', 'Book Antiqua', Palatino, Georgia, serif",
    }}>
      {/* HEADER */}
      <div style={{
        background: `linear-gradient(180deg, ${colors.card} 0%, ${colors.bg} 100%)`,
        borderBottom: `1px solid ${colors.border}`, padding: "20px 24px 16px",
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 12 }}>
          <span style={{ fontSize: 32 }}>🪘</span>
          <div>
            <h1 style={{
              margin: 0, fontSize: 22, fontWeight: 700,
              background: `linear-gradient(135deg, ${colors.goldBright}, ${colors.gold})`,
              WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent",
              letterSpacing: 1.5,
            }}>PAKHAWAJ</h1>
            <p style={{ margin: 0, fontSize: 11, color: colors.textDim, letterSpacing: 3, textTransform: "uppercase" }}>
              Digital Bol Synthesizer
            </p>
          </div>
        </div>

        {/* Waveform */}
        <Waveform engine={engineRef.current} />

        {/* Controls */}
        <div style={{ display: "flex", gap: 16, marginTop: 12, flexWrap: "wrap" }}>
          {[
            { label: "BPM", val: bpm, set: setBpm, min: 40, max: 200, unit: "" },
            { label: "Pitch", val: pitch, set: setPitch, min: 80, max: 220, unit: "Hz", step: 0.1 },
            { label: "Reverb", val: reverb, set: setReverb, min: 0, max: 0.5, unit: "", step: 0.05 },
          ].map(({ label, val, set, min, max, unit, step }) => (
            <div key={label} style={{ flex: 1, minWidth: 100 }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                <span style={{ fontSize: 10, color: colors.textDim, textTransform: "uppercase", letterSpacing: 1.5 }}>{label}</span>
                <span style={{ fontSize: 12, color: colors.gold, fontWeight: 600 }}>{typeof val === 'number' && val % 1 !== 0 ? val.toFixed(1) : val}{unit}</span>
              </div>
              <input type="range" min={min} max={max} step={step || 1} value={val}
                onChange={(e) => set(parseFloat(e.target.value))}
                style={{
                  width: "100%", height: 4, appearance: "none", background: colors.border,
                  borderRadius: 2, outline: "none", accentColor: colors.gold,
                }} />
            </div>
          ))}
        </div>

        {/* Tabs */}
        <div style={{ display: "flex", gap: 4, marginTop: 16 }}>
          {TABS.map((t) => (
            <button key={t} onClick={() => setTab(t)} style={{
              flex: 1, padding: "8px 0", border: "none", borderRadius: 6, cursor: "pointer",
              fontSize: 11, fontWeight: 600, textTransform: "uppercase", letterSpacing: 1.5,
              fontFamily: "inherit",
              background: tab === t ? colors.gold : "transparent",
              color: tab === t ? colors.bg : colors.textDim,
              transition: "all 0.2s",
            }}>{t === "pads" ? "🎹 Pads" : t === "composer" ? "✏️ Compose" : t === "talas" ? "🔄 Talas" : "📖 Guide"}</button>
          ))}
        </div>
      </div>

      {/* BODY */}
      <div style={{ padding: "16px 20px 40px" }}>

        {/* ── PAD VIEW ── */}
        {tab === "pads" && (
          <div>
            <p style={{ fontSize: 11, color: colors.textDim, marginBottom: 16, textAlign: "center", letterSpacing: 1 }}>
              TAP PADS OR USE KEYBOARD SHORTCUTS
            </p>
            {["treble", "bass", "combo"].map((type) => (
              <div key={type} style={{ marginBottom: 16 }}>
                <div style={{
                  fontSize: 10, color: type === "treble" ? colors.treble : type === "bass" ? colors.bass : colors.combo,
                  textTransform: "uppercase", letterSpacing: 2, marginBottom: 8, fontWeight: 700,
                }}>
                  {type === "treble" ? "▸ Treble Face (Right)" : type === "bass" ? "▸ Bass Face (Left)" : "▸ Combined Strokes"}
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(90px, 1fr))", gap: 8 }}>
                  {BOL_PADS.filter((p) => p.type === type).map((pad) => {
                    const isActive = activePad === pad.bol;
                    const baseColor = type === "treble" ? colors.treble : type === "bass" ? colors.bass : colors.combo;
                    return (
                      <button key={pad.bol} onClick={() => hitPad(pad.bol)} style={{
                        background: isActive ? baseColor : colors.card,
                        border: `1px solid ${isActive ? baseColor : colors.border}`,
                        borderRadius: 10, padding: "12px 6px 8px", cursor: "pointer",
                        transition: "all 0.1s", position: "relative",
                        boxShadow: isActive ? `0 0 20px ${baseColor}44` : "none",
                        transform: isActive ? "scale(0.95)" : "scale(1)",
                      }}>
                        <div style={{
                          fontSize: 22, color: isActive ? colors.bg : baseColor,
                          fontWeight: 700, lineHeight: 1.1,
                        }}>{pad.label}</div>
                        <div style={{
                          fontSize: 10, color: isActive ? colors.bg : colors.textDim,
                          marginTop: 2, fontFamily: "monospace",
                        }}>{pad.sub}</div>
                        <div style={{
                          position: "absolute", top: 4, right: 6,
                          fontSize: 9, color: isActive ? colors.bg : colors.textDim,
                          fontFamily: "monospace", opacity: 0.6,
                        }}>{pad.key}</div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* ── COMPOSER VIEW ── */}
        {tab === "composer" && (
          <div>
            <p style={{ fontSize: 11, color: colors.textDim, marginBottom: 12, letterSpacing: 1 }}>
              WRITE BOL PATTERNS — SPACE SEPARATED, | FOR BAR LINES, - FOR REST
            </p>
            <textarea
              value={composerBols}
              onChange={(e) => setComposerBols(e.target.value)}
              rows={4}
              style={{
                width: "100%", background: colors.card, border: `1px solid ${colors.border}`,
                borderRadius: 10, padding: 14, color: colors.gold, fontSize: 16,
                fontFamily: "'Courier New', monospace", resize: "vertical", outline: "none",
                boxSizing: "border-box", lineHeight: 1.6,
              }}
            />

            {/* Beat visualization */}
            <div style={{
              display: "flex", flexWrap: "wrap", gap: 6, marginTop: 14, padding: 12,
              background: colors.card, borderRadius: 10, border: `1px solid ${colors.border}`,
            }}>
              {composerBols.toLowerCase().replace(/\|/g, "").split(/\s+/).filter(Boolean).map((bol, i) => (
                <div key={i} style={{
                  padding: "6px 10px", borderRadius: 6, fontSize: 13,
                  fontFamily: "monospace", fontWeight: 600,
                  background: currentBeat === i ? colors.gold : bol === "-" ? "transparent" : colors.border,
                  color: currentBeat === i ? colors.bg : bol === "-" ? colors.textDim : colors.text,
                  border: `1px solid ${currentBeat === i ? colors.gold : bol === "-" ? colors.border : "transparent"}`,
                  transition: "all 0.1s",
                  minWidth: 36, textAlign: "center",
                }}>{bol}</div>
              ))}
            </div>

            <div style={{ display: "flex", gap: 10, marginTop: 14 }}>
              <button onClick={() => isPlaying ? stopPlayback() : playSequence(composerBols)} style={{
                flex: 1, padding: "12px 0", border: "none", borderRadius: 8, cursor: "pointer",
                background: isPlaying ? "#c84a4a" : colors.gold, color: colors.bg,
                fontSize: 14, fontWeight: 700, fontFamily: "inherit", letterSpacing: 1,
              }}>
                {isPlaying ? "■ STOP" : "▶ PLAY"}
              </button>
              <button onClick={() => setLoop(!loop)} style={{
                padding: "12px 20px", border: `1px solid ${loop ? colors.gold : colors.border}`,
                borderRadius: 8, cursor: "pointer",
                background: loop ? `${colors.gold}22` : "transparent",
                color: loop ? colors.gold : colors.textDim,
                fontSize: 14, fontWeight: 600, fontFamily: "inherit",
              }}>
                🔁 {loop ? "ON" : "OFF"}
              </button>
            </div>

            {/* Quick insert */}
            <div style={{ marginTop: 14 }}>
              <div style={{ fontSize: 10, color: colors.textDim, letterSpacing: 1.5, marginBottom: 8 }}>QUICK INSERT</div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                {["dha", "din", "ta", "tita", "ghe", "dhin", "kat", "na", "ke", "gin", "-", "|"].map((b) => (
                  <button key={b} onClick={() => setComposerBols((p) => p + " " + b)} style={{
                    padding: "6px 12px", borderRadius: 6, border: `1px solid ${colors.border}`,
                    background: colors.card, color: b === "|" ? colors.textDim : colors.gold,
                    cursor: "pointer", fontSize: 12, fontFamily: "monospace", fontWeight: 600,
                  }}>{b === "-" ? "REST" : b === "|" ? "BAR" : b}</button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ── TALA VIEW ── */}
        {tab === "talas" && (
          <div>
            <p style={{ fontSize: 11, color: colors.textDim, marginBottom: 14, letterSpacing: 1 }}>
              TRADITIONAL RHYTHMIC CYCLES — TAP TO PLAY
            </p>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {TALAS.map((tala) => (
                <div key={tala.id} style={{
                  background: colors.card, border: `1px solid ${colors.border}`,
                  borderRadius: 12, padding: 16, cursor: "pointer",
                  transition: "all 0.2s",
                }} onClick={() => {
                  if (isPlaying) stopPlayback();
                  else {
                    setComposerBols(tala.bols);
                    playSequence(tala.bols);
                  }
                }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <div>
                      <div style={{ fontSize: 16, fontWeight: 700, color: colors.goldBright }}>{tala.name}</div>
                      <div style={{ fontSize: 11, color: colors.textDim, marginTop: 2 }}>{tala.desc}</div>
                    </div>
                    <div style={{
                      padding: "4px 10px", borderRadius: 12,
                      background: `${colors.gold}22`, color: colors.gold,
                      fontSize: 11, fontWeight: 600,
                    }}>{tala.beats} beats</div>
                  </div>
                  <div style={{
                    marginTop: 10, display: "flex", flexWrap: "wrap", gap: 4,
                  }}>
                    {tala.bols.replace(/\|/g, "").split(/\s+/).filter(Boolean).map((b, i) => (
                      <span key={i} style={{
                        padding: "3px 7px", borderRadius: 4, fontSize: 11,
                        fontFamily: "monospace", fontWeight: 600,
                        background: b === "-" ? "transparent" : colors.border,
                        color: b === "-" ? colors.textDim : colors.text,
                      }}>{b}</span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── GUIDE VIEW ── */}
        {tab === "guide" && (
          <div style={{ lineHeight: 1.8 }}>
            <div style={{
              background: colors.card, border: `1px solid ${colors.border}`,
              borderRadius: 12, padding: 20, marginBottom: 16,
            }}>
              <h3 style={{ color: colors.goldBright, marginTop: 0, fontSize: 16 }}>What is Pakhawaj?</h3>
              <p style={{ fontSize: 13, color: colors.textDim, margin: "8px 0" }}>
                The Pakhawaj is a barrel-shaped, two-headed drum — the ancient heartbeat of Dhrupad, North India's
                oldest classical music form. Its deep, mellow tone rich in harmonics makes it unlike any other percussion.
              </p>
            </div>

            <h3 style={{ color: colors.treble, fontSize: 14, letterSpacing: 1 }}>▸ TREBLE FACE (Right Side)</h3>
            {BOL_PADS.filter(p => p.type === "treble").map(p => (
              <div key={p.bol} style={{
                padding: "8px 14px", background: colors.card, borderRadius: 8,
                marginBottom: 6, border: `1px solid ${colors.border}`,
                display: "flex", alignItems: "center", gap: 12,
              }}>
                <span style={{ fontSize: 20, color: colors.treble, fontWeight: 700, minWidth: 36 }}>{p.label}</span>
                <div>
                  <span style={{ fontSize: 12, fontWeight: 700, color: colors.text }}>{p.sub}</span>
                  <span style={{ fontSize: 11, color: colors.textDim, marginLeft: 8 }}>{p.desc}</span>
                </div>
              </div>
            ))}

            <h3 style={{ color: colors.bass, fontSize: 14, letterSpacing: 1, marginTop: 20 }}>▸ BASS FACE (Left Side)</h3>
            <p style={{ fontSize: 11, color: colors.textDim, margin: "4px 0 8px" }}>
              Fresh wheat dough on the bass skin creates the signature warm, thunderous resonance.
            </p>
            {BOL_PADS.filter(p => p.type === "bass").map(p => (
              <div key={p.bol} style={{
                padding: "8px 14px", background: colors.card, borderRadius: 8,
                marginBottom: 6, border: `1px solid ${colors.border}`,
                display: "flex", alignItems: "center", gap: 12,
              }}>
                <span style={{ fontSize: 20, color: colors.bass, fontWeight: 700, minWidth: 36 }}>{p.label}</span>
                <div>
                  <span style={{ fontSize: 12, fontWeight: 700, color: colors.text }}>{p.sub}</span>
                  <span style={{ fontSize: 11, color: colors.textDim, marginLeft: 8 }}>{p.desc}</span>
                </div>
              </div>
            ))}

            <h3 style={{ color: colors.combo, fontSize: 14, letterSpacing: 1, marginTop: 20 }}>▸ COMBINED STROKES</h3>
            {BOL_PADS.filter(p => p.type === "combo").map(p => (
              <div key={p.bol} style={{
                padding: "8px 14px", background: colors.card, borderRadius: 8,
                marginBottom: 6, border: `1px solid ${colors.border}`,
                display: "flex", alignItems: "center", gap: 12,
              }}>
                <span style={{ fontSize: 20, color: colors.combo, fontWeight: 700, minWidth: 36 }}>{p.label}</span>
                <div>
                  <span style={{ fontSize: 12, fontWeight: 700, color: colors.text }}>{p.sub}</span>
                  <span style={{ fontSize: 11, color: colors.textDim, marginLeft: 8 }}>{p.desc}</span>
                </div>
              </div>
            ))}

            <div style={{
              background: colors.card, border: `1px solid ${colors.border}`,
              borderRadius: 12, padding: 20, marginTop: 20,
            }}>
              <h3 style={{ color: colors.goldBright, marginTop: 0, fontSize: 14 }}>Notation Guide</h3>
              <div style={{ fontSize: 12, color: colors.textDim, fontFamily: "monospace", lineHeight: 2 }}>
                <div><span style={{ color: colors.gold }}>Space</span> → separates each bol (1 beat each)</div>
                <div><span style={{ color: colors.gold }}>|</span> → bar line (visual only)</div>
                <div><span style={{ color: colors.gold }}>-</span> → rest / silence</div>
                <div style={{ marginTop: 8, color: colors.text }}>
                  Example: <span style={{ color: colors.goldBright }}>dha dhin dhin dha | dha dhin dhin dha</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
