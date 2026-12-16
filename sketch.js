// SETTINGS
const W = 600, H = 800, SIZE = 125;
const PAPER = '#ffffff', INK = '#111111';
const SERIF = 'Instrument Serif, Georgia, serif', SANS = 'Inter Tight, Helvetica, sans-serif';
// box centres: the same five points as your first version
const SLOTS = [
  { x: 110, y: 455, name: 'pinky' },
  { x: 205, y: 285, name: 'ring' },
  { x: 385, y: 230, name: 'index' },
  { x: 485, y: 390, name: 'thumb' },
  { x: 310, y: 575, name: 'palm' }
];
const COLOURS = ['#eaff3a', '#3d5bff', '#ff4f9a', '#ff5a1f', '#35c46a', '#a97bff'];
const WORDS = ['oh!', 'mine', 'soft', 'keep', 'hmm…', 'again'];

const ICONS = {
  heart: ['0110110', '1111111', '1111111', '0111110', '0011100', '0001000'],
  spark: ['0001000', '0001000', '0011100', '1111111', '0011100', '0001000', '0001000'],
  check: ['0000001', '0000011', '1000110', '1101100', '0111000', '0010000'],
  cross: ['1100011', '0110110', '0011100', '0110110', '1100011'],
  bolt:  ['00011', '00110', '01100', '11111', '00110', '01100', '11000'],
  fire:  ['0001000', '0011000', '0011100', '0111110', '1110111', '1100011', '0111110']
};

// STATE
const items = [null, null, null, null, null];
let handImg = null, fistImg = null;
let selected = -1, target = 0, busy = false, shakeStart = -1;
let collage = null, lastLayout = '', exporting = false;
let ui = {};

const popSound = new Audio('sound/pop.mp3');
const shakeSound = new Audio('sound/shake.mp3');
const doneSound = new Audio('sound/done.mp3');

function play(sound) {
  sound.currentTime = 0;
  sound.play().catch(err => console.log('sound failed:', err.name, err.message));
}

function setup() {
  const cnv = createCanvas(W, H);
  cnv.parent('stage');
  pixelDensity(2);
  loadImage('hand.png', img => handImg = img, () => {});
  loadImage('fist.png', img => fistImg = img, () => {}); 

  for (const id of ['file', 'status', 'panel', 'which', 'colorA', 'colorB', 'thick', 'word',
                    'all', 'replace', 'shake', 'shakeLabel', 'export',
                    'editor', 'mixer', 'again', 'title', 'index']) ui[id] = document.getElementById(id);
  cnv.elt.addEventListener('click', onCanvasClick);
  ui.file.addEventListener('change', onFile);
  document.querySelectorAll('[data-edge]').forEach(b =>
    b.addEventListener('click', () => setEdge({ edge: b.dataset.edge })));
  ui.colorA.addEventListener('input', () => setEdge({ a: ui.colorA.value }));
  ui.colorB.addEventListener('input', () => setEdge({ b: ui.colorB.value }));
  ui.thick.addEventListener('input', () => setEdge({ thick: Number(ui.thick.value) }));
  ui.word.addEventListener('input', () => { if (items[selected]) items[selected].word = ui.word.value; updateIndex(); });
  document.querySelectorAll('[data-layout]').forEach(b =>
    b.addEventListener('click', () => { makeCollage(b.dataset.layout); updateUI(); }));
  ui.again.addEventListener('click', () => { makeCollage(collage.layout); updateUI(); });
  ui.all.addEventListener('click', useOnAll);
  ui.replace.addEventListener('click', () => openFile(selected));
  ui.shake.addEventListener('click', onShake);
  ui.export.addEventListener('click', exportPNG);
  updateUI();
}

function draw() {
  background(PAPER);
  if (collage) drawCollage();
  else if (shakeStart >= 0) drawShake();
  else drawTemplate();
}

// TEMPLATE
function words(str, x, y, size, font = SANS, align = LEFT, col = INK) {
  noStroke(); fill(col);
  textFont(font); textSize(size); textAlign(align, BASELINE);
  text(str, x, y);
}

function drawTemplate() {
  if (exporting) { 
    stroke(INK); strokeWeight(1);
    line(24, 78, W - 24, 78);
    words('what are you holding?', 24, 62, 40, SERIF);
    words(`(${items.filter(Boolean).length}/5)`, W - 24, 62, 13, SANS, RIGHT);
  }
  drawHand();
  SLOTS.forEach(drawSlot);
}

