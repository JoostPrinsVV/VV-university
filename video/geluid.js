// De soundtrack van de commercial, volledig gegenereerd met Web Audio: geen samples, geen rechten van derden.
// 120 slagen per minuut; de inzetten vallen samen met de scènewissels in commercial.html.
window.maakGeluid = async function maakGeluid(duur) {
  const SR = 48000;
  const ctx = new OfflineAudioContext(2, Math.ceil(duur * SR), SR);
  const SLAG = 0.5;
  const toon = (midi) => 440 * Math.pow(2, (midi - 69) / 12);

  // Vaste toevalsreeks, zodat elke render hetzelfde klinkt.
  let zaad = 20261216;
  const kans = () => { zaad = (zaad * 1664525 + 1013904223) >>> 0; return zaad / 4294967296; };

  // ---- Uitgang: compressor en een zachte uitloop aan het eind ----
  const uit = ctx.createGain();
  uit.gain.setValueAtTime(0.72, 0);
  uit.gain.setValueAtTime(0.72, duur - 2.2);
  uit.gain.linearRampToValueAtTime(0, duur - 0.15);
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -16; comp.knee.value = 12; comp.ratio.value = 3.5; comp.attack.value = 0.006; comp.release.value = 0.22;
  uit.connect(comp); comp.connect(ctx.destination);

  // ---- Galm ----
  const lengte = SR * 3.2;
  const ir = ctx.createBuffer(2, lengte, SR);
  for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); for (let i = 0; i < lengte; i++) d[i] = (kans() * 2 - 1) * Math.pow(1 - i / lengte, 3.4); }
  const galm = ctx.createConvolver(); galm.buffer = ir;
  const galmUit = ctx.createGain(); galmUit.gain.value = 0.32;
  galm.connect(galmUit); galmUit.connect(uit);
  const stuur = (bron, droog = 1, nat = 0.2) => {
    const d = ctx.createGain(); d.gain.value = droog; bron.connect(d); d.connect(uit);
    const n = ctx.createGain(); n.gain.value = nat; bron.connect(n); n.connect(galm);
  };

  // ---- Ruis voor hi-hats, claps en overgangen ----
  const ruis = ctx.createBuffer(1, SR * 2, SR);
  { const d = ruis.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = kans() * 2 - 1; }
  const ruisbron = (t, lang) => { const s = ctx.createBufferSource(); s.buffer = ruis; s.loop = true; s.start(t, kans() * 1.5); s.stop(t + lang); return s; };

  // ---- Akkoorden: elk akkoord duurt twee maten (4 seconden) ----
  const AKKOORDEN = [
    { bas: 45, noten: [57, 60, 64, 71] }, // Am9
    { bas: 41, noten: [57, 60, 64, 67] }, // Fmaj9
    { bas: 48, noten: [55, 59, 64, 67] }, // Cmaj7
    { bas: 43, noten: [55, 59, 62, 69] }, // G6/9
  ];
  const akkoordOp = (t) => AKKOORDEN[Math.floor(t / 4) % AKKOORDEN.length];

  const VOL = 12.0;     // het product verschijnt: drums en bas erbij
  const SLOT = 58.73;   // het lichte slotbeeld
  const MONTAGE = 57.6;
  const RITME = 17.8;   // vanaf de cyclus: hi-hat en clap erbij

  // ---- Vlak: warme zaagtanden achter een filter dat langzaam opent ----
  const vlakFilter = ctx.createBiquadFilter(); vlakFilter.type = 'lowpass'; vlakFilter.Q.value = 0.7;
  vlakFilter.frequency.setValueAtTime(380, 0);
  vlakFilter.frequency.linearRampToValueAtTime(900, 6);
  vlakFilter.frequency.linearRampToValueAtTime(1500, VOL);
  vlakFilter.frequency.linearRampToValueAtTime(2600, 40);
  vlakFilter.frequency.linearRampToValueAtTime(3200, MONTAGE);
  vlakFilter.frequency.setValueAtTime(1800, SLOT);
  const pomp = ctx.createGain(); // de kick drukt het vlak even weg
  vlakFilter.connect(pomp); stuur(pomp, 1, 0.35);
  for (let t = 0; t < duur; t += 4) {
    const a = t >= SLOT - 0.8 ? AKKOORDEN[2] : akkoordOp(t);
    const einde = Math.min(duur, t + 4.3);
    for (const noot of a.noten) for (const ontstem of [-8, 7]) {
      const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = toon(noot); o.detune.value = ontstem;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.03, t + 0.7); g.gain.setValueAtTime(0.03, einde - 0.9); g.gain.linearRampToValueAtTime(0, einde);
      o.connect(g); g.connect(vlakFilter); o.start(t); o.stop(einde);
    }
  }

  // ---- Kick, bas, hi-hat, clap ----
  const kick = (t, kracht = 1) => {
    const o = ctx.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(46, t + 0.12);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.85 * kracht, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
    o.connect(g); g.connect(uit); o.start(t); o.stop(t + 0.32);
    pomp.gain.setValueAtTime(0.42, t); pomp.gain.linearRampToValueAtTime(1, t + 0.34);
  };
  const bas = (t, midi, lang = 0.2) => {
    const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = toon(midi);
    const s = ctx.createOscillator(); s.type = 'sine'; s.frequency.value = toon(midi - 12);
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(520, t); f.frequency.exponentialRampToValueAtTime(160, t + lang);
    const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.2, t + 0.012); g.gain.exponentialRampToValueAtTime(0.001, t + lang + 0.06);
    o.connect(f); s.connect(f); f.connect(g); g.connect(uit); o.start(t); s.start(t); o.stop(t + lang + 0.1); s.stop(t + lang + 0.1);
  };
  const hat = (t, kracht) => {
    const s = ruisbron(t, 0.07);
    const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 7500;
    const g = ctx.createGain(); g.gain.setValueAtTime(kracht, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
    s.connect(f); f.connect(g); g.connect(uit);
  };
  const clap = (t, kracht = 0.2) => {
    const s = ruisbron(t, 0.2);
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1700; f.Q.value = 0.9;
    const g = ctx.createGain(); g.gain.setValueAtTime(kracht, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
    s.connect(f); f.connect(g); stuur(g, 1, 0.3);
  };

  // ---- Tokkel: korte noten door de akkoorden, met echo ----
  const echo = ctx.createDelay(1); echo.delayTime.value = 0.375;
  const terug = ctx.createGain(); terug.gain.value = 0.34;
  echo.connect(terug); terug.connect(echo);
  const echoUit = ctx.createGain(); echoUit.gain.value = 0.3; echo.connect(echoUit); echoUit.connect(uit);
  const tokkel = (t, midi, kracht = 0.085) => {
    const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = toon(midi);
    const o2 = ctx.createOscillator(); o2.type = 'square'; o2.frequency.value = toon(midi); const g2 = ctx.createGain(); g2.gain.value = 0.25;
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(3600, t); f.frequency.exponentialRampToValueAtTime(600, t + 0.22);
    const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(kracht, t + 0.008); g.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
    o.connect(f); o2.connect(g2); g2.connect(f); f.connect(g); stuur(g, 1, 0.22); g.connect(echo);
    o.start(t); o2.start(t); o.stop(t + 0.3); o2.stop(t + 0.3);
  };
  const PATROON = [0, 2, 1, 3, 2, 1, 3, 2];

  // ---- Overgangen ----
  const zwiep = (einde, lang = 0.7, kracht = 0.16) => {
    const t = einde - lang;
    const s = ruisbron(t, lang + 0.05);
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.4;
    f.frequency.setValueAtTime(350, t); f.frequency.exponentialRampToValueAtTime(7000, einde);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(kracht, einde - 0.03); g.gain.linearRampToValueAtTime(0, einde + 0.04);
    s.connect(f); f.connect(g); stuur(g, 1, 0.35);
  };
  const klap = (t, kracht = 1) => {
    const o = ctx.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(95, t); o.frequency.exponentialRampToValueAtTime(32, t + 0.9);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.75 * kracht, t); g.gain.exponentialRampToValueAtTime(0.001, t + 1.3);
    o.connect(g); g.connect(uit); o.start(t); o.stop(t + 1.35);
    const s = ruisbron(t, 0.9);
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(5000, t); f.frequency.exponentialRampToValueAtTime(300, t + 0.8);
    const n = ctx.createGain(); n.gain.setValueAtTime(0.2 * kracht, t); n.gain.exponentialRampToValueAtTime(0.001, t + 0.8);
    s.connect(f); f.connect(n); stuur(n, 1, 0.5);
  };

  // ================= Het verloop =================
  // 0 tot 6: alleen het vlak, met een hartslag die opkomt terwijl de losse plekken in beeld zijn.
  for (let t = 3.5; t < 6; t += SLAG) kick(t, 0.25 + (t - 3.5) * 0.12);
  zwiep(3.45, 0.6, 0.1);
  zwiep(6.0, 1.3, 0.2);
  klap(6.0, 1);                                   // "één plek"
  // 6 tot 12: de drie modules. Tokkel erbij, en een rustige slag die opbouwt naar het product.
  zwiep(8.05, 0.5, 0.1);
  for (let t = 8; t < VOL; t += 1) kick(t, 0.35 + (t - 8) * 0.1);
  for (let t = 10; t < VOL; t += 0.5) hat(t + 0.25, 0.04);
  for (let t = 6; t < VOL; t += 0.25) { const a = akkoordOp(t); tokkel(t, a.noten[PATROON[Math.round(t / 0.25) % 8]] + 12, 0.07); }
  zwiep(VOL, 0.8, 0.18);
  klap(VOL, 0.8);                                 // het product

  // 8 tot de montage: alles erbij.
  for (let t = VOL; t < MONTAGE - 0.01; t += 0.25) {
    const stap = Math.round((t - VOL) / 0.25);
    const a = akkoordOp(t);
    if (stap % 2 === 0) kick(t);
    if (stap % 2 === 1) bas(t, a.bas, 0.2); else if (stap % 8 === 6) bas(t + 0.125, a.bas + 12, 0.1);
    tokkel(t, a.noten[PATROON[stap % 8]] + 12, 0.075);
    if (stap % 4 === 2 && t >= RITME) tokkel(t, a.noten[3] + 24, 0.04);
    if (t >= RITME) { hat(t, stap % 2 ? 0.075 : 0.035); if (stap % 4 === 3) hat(t + 0.125, 0.03); }
    if (t >= RITME && stap % 8 === 2) clap(t);
    if (t >= RITME && stap % 8 === 6) clap(t);
  }
  for (const wissel of [17.8, 23.3, 28.5, 33.7, 37.8, 43.1, 47.8, 51.05, 54.1]) zwiep(wissel, 0.55, 0.13);
  klap(28.5, 0.45); klap(37.8, 0.35); klap(51.05, 0.45);

  // De montage: een roffel die versnelt, dan de klap naar het slotbeeld.
  for (let t = MONTAGE, i = 0; t < SLOT - 0.02; i++) { clap(t, 0.07 + i * 0.012); hat(t, 0.06); t += t < MONTAGE + 0.6 ? 0.125 : 0.0625; }
  zwiep(SLOT, 1.1, 0.24);
  klap(SLOT, 1.1);

  // Het slot: het vlak blijft liggen, een paar hoge noten vallen eroverheen.
  [[0.0, 72], [0.5, 76], [1.0, 79], [1.5, 83], [2.25, 79], [3.0, 84], [4.0, 76]].forEach(([dt, midi]) => tokkel(SLOT + 0.35 + dt, midi, 0.07));

  return ctx.startRendering();
};
