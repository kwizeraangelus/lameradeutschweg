const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];

/* Sticky nav shadow + mobile menu */
const nav = $("#nav"), menu = $("#menu"), burger = $("#burger");
addEventListener("scroll", () => nav.classList.toggle("scrolled", scrollY > 10), { passive: true });
burger.addEventListener("click", () => {
  const open = menu.classList.toggle("open");
  burger.setAttribute("aria-expanded", open);
});
$$("#menu a").forEach(a => a.addEventListener("click", () => { menu.classList.remove("open"); burger.setAttribute("aria-expanded", false); }));

/* Image slider */
const slides = $$(".slide"), dots = $("#dots");
let i = 0, timer;
slides.forEach((_, n) => {
  const b = document.createElement("button");
  b.setAttribute("aria-label", "Go to slide " + (n + 1));
  b.addEventListener("click", () => { go(n); restart(); });
  dots.append(b);
});
function go(n) {
  i = (n + slides.length) % slides.length;
  slides.forEach((s, k) => s.classList.toggle("on", k === i));
  $$("button", dots).forEach((d, k) => d.classList.toggle("on", k === i));
}
function restart() { clearInterval(timer); timer = setInterval(() => go(i + 1), 5000); }
$(".prev").addEventListener("click", () => { go(i - 1); restart(); });
$(".next").addEventListener("click", () => { go(i + 1); restart(); });
// pause only while the visitor is using the arrows or dots (the whole hero is the slider now)
$$(".arrow, #dots").forEach(el => {
  el.addEventListener("mouseenter", () => clearInterval(timer));
  el.addEventListener("mouseleave", restart);
});
go(0); restart();

/* Scroll reveal + count-up numbers */
$$(".sec h2, .sub, .card, .path li, .about > *, .reg > *, details, .stats").forEach(el => el.classList.add("rv"));
const io = new IntersectionObserver(entries => entries.forEach(e => {
  if (!e.isIntersecting) return;
  e.target.classList.add("in");
  $$("[data-count]", e.target).forEach(count);
  io.unobserve(e.target);
}), { threshold: .15 });
$$(".rv").forEach(el => io.observe(el));

function count(el) {
  const end = +el.dataset.count, suf = el.dataset.suffix || "", t0 = performance.now(), dur = 1600;
  (function tick(t) {
    const p = Math.min((t - t0) / dur, 1), v = Math.round(end * (1 - Math.pow(1 - p, 3)));
    el.textContent = v.toLocaleString("en-US") + suf;
    if (p < 1) requestAnimationFrame(tick);
  })(t0);
}
