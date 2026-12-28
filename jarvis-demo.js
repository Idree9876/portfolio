// Live Jarvis demo on the project card. The drawing code is Jarvis's own (public/hud.js);
// the conversation is scripted from commands it supports. Nothing is recorded or sent.

// Jarvis-ийн амьд дүрс: цэгэн бөмбөлөг ба эргэлдэх цагиргууд. Гадны сангүй, canvas 2D.
// Гадна цагираг нь минутын секундийг, дунд баганууд нь ярьж буй дууг харуулна.

const TAU = Math.PI * 2;
const ROSE = '214,72,98';
const PALE = '246,206,212';
const CHERRY = '140,28,50';

// Төлөв бүрийн хөдөлгөөн: spin – эргэх хурд, glow – гэрэл, size – бөмбөлгийн хэмжээ, wave – долгион
const MODES = {
  idle: { spin: 0.18, glow: 0.42, size: 1, wave: 0.025 },
  listening: { spin: 0.4, glow: 0.8, size: 0.86, wave: 0.07 },
  thinking: { spin: 1.9, glow: 0.65, size: 0.78, wave: 0.05 },
  speaking: { spin: 0.5, glow: 0.85, size: 1.06, wave: 0.04 },
};

function sphere(count) {
  const golden = Math.PI * (3 - Math.sqrt(5));
  const points = Array.from({ length: count }, (_, i) => {
    const y = 1 - (i / (count - 1)) * 2;
    const r = Math.sqrt(1 - y * y);
    return { x: Math.cos(golden * i) * r, y, z: Math.sin(golden * i) * r, phase: (i * 7.3) % TAU };
  });
  const links = [];
  points.forEach((a, i) => {
    points.map((b, j) => [j, (a.x - b.x) ** 2 + (a.y - b.y) ** 2 + (a.z - b.z) ** 2])
      .filter(([j]) => j > i).sort((p, q) => p[1] - q[1]).slice(0, 3)
      .forEach(([j, d]) => { if (d < 0.09) links.push([i, j]); });
  });
  return { points, links };
}

