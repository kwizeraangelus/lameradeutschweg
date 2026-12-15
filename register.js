/* ---- Settings: change these ---- */
const EMAILJS = {
  publicKey: "",         // EmailJS > Account > General > Public Key
  serviceId: "",         // EmailJS > Email Services > Service ID
  templateId: "",        // template that emails the school (emailjs-templates/admin-notification.html)
  confirmTemplateId: ""  // optional: template that emails the student (emailjs-templates/student-confirmation.html)
};
const WHATSAPP_NUMBER = "250781425954"; // fallback used while EmailJS is not set up

async function sendEmailJS(templateId, params) {
  const r = await fetch("https://api.emailjs.com/api/v1.0/email/send", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ service_id: EMAILJS.serviceId, template_id: templateId, user_id: EMAILJS.publicKey, template_params: params })
  });
  if (!r.ok) throw new Error(await r.text());
}

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];

/* Nav */
const nav = $("#nav"), menu = $("#menu"), burger = $("#burger");
addEventListener("scroll", () => nav.classList.toggle("scrolled", scrollY > 10), { passive: true });
burger.addEventListener("click", () => burger.setAttribute("aria-expanded", menu.classList.toggle("open")));

/* Live summary + progress */
const form = $("#form"), status = $("#status"), bar = $("#bar");
const required = ["name", "email", "phone", "gender", "knowledge", "course", "session", "paymode", "paymethod"];
const get = n => (form.elements[n].value || "").trim();

function refresh() {
  $$("[data-s]").forEach(b => {
    const v = get(b.dataset.s);
    b.textContent = v || "-";
    b.classList.toggle("set", !!v);
  });
  bar.style.width = (required.filter(n => get(n)).length / required.length * 100) + "%";
}
form.addEventListener("input", refresh);
form.addEventListener("change", e => {
  const g = e.target.closest(".grp");
  if (g) g.classList.remove("invalid");
  refresh();
});

/* Dim the rest of the page while the form is in use */
const dim = document.createElement("div");
dim.className = "dim";
document.body.append(dim);
const setDim = on => dim.classList.toggle("on", on);
form.addEventListener("mouseenter", () => setDim(true));
form.addEventListener("mouseleave", () => { if (!form.contains(document.activeElement)) setDim(false); });
form.addEventListener("focusin", () => setDim(true));
form.addEventListener("focusout", e => { if (!form.contains(e.relatedTarget) && !form.matches(":hover")) setDim(false); });

/* Welcome video page */
const welcome = $("#done"), vid = $("#welcomeVideo");
function openWelcome() {
  welcome.hidden = false;
  document.body.style.overflow = "hidden";
  if (vid) { vid.currentTime = 0; if (!matchMedia("(prefers-reduced-motion: reduce)").matches) vid.play().catch(() => {}); }
  welcome.focus();
}
function closeWelcome() { welcome.hidden = true; document.body.style.overflow = ""; if (vid) vid.pause(); }
$("#closeWelcome").addEventListener("click", closeWelcome);
addEventListener("keydown", e => { if (e.key === "Escape" && !welcome.hidden) closeWelcome(); });

/* Step-by-step form on phones (all sections show at once on larger screens) */
const steps = $$(".step", form), backBtn = $("#back"), nextBtn = $("#next"), submitBtn = $("button[type=submit]", form), count = $("#stepCount");
const titles = ["Your details", "Your course", "Payment"];
const phone = matchMedia("(max-width: 700px)");
let cur = 1;
function goStep(n, scroll) {
  cur = Math.min(Math.max(n, 1), steps.length);
  steps.forEach((s, i) => s.classList.toggle("on", i + 1 === cur));
  count.textContent = `Step ${cur} of ${steps.length}: ${titles[cur - 1]}`;
  backBtn.hidden = !phone.matches || cur === 1;
  nextBtn.hidden = !phone.matches || cur === steps.length;
  submitBtn.hidden = phone.matches && cur !== steps.length;
  if (scroll) form.scrollIntoView({ behavior: "smooth", block: "start" });
}
function stepOk(stepEl) {
  let ok = true;
  const checks = { name: v => v.length > 1, email: v => /^\S+@\S+\.\S+$/.test(v), phone: v => v.replace(/\D/g, "").length >= 9 };
  $$("input[type=text],input[type=email],input[type=tel]", stepEl).forEach(f => {
    f.classList.remove("invalid");
    if (checks[f.name] && !checks[f.name](f.value.trim())) { void f.offsetWidth; f.classList.add("invalid"); ok = false; }
  });
  $$(".grp", stepEl).forEach(g => {
    g.classList.remove("invalid");
    if (!get($("input", g).name)) { void g.offsetWidth; g.classList.add("invalid"); ok = false; }
  });
  return ok;
}
nextBtn.addEventListener("click", () => {
  status.className = "status"; status.textContent = "";
  if (stepOk(steps[cur - 1])) { goStep(cur + 1, true); return; }
  status.textContent = "Please complete this step to continue.";
  status.classList.add("err");
  $(".invalid", steps[cur - 1]).scrollIntoView({ behavior: "smooth", block: "center" });
});
backBtn.addEventListener("click", () => { status.textContent = ""; goStep(cur - 1, true); });
form.addEventListener("keydown", e => { // Enter moves to the next step instead of submitting early
  if (e.key === "Enter" && phone.matches && cur < steps.length && e.target.tagName === "INPUT") { e.preventDefault(); nextBtn.click(); }
});
function applyMode() { form.classList.toggle("wiz", phone.matches); goStep(cur); }
phone.addEventListener("change", applyMode);
applyMode();