function drawHand() {
  if (handImg) return drawFitted(handImg, W / 2, 470, 520, 660);
  
  noStroke(); fill('#dfb59c');
  beginShape();
  [[215,800],[225,650],[170,520],[105,315],[125,285],[150,300],[215,430],[170,200],[195,170],[222,185],
   [262,400],[245,160],[275,140],[300,158],[315,400],[340,215],[368,205],[385,230],[375,500],
   [455,425],[485,420],[480,450],[415,610],[360,690],[360,800]].forEach(p => vertex(p[0], p[1]));
  endShape(CLOSE);
}

function drawSlot(slot, i) {
  const item = items[i];
  const l = slot.x - SIZE / 2, t = slot.y - SIZE / 2;
  if (item) {
    const hop = !exporting && millis() - item.born < 500 ? sin((millis() - item.born) / 500 * PI) * 14 : 0;
    drawFitted(item.art, slot.x, slot.y - hop, SIZE * 1.15, SIZE * 1.15);
    if (item.word) tag(item.word, slot.x, t + SIZE + 8);
    if (!exporting && selected === i) {
      dashedBox(l, t);
      noStroke(); fill(INK); circle(l + SIZE, t, 24);
      words('×', l + SIZE, t + 6, 18, SANS, CENTER, PAPER);
    }
    return;
  }
  if (exporting) return;
  noStroke(); fill(255, 255, 255, 220); rect(l, t, SIZE, SIZE);
  dashedBox(l, t);
  stroke(INK); strokeWeight(1.5);
  line(slot.x - 12, slot.y, slot.x + 12, slot.y);
  line(slot.x, slot.y - 12, slot.x, slot.y + 12);
  words(`${i + 1}. ${slot.name}`, l + 7, t + SIZE - 8, 12);
}

function dashedBox(l, t) {
  noFill(); stroke(INK); strokeWeight(1);
  drawingContext.setLineDash([5, 5]);
  rect(l, t, SIZE, SIZE);
  drawingContext.setLineDash([]);
}

function tag(str, x, y) {
  textFont(SANS); textSize(12);
  const w = textWidth(str) + 14;
  noStroke(); fill('#eaff3a'); rect(x - w / 2, y - 10, w, 20);
  words(str, x, y + 4, 12, SANS, CENTER);
}

function drawFitted(img, x, y, maxW, maxH) {
  const s = Math.min(maxW / img.width, maxH / img.height);
  const w = img.width * s, h = img.height * s;
  if (img instanceof HTMLCanvasElement) drawingContext.drawImage(img, x - w / 2, y - h / 2, w, h);
  else { imageMode(CENTER); image(img, x, y, w, h); }
}

// SHAKE
function onShake() {
  if (collage) collage = null;
  else { shakeStart = millis(); selected = -1; setTimeout(() => play(shakeSound), 700);}
  updateUI();
}

function drawShake() {
  const t = millis() - shakeStart;
  if (t >= 2300) {
    shakeStart = -1;
    makeCollage();
    shakeSound.pause();
    play(doneSound);
    updateUI();
    drawCollage();
    return;
  }
  const p = Math.min(1, t / 700);
  const jolt = t < 700 ? 0 : sin(t * 0.035);
  push();
  translate(W / 2 + jolt * 22, 760);
  rotate(jolt * 0.09);
  translate(-W / 2, -760);
  if (fistImg && p === 1) drawFitted(fistImg, W / 2, 510, 420, 560);
  else {
    translate(W / 2, 520); scale(1 - 0.2 * p, 1 - 0.1 * p); translate(-W / 2, -520);
    drawHand();
  }
  pop();
  items.forEach((item, i) => {
    if (item && p < 1) drawFitted(item.art, lerp(SLOTS[i].x, W / 2, p), lerp(SLOTS[i].y, 500, p),
                                  SIZE * (1 - p), SIZE * (1 - p));
  });
  words('shaking…', W / 2, 90, 44, SERIF, CENTER);
}

// COLLAGE
const LAYOUTS = ['scatter', 'index', 'map', 'menu', 'windows'];

function makeCollage(layout) {
  const last = collage ? collage.layout : lastLayout;
  if (!layout) layout = shuffle(LAYOUTS.filter(l => l !== last))[0];
  lastLayout = layout;
  collage = { layout, seed: Math.floor(Math.random() * 1e9) };
}