function createHud(canvas) {
  const ctx = canvas.getContext('2d');
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const { points, links } = sphere(280);
  const projected = points.map(() => ({ x: 0, y: 0, z: 0 }));
  const bars = new Float32Array(72);
  const now = { ...MODES.idle };
  const born = performance.now();
  let ripples = [];
  let mode = 'idle';
  let readSound = null; // ярьж буй дууны давтамжууд
  let angle = 0;
  let energy = 0;
  let size = 0;
  let last = 0;
  let nextRipple = 0;
  let visible = false;

  function fit() {
    const box = canvas.getBoundingClientRect();
    const scale = Math.min(devicePixelRatio || 1, 2);
    size = Math.min(box.width, box.height);
    canvas.width = Math.round(box.width * scale);
    canvas.height = Math.round(box.height * scale);
    ctx.setTransform(scale, 0, 0, scale, (box.width * scale) / 2, (box.height * scale) / 2);
    if (still.matches) draw(performance.now());
  }

  function arc(radius, from, to, color, width) {
    ctx.beginPath();
    ctx.arc(0, 0, radius, from, to);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  }

  function drawSphere(R, t) {
    const radius = R * 0.44 * now.size * (1 + energy * 0.1);
    const [sy, cy] = [Math.sin(angle), Math.cos(angle)];
    const [sx, cx] = [Math.sin(0.35 + Math.sin(t * 0.2) * 0.15), Math.cos(0.35 + Math.sin(t * 0.2) * 0.15)];
    points.forEach((p, i) => {
      const r = radius * (1 + Math.sin(t * 2.2 + p.phase) * (now.wave + energy * 0.14));
      const x = p.x * cy + p.z * sy;
      const z = p.z * cy - p.x * sy;
      const y = p.y * cx - z * sx;
      const depth = p.y * sx + z * cx;
      const near = 1 / (1.35 - depth * 0.35);
      projected[i].x = x * r * near;
      projected[i].y = y * r * near;
      projected[i].z = (depth + 1) / 2;
    });
    // Холын шугамуудыг бүдэг, ойрыг тод болгож гүнийг мэдрүүлнэ.
    for (let layer = 0; layer < 4; layer++) {
      ctx.beginPath();
      for (const [a, b] of links) {
        const z = (projected[a].z + projected[b].z) / 2;
        if (Math.min(3, Math.floor(z * 4)) !== layer) continue;
        ctx.moveTo(projected[a].x, projected[a].y);
        ctx.lineTo(projected[b].x, projected[b].y);
      }
      ctx.strokeStyle = `rgba(${ROSE},${(0.06 + layer * 0.1) * (0.6 + now.glow * 0.6)})`;
      ctx.lineWidth = 0.8;
      ctx.stroke();
    }
    for (const p of projected) {
      const s = 0.6 + p.z * 1.7 + energy;
      ctx.fillStyle = `rgba(${p.z > 0.72 ? PALE : ROSE},${0.15 + p.z * 0.75})`;
      ctx.fillRect(p.x - s / 2, p.y - s / 2, s, s);
    }
  }

  function drawRings(R, t, intro) {
    const open = (from, length) => [from, from + length * intro];
    // Гурван хэсэгтэй дотор цагираг
    for (let i = 0; i < 3; i++) arc(R * 0.58, ...open(angle * 0.7 + (i * TAU) / 3, 1.35), `rgba(${ROSE},.55)`, 1.5);
    arc(R * 0.61, ...open(-angle * 0.45, 0.7), `rgba(${PALE},.55)`, 3);
    arc(R * 0.61, ...open(-angle * 0.45 + Math.PI, 0.7), `rgba(${CHERRY},.9)`, 3);

    // Дууны баганууд
    bars.forEach((v, i) => {
      if (i / bars.length > intro) return;
      const a = (i / bars.length) * TAU - Math.PI / 2;
      const [c, s] = [Math.cos(a), Math.sin(a)];
      const from = R * 0.67;
      const to = from + R * (0.012 + v * 0.12);
      ctx.beginPath();
      ctx.moveTo(c * from, s * from);
      ctx.lineTo(c * to, s * to);
      ctx.strokeStyle = `rgba(${v > 0.45 ? PALE : ROSE},${0.3 + v * 0.6})`;
      ctx.lineWidth = Math.max(1.5, R * 0.011);
      ctx.stroke();
    });

    // Хуваарь: өнгөрсөн секундууд тод харагдана
    const date = new Date();
    const second = date.getSeconds() + date.getMilliseconds() / 1000;
    for (let i = 0; i < 120 * intro; i++) {
      const a = (i / 120) * TAU - Math.PI / 2;
      const long = i % 10 === 0;
      const [c, s] = [Math.cos(a), Math.sin(a)];
      ctx.beginPath();
      ctx.moveTo(c * R * (long ? 0.835 : 0.85), s * R * (long ? 0.835 : 0.85));
      ctx.lineTo(c * R * 0.87, s * R * 0.87);
      ctx.strokeStyle = i / 2 <= second ? `rgba(${ROSE},.85)` : `rgba(${CHERRY},.5)`;
      ctx.lineWidth = long ? 2 : 1;
      ctx.stroke();
    }
    arc(R * 0.9, -Math.PI / 2, -Math.PI / 2 + (second / 60) * TAU * intro, `rgba(${ROSE},.5)`, 1);

    // Гадна хаалт
    arc(R * 0.96, ...open(angle * 0.25, 1.1), `rgba(${CHERRY},.95)`, 4);
    arc(R * 0.96, ...open(angle * 0.25 + Math.PI, 1.1), `rgba(${CHERRY},.95)`, 4);
    arc(R * 0.985, ...open(-angle * 0.18 + 1, 2.1), `rgba(${ROSE},.35)`, 1);
    arc(R * 0.985, ...open(-angle * 0.18 + 1 + Math.PI, 2.1), `rgba(${ROSE},.35)`, 1);

    if (mode === 'thinking') {
      for (let i = 0; i < 14; i++) arc(R * 0.77, t * 4 - i * 0.09, t * 4 - i * 0.09 + 0.1, `rgba(${PALE},${0.8 * (1 - i / 14)})`, 3);
    }
  }

  function draw(ms, step = 0) {
    const t = ms / 1000;
    const R = size * 0.49;
    const linear = still.matches ? 1 : Math.min(1, (ms - born) / 1600);
    const intro = 1 - (1 - linear) ** 3;
    ctx.clearRect(-canvas.width, -canvas.height, canvas.width * 2, canvas.height * 2);
    if (R <= 0) return;

    const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, R * 0.8);
    const light = (now.glow + energy * 0.35) * intro * (0.92 + Math.sin(t * 1.6) * 0.08);
    glow.addColorStop(0, `rgba(${ROSE},${0.36 * light})`);
    glow.addColorStop(0.45, `rgba(${CHERRY},${0.28 * light})`);
    glow.addColorStop(1, `rgba(${CHERRY},0)`);
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, R * 0.8, 0, TAU);
    ctx.fill();

    // Сонсоход долгион дотогшоо, ярихад гадагшаа явна.
    ripples = ripples.filter((r) => (r.age += step * 0.7) < 1);
    for (const r of ripples) arc(R * (0.42 + 0.5 * (r.inward ? 1 - r.age : r.age)), 0, TAU, `rgba(${ROSE},${0.4 * Math.sin(r.age * Math.PI)})`, 1.5);

    ctx.globalAlpha = intro;
    drawSphere(R * (0.6 + 0.4 * intro), t);
    ctx.globalAlpha = 1;
    drawRings(R, t, intro);
  }

  function frame(ms) {
    if (!visible) return;
    requestAnimationFrame(frame);
    if (still.matches || !size) return;
    if (mode === 'idle' && !ripples.length && ms - born > 2000 && ms - last < 30) return; // амарч байхдаа Mac-ийг ачаалахгүй
    const step = Math.min(0.05, (ms - last) / 1000);
    last = ms;
    const target = MODES[mode];
    const ease = 1 - Math.exp(-step * 5);
    for (const key of Object.keys(now)) now[key] += (target[key] - now[key]) * ease;
    angle += step * now.spin;

    const sound = readSound?.();
    let total = 0;
    bars.forEach((v, i) => {
      const mirrored = Math.min(i, bars.length - i);
      let goal = 0;
      if (sound) goal = sound[2 + mirrored] / 255;
      else if (mode === 'listening') goal = 0.12 + 0.1 * Math.sin(ms / 180 + mirrored * 0.6) + energy * 0.5;
      total += goal;
      bars[i] = v + (goal - v) * (1 - Math.exp(-step * (goal > v ? 22 : 9)));
    });
    energy = sound ? energy + (total / bars.length - energy) * ease * 2 : energy * Math.exp(-step * 3);

    if ((mode === 'listening' || mode === 'speaking') && ms > nextRipple) {
      ripples.push({ age: 0, inward: mode === 'listening' });
      nextRipple = ms + 650;
    }
    draw(ms, step);
  }

  new ResizeObserver(fit).observe(canvas);
  still.addEventListener('change', () => draw(performance.now()));

  return {
    // Дэлгэц дээр харагдахгүй үед зурахгүй.
    setVisible(next) {
      if (next === visible) return;
      visible = next;
      if (visible) { last = performance.now(); requestAnimationFrame(frame); }
    },
    setMode(next) { mode = next; if (still.matches) { Object.assign(now, MODES[next]); draw(performance.now()); } },
    setSound(reader) { readSound = reader; },
    setLevel(level) { energy = Math.max(energy, level); },
    pulse() { energy = Math.min(1, energy + 0.35); },
  };
}