/* Submit */
form.addEventListener("submit", async e => {
  e.preventDefault();
  status.className = "status";
  let ok = true;

  [["name", v => v.length > 1], ["email", v => /^\S+@\S+\.\S+$/.test(v)], ["phone", v => v.replace(/\D/g, "").length >= 9]].forEach(([n, test]) => {
    const f = form.elements[n];
    f.classList.remove("invalid");
    if (!test(f.value.trim())) { void f.offsetWidth; f.classList.add("invalid"); ok = false; }
  });
  $$(".grp").forEach(g => {
    const name = $("input", g).name;
    g.classList.remove("invalid");
    if (!get(name)) { void g.offsetWidth; g.classList.add("invalid"); ok = false; }
  });
  if (!ok) {
    status.textContent = "Some answers are missing or incorrect. Please check the highlighted fields.";
    status.classList.add("err");
    const bad = $(".invalid");
    if (bad && bad.closest(".step")) goStep(+bad.closest(".step").dataset.step);
    (bad || form).scrollIntoView({ behavior: "smooth", block: "center" });
    return;
  }

  const btn = $("button[type=submit]", form);
  const d = {
    reference: "LDW-" + Math.random().toString(36).slice(2, 7).toUpperCase(),
    name: get("name"), email: get("email"), phone: get("phone"), gender: get("gender"),
    knowledge: get("knowledge"), course: get("course"), session: get("session"),
    paymode: get("paymode"), paymethod: get("paymethod")
  };
  const params = {
    reference: d.reference,
    full_name: d.name,
    email: d.email,
    phone: d.phone,
    gender: d.gender,
    german_level: d.knowledge,
    course: d.course,
    session: d.session,
    payment_mode: d.paymode,
    payment_method: d.paymethod,
    submitted_at: new Date().toLocaleString("en-GB", { dateStyle: "full", timeStyle: "short", timeZone: "Africa/Kigali" })
  };
  params.message = [
    "New registration " + d.reference, "",
    "Full name: " + d.name, "Email: " + d.email, "Phone: " + d.phone, "Gender: " + d.gender, "",
    "Knowledge of German: " + d.knowledge, "Registering for: " + d.course, "Time session: " + d.session, "",
    "Payment mode: " + d.paymode, "Payment via: " + d.paymethod, "",
    "Received: " + params.submitted_at
  ].join("\n");

  btn.disabled = true; btn.textContent = "Registering...";

  try {
    if (!form.elements.website.value) { // hidden spam trap: bots fill it, people do not
      if (EMAILJS.publicKey && EMAILJS.serviceId && EMAILJS.templateId) {
        await sendEmailJS(EMAILJS.templateId, params);
        if (EMAILJS.confirmTemplateId) sendEmailJS(EMAILJS.confirmTemplateId, params).catch(() => {});
      } else {
        window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(params.message)}`, "_blank");
      }
    }
    $("#doneName").textContent = d.name.split(" ")[0];
    $("#ref").textContent = d.reference;
    form.reset(); refresh(); setDim(false); goStep(1);
    btn.disabled = false; btn.textContent = "Register";
    openWelcome();
  } catch {
    btn.disabled = false; btn.textContent = "Register";
    status.textContent = "Registration could not be sent. Please try again, or call or WhatsApp us on +250 781 425 954.";
    status.classList.add("err");
  }
});
