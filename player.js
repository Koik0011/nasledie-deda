(async () => {
// Данные кадров берутся из Supabase; если база недоступна, сайт работает на встроенной копии (data.js).
const SB_URL = "https://ietymxxysoxmwqqewwwp.supabase.co/rest/v1/";
const SB_KEY = "sb_publishable_UmEne12lXckaG08_JkbbBQ_ebzzhprb"; // публичный ключ: только чтение (RLS)
let EPS = window.FILM || [], source = "встроенная копия";
try {
  const h = { apikey: SB_KEY };
  const [eR, sR] = await Promise.all([
    fetch(SB_URL + "anim_episodes?select=*&order=id", { headers: h }),
    fetch(SB_URL + "anim_shots?select=*&order=episode,idx", { headers: h })
  ]);
  if (!eR.ok || !sR.ok) throw new Error("HTTP " + eR.status + "/" + sR.status);
  const eps = await eR.json(), shots = await sR.json();
  if (!eps.length || !shots.length) throw new Error("empty");
  EPS = eps.map(e => ({ id: e.id, title: e.title, total: e.total, video: e.video,
    shots: shots.filter(s => s.episode === e.id).map(s => ({ ...s, lines: s.lines || [] })) }));
  source = "Supabase";
} catch (err) { console.warn("Supabase недоступен, использую data.js", err); }
const $ = id => document.getElementById(id);
const lab = {fast:"Быстро", mid:"Живо", slow:"Медленно", pause:"Пауза"};
const fmt = s => { s = Math.max(0, Math.floor(s)); return Math.floor(s/60) + ":" + String(s%60).padStart(2,"0"); };
const vid = $("vid");
let ep = 0, cur = -1;

function build() {
  const e = EPS[ep];
  const strip = $("strip");
  strip.querySelectorAll("a").forEach(a => a.remove());
  strip.insertAdjacentHTML("afterbegin", e.shots.map((s, i) =>
    `<a href="#" data-i="${i}" class="t-${s.tempo}" style="width:${s.dur/e.total*100}%" title="${s.n ? "Кадр " + s.n : "Титр"} · ${lab[s.tempo]}"></a>`).join(""));
  $("epTitle").textContent = `Серия ${e.id}. «${e.title}»`;
  $("ep1").setAttribute("aria-pressed", ep === 0);
  $("ep2").setAttribute("aria-pressed", ep === 1);
  cur = -1; update();
}
function shotIndex(t) { const sh = EPS[ep].shots; let k = 0; for (let i = 0; i < sh.length; i++) if (t >= sh[i].start) k = i; return k; }
let sceneName = "";
function update() {
  const e = EPS[ep], t = vid.currentTime || 0;
  $("headPos").style.left = `calc(${Math.min(t, e.total)/e.total*100}% - 1px)`;
  $("time").textContent = `${fmt(t)} / ${fmt(e.total)}`;
  const i = shotIndex(t);
  if (i === cur) return;
  cur = i; const s = e.shots[i];
  // last caption seen up to this shot = where we are
  let place = "";
  for (let k = 0; k <= i; k++) if (e.shots[k].caption) place = e.shots[k].caption;
  $("iScene").textContent = place || (s.title ? "Титр" : "Начало серии");
  $("iShot").textContent = s.n ? `Кадр ${s.n} · ${s.plan}` : (s.title ? s.title.join(" · ") : "Титр");
  $("iTempo").innerHTML = `<i class="t-${s.tempo}"></i>${lab[s.tempo]}`;
  $("iMood").textContent = s.mood || "—";
  const pz = s.lines.filter(l => "pause" in l && l.note).map(l => `Пауза ${l.pause} с: ${l.note}`).join(" ");
  $("iFrame").textContent = s.frame + (pz ? " " + pz : "");
}
function loop() { update(); requestAnimationFrame(loop); }
vid.addEventListener("seeked", update);
$("strip").addEventListener("click", ev => {
  ev.preventDefault();
  const r = $("strip").getBoundingClientRect(), e = EPS[ep];
  vid.currentTime = Math.max(0, Math.min(.999, (ev.clientX - r.left) / r.width)) * e.total;
  update();
});
// Видео лежит частями по 3,5 МБ (ограничение загрузки); склеиваем их в браузере.
const PARTS = { 1: 3, 2: 3 }, urls = {};
async function videoUrl(id) {
  if (urls[id]) return urls[id];
  const n = PARTS[id] || 0, bufs = [];
  try {
    for (let k = 1; k <= n; k++) {
      if (srcEl) srcEl.textContent = `Загружаю видео: часть ${k} из ${n}`;
      const r = await fetch(`video/ep${id}-${k}.part`);
      if (!r.ok) throw new Error("HTTP " + r.status);
      bufs.push(await r.arrayBuffer());
    }
    urls[id] = URL.createObjectURL(new Blob(bufs, { type: "video/mp4" }));
  } catch (err) { console.warn("части видео недоступны", err); urls[id] = `ep${id}.mp4`; }
  if (srcEl) srcEl.textContent = "Данные кадров: " + source;
  return urls[id];
}
const srcEl = document.getElementById("src");
let token = 0;
const pick = async (i, autoplay) => { ep = i; build(); const my = ++token; const u = await videoUrl(EPS[i].id); if (my !== token) return; vid.src = u; vid.load(); if (autoplay) vid.play().catch(() => {}); };

$("ep1").onclick = () => pick(0);
$("ep2").onclick = () => pick(1);
vid.addEventListener("ended", () => { if (ep === 0) pick(1, true); });
pick(0); loop();
})();