const EN = document.documentElement.lang === 'en';
const LABELS = EN
  ? { idle: 'Ready', listening: 'Listening', thinking: 'Thinking', speaking: 'Speaking' }
  : { idle: 'Бэлэн', listening: 'Сонсож байна', thinking: 'Бодож байна', speaking: 'Ярьж байна' };
const clock = () => new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Ulaanbaatar', hour: '2-digit', minute: '2-digit' }).format(new Date());

// [хэлсэн, хариулсан, англи орчуулга хоёр]
const TALK = [
  () => ['Хэдэн цаг болж байна?', `Одоо ${clock()} болж байна.`, 'What time is it?', `It’s ${clock()} now.`],
  () => ['YouTube дээр монгол дуу тавь', 'YouTube дээр «монгол дуу» тавилаа.', 'Play Mongolian music on YouTube', 'Playing “Mongolian music” on YouTube.'],
  () => ['10 минутын дараа цай уу гэж сануул', '10 минутын таймер тавилаа. «цай уу» гэж сануулна.', 'Remind me to drink tea in 10 minutes', '10-minute timer set. I’ll remind you: “drink tea”.'],
  () => ['Дууг 30 болго', 'Дууг 30% болголоо.', 'Set the volume to 30', 'Volume set to 30%.'],
];