function seeded(seed) {
  return () => {
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function drawCollage() {
  const r = seeded(collage.seed);
  const R = {
    range: (a, b) => a + r() * (b - a),
    pick: list => list[Math.floor(r() * list.length)],
    mix: list => {
      const a = list.slice();
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(r() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    }
  };
  const spare = R.mix(WORDS);
  const pieces = R.mix(items.filter(Boolean).map((it, i) => ({ art: it.art, word: it.word || spare[i] })));
  push();
  ({ scatter: layoutScatter, index: layoutIndex, map: layoutMap,
     menu: layoutMenu, windows: layoutWindows })[collage.layout](pieces, R);
  pop();
}

const titleOr = fallback => ui.title.value.trim() || fallback;


function piece(art, x, y, size, angle = 0) {
  push(); translate(x, y); rotate(angle);
  drawFitted(art, 0, 0, size, size);
  pop();
}


function fitted(str, x, y, size, maxW, font, align = LEFT, col = INK) {
  textFont(font); textSize(size);
  const w = textWidth(str);
  words(str, x, y, w > maxW ? size * maxW / w : size, font, align, col);
}

function clipped(x, y, w, h, radius, paint) {
  const c = drawingContext;
  c.save(); c.beginPath(); c.roundRect(x, y, w, h, radius); c.clip();
  paint();
  c.restore();
}


function syllables(str) {
  const parts = str.split(/\s+/);
  if (parts.length > 1) return parts.slice(0, 4);
  const n = /[一-鿿]/.test(str) ? 2 : Math.max(2, Math.ceil(str.length / 3));
  return (str.match(new RegExp(`.{1,${n}}`, 'g')) || [str]).slice(0, 4);
}

function layoutScatter(pieces, R) {
  background(R.pick(['#f3edcb', '#ffffff', '#e3ecf7', '#f6e3ea']));
  const parts = syllables(titleOr(R.pick(['col lec tion', 'keep sa kes', 'hold ing on', 'my stu ff'])));
  const flip = R.range(0, 1) < 0.5;
  const places = R.mix([[30, 250], [190, 390], [40, 540], [300, 710]]);
  places.sort((a, b) => a[1] - b[1]);
  parts.forEach((p, i) => {
    const [x, y] = places[i];
    fitted(p, flip ? W - x : x, y, 150, 300, SANS, flip ? RIGHT : LEFT);
  });
  const spots = [[75, 85], [215, 70], [350, 95], [505, 80], [410, 215], [535, 270], [80, 340],
                 [515, 400], [380, 500], [530, 545], [90, 630], [210, 630], [70, 740], [220, 740], [120, 450], [330, 310]];
  R.mix(spots).forEach(([x, y], i) => {
    piece(pieces[i % pieces.length].art, (flip ? W - x : x) + R.range(-15, 15), y + R.range(-12, 12),
          R.range(70, 125), R.range(-0.4, 0.4));
  });
}


function layoutIndex(pieces, R) {
  background('#ececea');
  const boxes = R.pick([
    [[80, 30, 150, 300], [242, 30, 150, 145], [404, 30, 170, 145], [242, 187, 332, 143], [80, 342, 240, 240], [332, 342, 242, 114], [332, 468, 242, 114]],
    [[80, 30, 245, 245], [337, 30, 237, 120], [337, 162, 237, 113], [80, 287, 150, 295], [242, 287, 150, 145], [404, 287, 170, 295], [242, 444, 150, 138]],
    [[80, 30, 494, 170], [80, 212, 160, 160], [252, 212, 160, 370], [424, 212, 150, 240], [80, 384, 160, 198], [424, 464, 150, 118]]
  ]);
  boxes.forEach(([x, y, w, h], i) => {
    const p = pieces[i % pieces.length];
    const radius = R.pick([14, Math.min(w, h) / 2]);
    noStroke(); fill('#ffffff'); rect(x, y, w, h, radius);
    const zoom = i >= pieces.length ? R.range(1.1, 1.7) : 0.82; // repeats are close-ups
    clipped(x, y, w, h, radius, () =>
      piece(p.art, x + w / 2, y + h / 2, (zoom > 1 ? Math.max(w, h) : Math.min(w, h)) * zoom, R.range(-0.2, 0.2)));
    noFill(); stroke(INK); strokeWeight(1.2); rect(x, y, w, h, radius);
    fill('#ffffff'); circle(x + 18, y + 18, 28);
    words(String(i + 1).padStart(2, '0'), x + 18, y + 22, 11, SANS, CENTER);
  });
  push(); translate(52, 582); rotate(-HALF_PI);
  fitted(titleOr('essentials, apparently').toUpperCase(), 0, 0, 40, 550, SANS);
  pop();
  stroke(INK); strokeWeight(1); line(26, 610, 574, 610);
  pieces.forEach((p, i) => {
    words(`${String(i + 1).padStart(2, '0')}.`, 80, 640 + i * 30, 14);
    fitted(p.word, 130, 640 + i * 30, 22, 440, SERIF);
    stroke(INK); strokeWeight(0.5); line(80, 649 + i * 30, 574, 649 + i * 30);
  });
}


function layoutMap(pieces, R) {
  background('#faf8f2');
  stroke('#e4e0d4'); strokeWeight(1);
  for (let x = 30; x < W; x += 60) line(x, 0, x, H);
  for (let y = 30; y < H; y += 60) line(0, y, W, y);
  const cells = [];
  for (let c = 0; c < 3; c++) for (let row = 0; row < 4; row++) cells.push([120 + c * 180, 95 + row * 165]);
  const accent = R.pick(['#3d82f6', '#ff5a1f', '#111111', '#35a862']);
  R.mix(cells).slice(0, 8).sort((a, b) => a[1] - b[1]).forEach(([cx, cy], i) => {
    const p = pieces[i % pieces.length];
    const s = R.range(110, 160), x = cx + R.range(-35, 35) - s / 2, y = cy + R.range(-25, 20) - s / 2;
    noStroke(); fill(0, 0, 0, 18); rect(x + 4, y + 6, s, s, 8);
    stroke('#d8d5cc'); strokeWeight(1); fill('#ffffff'); rect(x, y, s, s, 8);
    noStroke(); triangle(x + s / 2 - 10, y + s, x + s / 2 + 10, y + s, x + s / 2, y + s + 12);
    clipped(x + 5, y + 5, s - 10, s - 10, 4, () => {
      noStroke(); fill(R.pick(['#f1efe8', '#e6edf8', '#f8e9e4'])); rect(x, y, s, s);
      piece(p.art, x + s / 2, y + s / 2, s * R.range(0.85, 1.25));
    });
    noStroke(); fill(accent); circle(x + s, y, 40);
    words(String(Math.floor(R.range(2, 99))), x + s, y + 6, 16, SANS, CENTER, '#ffffff');
    tag(p.word, x + s / 2, y + s + 24);
  });
  noStroke(); fill('#ffffff'); rect(20, 735, 560, 48, 24);
  fitted(titleOr('places my hands have been'), W / 2, 768, 30, 520, SERIF, CENTER);
}


function layoutMenu(pieces, R) {
  background('#ffffff');
  const [a, b] = R.pick([['#fff13a', '#27a844'], ['#8fd0f5', '#f59a23'], ['#ffc4dd', '#3d5bff'], ['#d7ff3a', '#7a4dff']]);
  const c = drawingContext;
  [[0, 130, 0], [W - 130, W, 1]].forEach(([x0, x1, side]) => {
    const g = c.createLinearGradient(x0, 0, x1, 0);
    g.addColorStop(side, a); g.addColorStop(1 - side, '#ffffff');
    c.fillStyle = g; c.fillRect(x0, 0, x1 - x0, H);
  });
  const spots = R.mix([[185, 120], [430, 150], [300, 270], [130, 350], [465, 370], [270, 465], [145, 600], [430, 565], [320, 690]]).slice(0, 7);
  const route = spots.slice().sort((p, q) => p[1] - q[1]);
  c.strokeStyle = b; c.lineWidth = 7; c.setLineDash([18, 12]);
  c.beginPath(); c.moveTo(R.range(100, 500), -10);
  let prev = [300, 0];
  route.concat([[R.range(100, 500), 810]]).forEach(([x, y]) => {
    c.quadraticCurveTo(prev[0] + R.range(-150, 150), (prev[1] + y) / 2, x, y);
    prev = [x, y];
  });
  c.stroke(); c.setLineDash([]);
  spots.forEach(([x, y], i) => {
    const p = pieces[i % pieces.length];
    const s = R.range(130, 175);
    stroke(b); strokeWeight(1.5); fill('#ffffff'); ellipse(x, y, s, s * 0.82);
    piece(p.art, x, y - 6, s * 0.82, R.range(-0.3, 0.3));
    const lx = x + R.pick([-1, 1]) * s * 0.42, ly = y + s * 0.28;
    noStroke(); fill(b); rect(lx - 26, ly - 14, 52, 28);
    fitted(p.word, lx, ly + 5, 15, 46, SANS, CENTER, '#ffffff');
  });
  push(); translate(36, 30); rotate(HALF_PI);
  fitted(titleOr('it will never be the same'), 0, 0, 38, 500, SERIF, LEFT, b);
  pop();
  words('hand / held', W - 24, H - 22, 18, SERIF, RIGHT, b);
}


function layoutWindows(pieces, R) {
  background(R.pick(['#ffffff', '#cfe0f3', '#dfe8d2', '#b9b9b9']));
  const spots = R.mix([[30, 30], [310, 50], [160, 170], [20, 300], [330, 270], [200, 420], [40, 540], [320, 520], [230, 80]]);
  spots.forEach(([x0, y0], i) => {
    const p = pieces[i % pieces.length];
    const w = R.range(180, 260), h = R.range(150, 230);
    const x = x0 + R.range(-20, 20), y = y0 + R.range(-15, 25);
    stroke(INK); strokeWeight(1.2); fill('#ffffff'); rect(x, y, w, h);
    fill(R.pick(['#ffffff', '#eaff3a', '#ffb7d5', '#b9ccff'])); rect(x, y, w, 24);
    fill('#ffffff'); rect(x + 7, y + 6, 12, 12);
    fitted(`${p.word}.${R.pick(['jpg', 'png', 'zip', 'txt'])}`, x + w / 2, y + 17, 13, w - 60, SANS, CENTER);
    clipped(x + 1, y + 25, w - 2, h - 26, 0, () =>
      piece(p.art, x + w / 2, y + 24 + (h - 24) / 2, Math.min(w, h - 24) * R.range(0.85, 1.3)));
  });
  
  const title = titleOr('do not delete');
  textFont(SERIF); textSize(76);
  const tw = Math.min(520, textWidth(title));
  stroke(INK); strokeWeight(1.2); fill('#ffffff'); rect(300 - tw / 2 - 20, 685, tw + 40, 88);
  fitted(title, 300, 752, 76, 520, SERIF, CENTER);
}

function pixelIcon({ name, x, y, cell, colour }) {
  const rows = ICONS[name];
  noStroke(); fill(colour === '#eaff3a' ? '#ff5a1f' : colour);
  rows.forEach((row, r) => [...row].forEach((v, c) => {
    if (v === '1') rect(x + (c - row.length / 2) * cell, y + (r - rows.length / 2) * cell, cell + 0.5, cell + 0.5);
  }));
}

function bubble(str, x, y) {
  textFont(SANS); textSize(15);
  const w = Math.max(52, textWidth(str) + 28);
  stroke(INK); strokeWeight(1.2); fill('#ffffff');
  ellipse(x, y, w, 32);
  words(str, x, y + 5, 15, SANS, CENTER);
}

// UPLOAD SETTINGS
function onCanvasClick(e) {
  if (busy || collage || shakeStart >= 0) return;
  const box = e.currentTarget.getBoundingClientRect();
  const mx = (e.clientX - box.left) * W / box.width;
  const my = (e.clientY - box.top) * H / box.height;
  const s = items[selected] && SLOTS[selected];
  if (s && dist(mx, my, s.x + SIZE / 2, s.y - SIZE / 2) < 16) {
    items[selected] = null; selected = -1; updateUI();
    return;
  }
  const i = SLOTS.findIndex(p => Math.abs(mx - p.x) < SIZE / 2 && Math.abs(my - p.y) < SIZE / 2);
  if (i >= 0 && !items[i]) return openFile(i);
  selected = i;
  updateUI();
}

function openFile(i) {
  target = i;
  ui.file.value = '';
  ui.file.click();
}

async function onFile() {
  const file = ui.file.files[0];
  if (!file) return;
  busy = true; updateUI();
  let message = '';
  try {
    const { canvas, cut } = cutOut(await readImage(file));
    const item = { source: canvas, edge: 'none', a: ui.colorA.value, b: ui.colorB.value,
                   thick: 8, word: '', born: millis() };
    render(item);
    items[target] = item;
    selected = target;
    play(popSound);  
    if (!cut) message = 'Busy background, so it stays a photo. A plain background or transparent PNG cuts out best.';
  } catch (err) {
    console.error(err);
    message = `Couldn't open “${file.name}” (${file.type || 'unknown type'}, ${err.name}: ${err.message}).`;
  }
  busy = false; updateUI();
  if (message) ui.status.textContent = message;
}

async function readImage(file) {
  try {
    return await createImageBitmap(file);
  } catch (e) {
    const url = await new Promise((ok, fail) => {
      const reader = new FileReader();
      reader.onload = () => ok(reader.result);
      reader.onerror = () => fail(reader.error);
      reader.readAsDataURL(file);
    });
    const el = new Image();
    el.src = url;
    await el.decode();
    return el;
  }
}

// PNG UPLOAD 
function cutOut(el) {
  const s = Math.min(1, 700 / Math.max(el.width, el.height));
  const c = newCanvas(Math.max(1, Math.round(el.width * s)), Math.max(1, Math.round(el.height * s)));
  const ctx = c.getContext('2d');
  ctx.drawImage(el, 0, 0, c.width, c.height);
  let data;
  try { data = ctx.getImageData(0, 0, c.width, c.height); }
  catch (e) { return { canvas: c, cut: false }; } // browser blocks pixel access
  const d = data.data, w = c.width, h = c.height;

  let clear = 0;
  for (let i = 3; i < d.length; i += 4) if (d[i] < 20) clear++;
  if (clear > w * h * 0.02) return { canvas: cropToContent(c), cut: true };

  const border = [];
  for (let x = 0; x < w; x++) border.push(x, (h - 1) * w + x);
  for (let y = 0; y < h; y++) border.push(y * w, y * w + w - 1);
  const median = k => border.map(p => d[p * 4 + k]).sort((a, b) => a - b)[border.length >> 1];
  const bg = [median(0), median(1), median(2)];
  const near = p => Math.hypot(d[p * 4] - bg[0], d[p * 4 + 1] - bg[1], d[p * 4 + 2] - bg[2]) < 42;
  if (border.filter(near).length < border.length * 0.75) return { canvas: c, cut: false };

  const seen = new Uint8Array(w * h), stack = border.slice();
  while (stack.length) {
    const p = stack.pop();
    if (seen[p]) continue;
    seen[p] = 1;
    if (!near(p)) continue;
    d[p * 4 + 3] = 0;
    const x = p % w;
    if (x > 0) stack.push(p - 1);
    if (x < w - 1) stack.push(p + 1);
    if (p >= w) stack.push(p - w);
    if (p < w * (h - 1)) stack.push(p + w);
  }
 
  let left = 0;
  for (let i = 3; i < d.length; i += 4) if (d[i] > 20) left++;
  if (left < w * h * 0.04) return { canvas: c, cut: false };
  ctx.putImageData(data, 0, 0);
  return { canvas: cropToContent(c), cut: true };
}


function cropToContent(c) {
  const { data } = c.getContext('2d').getImageData(0, 0, c.width, c.height);
  let x0 = c.width, y0 = c.height, x1 = -1, y1 = -1;
  for (let y = 0; y < c.height; y++) {
    for (let x = 0; x < c.width; x++) {
      if (data[(y * c.width + x) * 4 + 3] > 20) {
        x0 = Math.min(x0, x); x1 = Math.max(x1, x);
        y0 = Math.min(y0, y); y1 = Math.max(y1, y);
      }
    }
  }
  if (x1 < 0) return c;
  const out = newCanvas(x1 - x0 + 1, y1 - y0 + 1);
  out.getContext('2d').drawImage(c, -x0, -y0);
  return out;
}

// EDGE
function silhouette(src, colour) {
  const c = newCanvas(src.width, src.height), x = c.getContext('2d');
  x.drawImage(src, 0, 0);
  x.globalCompositeOperation = 'source-in';
  x.fillStyle = colour;
  x.fillRect(0, 0, c.width, c.height);
  return c;
}

function edged(item) {
  const { source: src, edge, a, b } = item;
  if (edge === 'none') return src;
  const r = Math.round(Math.max(src.width, src.height) * item.thick / 100); // edge width
  const pad = r * 2;
  const out = newCanvas(src.width + pad * 2, src.height + pad * 2);
  const o = out.getContext('2d');
  const shape = silhouette(src, a);
  const grow = radius => {
    for (let t = 0; t < Math.PI * 2; t += Math.PI / 20) {
      o.drawImage(shape, pad + Math.cos(t) * radius, pad + Math.sin(t) * radius);
    }
  };
  const glow = () => {
    o.shadowColor = a;
    o.shadowBlur = r * 1.8;
    for (let i = 0; i < 4; i++) o.drawImage(shape, pad, pad);
    o.shadowBlur = 0;
  };

  if (edge === 'glow') glow();
  if (edge === 'outline') grow(r);
  if (edge === 'gradient') {
    grow(r);
    o.globalCompositeOperation = 'source-in';
    const g = o.createLinearGradient(0, 0, out.width, out.height);
    g.addColorStop(0.15, a);
    g.addColorStop(0.85, b);
    o.fillStyle = g;
    o.fillRect(0, 0, out.width, out.height);
    o.globalCompositeOperation = 'source-over';
  }
  if (edge === 'dots') {
   
    glow();
    const alpha = o.getImageData(0, 0, out.width, out.height).data;
    o.clearRect(0, 0, out.width, out.height);
    o.fillStyle = a;
    const step = Math.max(4, Math.round(r / 2.2));
    for (let y = 0, row = 0; y < out.height; y += step, row++) {
      for (let x = (row % 2) * (step >> 1); x < out.width; x += step) {
        const v = alpha[(y * out.width + x) * 4 + 3] / 255;
        if (v < 0.08) continue;
        o.beginPath();
        o.arc(x, y, step * 0.55 * Math.sqrt(v), 0, Math.PI * 2);
        o.fill();
      }
    }
  }
  o.drawImage(src, pad, pad);
  return out;
}


function render(item) {
  try {
    item.art = edged(item);
  } catch (e) {
    console.error(e);
    item.art = item.source;
  }
}

function setEdge(change) {
  const item = items[selected];
  if (!item) return;
  Object.assign(item, change);
  // picking a colour or width with no edge yet switches one on
  if (!change.edge && item.edge === 'none') item.edge = change.b ? 'gradient' : 'glow';
  render(item);
  updateUI();
}

function useOnAll() {
  const from = items[selected];
  if (!from) return;
  for (const item of items) {
    if (!item || item === from) continue;
    Object.assign(item, { edge: from.edge, a: from.a, b: from.b, thick: from.thick });
    render(item);
  }
}

function newCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}

// UI DESIGN
function updateUI() {
  const count = items.filter(Boolean).length;
  const shaking = shakeStart >= 0;
  const item = collage || shaking ? null : items[selected];
  ui.editor.hidden = !!collage;
  ui.mixer.hidden = !collage;
  document.querySelectorAll('[data-layout]').forEach(b =>
    b.classList.toggle('on', !!collage && collage.layout === b.dataset.layout));
  updateIndex();
  ui.panel.disabled = !item || busy;
  ui.which.textContent = item ? `${selected + 1}. ${SLOTS[selected].name}` : '—';
  document.querySelectorAll('[data-edge]').forEach(b =>
    b.classList.toggle('on', !!item && item.edge === b.dataset.edge));
  if (item) {
    ui.colorA.value = item.a;
    ui.colorB.value = item.b;
    ui.thick.value = item.thick;
    if (ui.word.value !== item.word) ui.word.value = item.word;
  }
  ui.shake.disabled = busy || shaking || count < 2;
  ui.shakeLabel.textContent = collage ? '← Back to hand' : 'Shake hand →';
  ui.export.disabled = busy || shaking || count < 1;
  ui.status.textContent = busy ? 'Cutting out…'
    : shaking ? '' : collage ? 'Press the circle to go back to your hand.'
    : count === 0 ? 'Click a + to add something you hold.'
    : count < 2 ? 'Add one more to shake. Click an object to edit it.'
    : 'Click an object to edit it, or shake.';
}


function updateIndex() {
  ui.index.replaceChildren(...SLOTS.map((slot, i) => {
    const row = document.createElement('li');
    for (const value of [`0${i + 1}`, slot.name, items[i] ? items[i].word || 'held' : '—']) {
      const cell = document.createElement('span');
      cell.textContent = value;
      row.append(cell);
    }
    return row;
  }));
}

function exportPNG() {
  exporting = true;
  redraw();
  saveCanvas(collage ? 'handheld-collage' : 'handheld-template', 'png');
  exporting = false;
}

