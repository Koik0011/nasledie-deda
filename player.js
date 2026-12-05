{
const EPS = window.FILM || [];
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
const pick = i => { ep = i; vid.src = `ep${EPS[i].id}.mp4`; vid.load(); build(); };
$("ep1").onclick = () => pick(0);
$("ep2").onclick = () => pick(1);
vid.addEventListener("ended", () => { if (ep === 0) { pick(1); vid.play().catch(() => {}); } });
build(); loop();
}