const demo = document.getElementById('jarvisDemo');
if (demo && 'IntersectionObserver' in window) {
  const part = (name) => demo.querySelector('.jarvis-' + name);
  const [status, line, note] = [part('status'), part('line'), part('note')];
  const hud = createHud(demo.querySelector('canvas'));
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  demo.classList.add('is-live');

  let visible = false;
  let wake = null;
  const wait = (ms) => new Promise((done) => setTimeout(done, ms));
  const onScreen = async () => { while (!visible) await new Promise((done) => { wake = done; }); };

  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    hud.setVisible(visible);
    if (visible && wake) { wake(); wake = null; }
  }, { threshold: 0.15 }).observe(demo);

  const setMode = (mode) => {
    demo.dataset.mode = mode;
    status.textContent = LABELS[mode];
    hud.setMode(mode);
  };

  async function say(text, translation, perWord, onWord) {
    const words = text.split(' ');
    note.textContent = EN ? translation : '';
    for (let i = 1; i <= words.length; i++) {
      line.textContent = words.slice(0, i).join(' ');
      onWord();
      await wait(perWord);
    }
  }

  // Ярих үеийн дууны долгионыг дуурайна.
  const levels = new Uint8Array(64);
  const voice = () => {
    const t = performance.now() / 1000;
    const loud = 0.45 + 0.35 * Math.sin(t * 9) * Math.sin(t * 3.1);
    for (let i = 0; i < levels.length; i++) {
      levels[i] = Math.max(0, Math.min(255, 255 * loud * (0.55 + 0.45 * Math.sin(i * 0.9 + t * 13)) * (1 - i / 90)));
    }
    return levels;
  };

  (async () => {
    if (still.matches) {
      const [, answer, , english] = TALK[2]();
      setMode('speaking');
      line.textContent = answer;
      note.textContent = EN ? english : '';
      return;
    }
    for (let i = 0; ; i = (i + 1) % TALK.length) {
      await onScreen();
      const [heard, answer, heardEn, answerEn] = TALK[i]();
      setMode('listening');
      line.textContent = '';
      note.textContent = '';
      await wait(700);
      await say(heard, heardEn, 330, () => hud.setLevel(0.6));
      await wait(600);
      setMode('thinking');
      await wait(900);
      setMode('speaking');
      hud.setSound(voice);
      await say(answer, answerEn, 380, () => hud.pulse());
      await wait(500);
      hud.setSound(null);
      setMode('idle');
      await wait(1800);
    }
  })();
}
