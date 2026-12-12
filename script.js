gsap.registerPlugin(ScrollTrigger);

/* ---------- Smooth scroll (Lenis) synced with GSAP ---------- */
const lenis = new Lenis({ lerp: 0.08 });
lenis.on('scroll', ScrollTrigger.update);
gsap.ticker.add(t => lenis.raf(t * 1000));
gsap.ticker.lagSmoothing(0);
document.querySelectorAll('a[href^="#"]').forEach(a =>
  a.addEventListener('click', e => {
    const id = a.getAttribute('href');
    if (id.length > 1) { e.preventDefault(); lenis.scrollTo(id); }
  })
);

/* ---------- Split headings into words ---------- */
function splitWords(el) {
  const out = [];
  el.childNodes.forEach(n => {
    if (n.nodeType === 3) {
      n.textContent.split(/(\s+)/).forEach(w => {
        if (!w.trim()) return out.push(document.createTextNode(w));
        const s = document.createElement('span');
        s.className = 'w'; s.innerHTML = '<span>' + w + '</span>'; out.push(s);
      });
    } else {
      const s = document.createElement('span'), i = document.createElement('span');
      s.className = 'w'; i.appendChild(n.cloneNode(true)); s.appendChild(i); out.push(s);
    }
  });
  el.innerHTML = '';
  out.forEach(o => el.appendChild(o));
}
document.querySelectorAll('.head h2,.bridal h2,.book h2').forEach(splitWords);

/* ---------- Cinematic intro ---------- */
gsap.set('.card', { opacity: 0 });
window.addEventListener('load', () => {
  const tl = gsap.timeline();
  const petals = gsap.utils.toArray('.hv-bloom path');
  gsap.set(petals, { svgOrigin: '0 0' });
  tl.to('#loader', { yPercent: -100, duration: 1, ease: 'power4.inOut', delay: 0.6 })
    .to('.bars i', { height: 0, duration: 1.8, ease: 'power3.inOut' }, '-=0.4')
    // camera push-in: the whole scene settles as the letterbox opens
    .from('.hero-bg', { scale: 1.22, duration: 3.2, ease: 'power3.out' }, '-=1.6')
    .from('.hb-rays', { opacity: 0, duration: 2.6, ease: 'power2.out' }, '<')
    .from('.hero h1 .line > span', { yPercent: 110, rotate: 3, filter: 'blur(14px)', clearProps: 'filter', duration: 1.4, stagger: 0.15, ease: 'power4.out' }, '-=2.6')
    .from('.hero .reveal', { y: 30, opacity: 0, duration: 0.9, stagger: 0.12, ease: 'power3.out' }, '-=1.1')
    // glass arch rises, the logo lotus blooms behind it, cards drift in
    .from('.hv-arch', { y: 90, opacity: 0, scale: 0.92, duration: 1.7, ease: 'power4.out' }, '-=2.1')
    .fromTo(petals, { rotation: 0, scale: 0.3 }, { rotation: (i, el) => +el.dataset.r, scale: 1, duration: 2.4, stagger: 0.07, ease: 'power3.out' }, '<0.1')
    .from('.hv-chip', { y: 36, opacity: 0, scale: 0.9, duration: 1, stagger: 0.14, ease: 'power3.out' }, '-=1.2')
    .from('.hv-badge', { scale: 0.4, rotation: -120, opacity: 0, duration: 1.4, ease: 'back.out(1.4)' }, '<0.2')
    .from('.hud i, .hero-meta', { opacity: 0, duration: 1.2, stagger: 0.08 }, '-=1.2')
    .from('.nav', { y: -60, opacity: 0, duration: 0.8 }, '-=2.4');
});

/* ---------- Navigation: island, scroll ring, gliding lens, mega panel, mobile menu ---------- */
(() => {
  const nav = document.getElementById('nav'), isle = document.getElementById('isle');
  const links = document.getElementById('navLinks'), lens = document.getElementById('navLens');
  const services = document.getElementById('navServices'), ring = document.getElementById('navRing');
  const burger = document.getElementById('navBurger'), menu = document.getElementById('navMenu');
  const anchors = [...links.querySelectorAll('a')];
  const sections = anchors.map(a => document.querySelector(a.getAttribute('href')));
  const darkAreas = [...document.querySelectorAll('.hero,.marquee,.experience,.book-box,.sf')];
  let active = null, hovered = null, closeTimer, openedAt = 0;

  // the lens sits under the hovered link, otherwise under the section being read
  function placeLens() {
    const target = hovered || active;
    anchors.forEach(a => a.classList.toggle('hot', a === target));
    if (!target) { lens.style.opacity = 0; return; }
    const wasHidden = lens.style.opacity !== '1';
    if (wasHidden) lens.style.transition = 'opacity .25s';
    lens.style.width = target.offsetWidth + 'px';
    lens.style.transform = 'translateX(' + target.offsetLeft + 'px)';
    lens.style.opacity = 1;
    if (wasHidden) { void lens.offsetWidth; lens.style.transition = ''; }
  }

  function setPanel(on) {
    clearTimeout(closeTimer);
    if (on) openedAt = scrollY;
    nav.classList.toggle('open', on);
    services.setAttribute('aria-expanded', on);
  }
  const reset = () => { setPanel(false); hovered = null; placeLens(); };

  function onScroll() {
    const y = scrollY, max = document.documentElement.scrollHeight - innerHeight;
    nav.classList.toggle('scrolled', y > 60);
    ring.style.strokeDashoffset = 100 - (max > 0 ? Math.min(1, y / max) * 100 : 0);
    // glass turns dark when a dark section is passing underneath
    nav.classList.toggle('on-dark', darkAreas.some(el => {
      const r = el.getBoundingClientRect();
      return r.top <= 45 && r.bottom >= 45;
    }));
    let now = null;
    sections.forEach((s, i) => { if (s.getBoundingClientRect().top <= innerHeight * 0.45) now = anchors[i]; });
    if (now !== active) { active = now; placeLens(); }
    if (nav.classList.contains('open') && Math.abs(y - openedAt) > 60) reset();
  }
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', () => { onScroll(); placeLens(); });
  addEventListener('load', onScroll);
  document.fonts.ready.then(placeLens);
  onScroll();

  anchors.forEach(a => {
    const enter = () => { hovered = a; placeLens(); setPanel(a === services); };
    a.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') enter(); });
    a.addEventListener('focus', () => { if (a.matches(':focus-visible')) enter(); });
  });
  links.addEventListener('pointerleave', () => {
    hovered = nav.classList.contains('open') ? services : null; placeLens();
  });
  isle.addEventListener('pointerenter', () => clearTimeout(closeTimer));
  isle.addEventListener('pointerleave', () => { closeTimer = setTimeout(reset, 220); });
  isle.addEventListener('focusout', e => { if (!isle.contains(e.relatedTarget)) reset(); });
  isle.addEventListener('click', e => { if (e.target.closest('a')) reset(); });
  isle.addEventListener('pointermove', e => {
    const r = isle.getBoundingClientRect();
    isle.style.setProperty('--lx', (e.clientX - r.left) + 'px');
    isle.style.setProperty('--ly', (e.clientY - r.top) + 'px');
  });

  function setMenu(on) {
    menu.classList.toggle('open', on);
    nav.classList.toggle('menu-open', on);
    menu.inert = !on;
    burger.setAttribute('aria-expanded', on);
    burger.setAttribute('aria-label', on ? 'Close menu' : 'Open menu');
    if (on) lenis.stop(); else lenis.start();
  }
  const menuOpen = () => menu.classList.contains('open');
  burger.addEventListener('click', () => setMenu(!menuOpen()));
  // capture phase: smooth scroll must be running again before the link handler scrolls
  [menu, nav].forEach(box => box.addEventListener('click', e => {
    if (e.target.closest('a') && menuOpen()) setMenu(false);
  }, true));
  addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    if (menuOpen()) { setMenu(false); burger.focus(); }
    reset();
  });
  matchMedia('(min-width:901px)').addEventListener('change', e => { if (e.matches && menuOpen()) setMenu(false); });
})();

/* ---------- Hero: depth parallax, scroll push, live status ---------- */
(() => {
  const hero = document.querySelector('.hero');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const trig = { trigger: hero, start: 'top top', end: 'bottom top', scrub: true };

  // scrolling: the copy drifts away, the arch rises, the light pushes in
  gsap.to('.hero-inner', { yPercent: 18, opacity: 0.15, ease: 'none', scrollTrigger: trig });
  gsap.to('.hero-visual', { yPercent: -8, ease: 'none', scrollTrigger: trig });
  gsap.to('.hb-mesh', { scale: 1.2, yPercent: 10, ease: 'none', scrollTrigger: trig });

  // pointer: every [data-depth] layer slides by its own amount
  if (!calm && matchMedia('(hover: hover) and (pointer: fine)').matches) {
    const layers = gsap.utils.toArray('[data-depth]', hero).map(el => ({
      d: +el.dataset.depth,
      x: gsap.quickTo(el, 'x', { duration: 1.3, ease: 'power3.out' }),
      y: gsap.quickTo(el, 'y', { duration: 1.3, ease: 'power3.out' })
    }));
    hero.addEventListener('pointermove', e => {
      const r = hero.getBoundingClientRect();
      const nx = (e.clientX - r.left) / r.width - 0.5, ny = (e.clientY - r.top) / r.height - 0.5;
      layers.forEach(l => { l.x(-nx * l.d); l.y(-ny * l.d); });
    });
    hero.addEventListener('pointerleave', () => layers.forEach(l => { l.x(0); l.y(0); }));
  }

  // live opening status on the glass card
  const dot = document.getElementById('hvDot'), txt = document.getElementById('hvOpen');
  function status() {
    const now = new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }));
    const h = now.getHours() + now.getMinutes() / 60, open = h >= 10 && h < 20;
    dot.classList.toggle('open', open);
    txt.textContent = open ? 'Open now · closes 8 PM' : 'Closed · opens 10 AM';
  }
  status(); setInterval(status, 60000);
})();

/* ---------- Floating dust (reacts to scroll speed) ---------- */
const cv = document.getElementById('dust'), cx = cv.getContext('2d');
let W, H, vel = 0; const P = [];
const size = () => { W = cv.width = innerWidth; H = cv.height = innerHeight; };
size(); addEventListener('resize', size);
for (let i = 0; i < 70; i++) P.push({ x: Math.random() * innerWidth, y: Math.random() * innerHeight,
  r: Math.random() * 1.6 + 0.3, s: Math.random() * 0.4 + 0.1, a: Math.random() * 6.28,
  c: ['#dc2f3c', '#2c3b9c', '#7a2f8f'][i % 3] });
lenis.on('scroll', e => vel = e.velocity);
(function draw() {
  cx.clearRect(0, 0, W, H);
  P.forEach(p => {
    cx.fillStyle = p.c;
    p.y -= p.s + Math.abs(vel) * 0.12; p.x += Math.sin(p.a += 0.01) * 0.3;
    if (p.y < -5) { p.y = H + 5; p.x = Math.random() * W; }
    cx.globalAlpha = 0.3 + 0.3 * Math.sin(p.a * 3);
    cx.beginPath(); cx.arc(p.x, p.y, p.r, 0, 7); cx.fill();
  });
  requestAnimationFrame(draw);
})();

/* ---------- Marquee: speeds up and skews with scroll ---------- */
const mq = gsap.to('.track', { xPercent: -50, ease: 'none', duration: 30, repeat: -1 });
ScrollTrigger.create({
  onUpdate: s => {
    const v = s.getVelocity();
    mq.timeScale(1 + Math.abs(v) / 300);
    gsap.to('.track', { skewX: gsap.utils.clamp(-14, 14, -v / 120), duration: 0.3, overwrite: 'auto' });
  }
});
ScrollTrigger.addEventListener('scrollEnd', () => {
  gsap.to(mq, { timeScale: 1, duration: 1 });
  gsap.to('.track', { skewX: 0, duration: 0.8 });
});

/* ---------- Stats count-up ---------- */
gsap.utils.toArray('.stats b').forEach(b => {
  const o = { v: 0 }, n = +b.dataset.n;
  gsap.to(o, { v: n, duration: 2.2, ease: 'power2.out',
    scrollTrigger: { trigger: b, start: 'top 90%' },
    onUpdate: () => b.textContent = Math.round(o.v).toLocaleString() + b.dataset.s });
});
gsap.from('.stats div', { y: 40, opacity: 0, stagger: 0.12, duration: 1,
  scrollTrigger: { trigger: '.stats', start: 'top 85%' } });

/* ---------- Headings & fades ---------- */
gsap.utils.toArray('.head h2,.bridal h2,.book h2').forEach(h =>
  gsap.from(h.querySelectorAll('.w > span'), { yPercent: 115, rotate: 4, duration: 1.1, stagger: 0.09, ease: 'power4.out',
    scrollTrigger: { trigger: h, start: 'top 88%' } }));
gsap.utils.toArray('.fade').forEach(el =>
  gsap.from(el, { y: 60, opacity: 0, duration: 1, ease: 'power3.out',
    scrollTrigger: { trigger: el, start: 'top 88%' } }));

/* ---------- Service cards: staggered 3D entrance ---------- */
ScrollTrigger.batch('.card', { start: 'top 92%',
  onEnter: b => gsap.fromTo(b, { y: 90, opacity: 0, rotationX: -18, transformPerspective: 900 },
    { y: 0, opacity: 1, rotationX: 0, duration: 1.1, stagger: 0.12, ease: 'power3.out' }) });

document.querySelectorAll('.tilt').forEach(card => {
  card.addEventListener('mousemove', e => {
    const r = card.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
    card.style.setProperty('--mx', (x + 0.5) * 100 + '%');
    card.style.setProperty('--my', (y + 0.5) * 100 + '%');
    gsap.to(card, { rotationY: x * 14, rotationX: -y * 14, transformPerspective: 900, duration: 0.5 });
  });
  card.addEventListener('mouseleave', () =>
    gsap.to(card, { rotationX: 0, rotationY: 0, duration: 0.8, ease: 'elastic.out(1,.6)' }));
});

/* ---------- Pinned story ---------- */
const lines = gsap.utils.toArray('#story span');
const dots = gsap.utils.toArray('.exp-steps i');
const ghost = document.getElementById('ghost');
let cur = -1;
const story = gsap.timeline({
  scrollTrigger: { trigger: '.experience', start: 'top top', end: 'bottom bottom', scrub: 0.6,
    onUpdate: s => {
      const i = Math.min(lines.length - 1, Math.floor(s.progress * lines.length));
      dots.forEach((d, k) => d.classList.toggle('on', k === i));
      if (i !== cur) {
        cur = i; ghost.textContent = String(i + 1).padStart(2, '0');
        gsap.fromTo(ghost, { y: 80, opacity: 0 }, { y: 0, opacity: 1, duration: 0.9, ease: 'power3.out' });
      }
    } }
});
lines.forEach((l, i) => {
  story.to(l, { opacity: 1, y: 0, duration: 1, ease: 'power2.out' });
  if (i < lines.length - 1) story.to(l, { opacity: 0, y: -60, duration: 1, ease: 'power2.in' }, '+=0.6');
});
gsap.to('.exp-bg', { filter: 'hue-rotate(30deg)', scale: 1.25, ease: 'none',
  scrollTrigger: { trigger: '.experience', start: 'top top', end: 'bottom bottom', scrub: true } });

/* ---------- Bridal parallax ---------- */
gsap.to('.arch', { yPercent: -8, ease: 'none',
  scrollTrigger: { trigger: '.bridal', start: 'top bottom', end: 'bottom top', scrub: true } });
gsap.fromTo('.arch-in span', { scale: 0.8 }, { scale: 1.05, ease: 'none',
  scrollTrigger: { trigger: '.bridal', start: 'top bottom', end: 'bottom top', scrub: true } });

/* ---------- Footer: arch reveal, lotus bloom, rotating word, spotlight ---------- */
(() => {
  const sf = document.getElementById('sf');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const petals = gsap.utils.toArray('.sf-bloom path');
  const words = gsap.utils.toArray('.sf-rotor em');
  const spot = document.getElementById('sfSpot'), word = sf.querySelector('.sf-word');
  const angle = (i, el) => +el.dataset.r;

  gsap.set(petals, { svgOrigin: '0 0' });
  gsap.set(words.slice(1), { yPercent: 120, visibility: 'visible' });

  if (calm) {
    gsap.set(petals, { rotation: angle });
  } else {
    // 1. the studio "curtain": an arch (like the bridal arch) that opens to full screen
    gsap.fromTo(sf,
      { clipPath: 'inset(0% 14% 0% 14% round 50vw 50vw 0px 0px)' },
      { clipPath: 'inset(0% 0% 0% 0% round 0vw 0vw 0px 0px)', ease: 'none',
        scrollTrigger: { trigger: sf, start: 'top bottom', end: 'top 20%', scrub: 0.5 } });

    // 2. the logo lotus blooms with scroll
    gsap.fromTo(petals, { rotation: 0, scale: 0.45 }, { rotation: angle, scale: 1, ease: 'none',
      scrollTrigger: { trigger: sf, start: 'top 75%', end: 'bottom bottom', scrub: 1 } });

    // 3. entrances
    gsap.from('.sf-stage > :not(.sf-bloom)', { y: 60, opacity: 0, stagger: 0.12, duration: 1, ease: 'power3.out',
      scrollTrigger: { trigger: sf, start: 'top 55%' } });
    gsap.from('.sf-col', { y: 36, opacity: 0, stagger: 0.1, duration: 0.9, ease: 'power3.out',
      scrollTrigger: { trigger: '.sf-credits', start: 'top 96%' } });
    gsap.fromTo(word, { yPercent: 55, opacity: 0 }, { yPercent: 0, opacity: 1, ease: 'none',
      scrollTrigger: { trigger: sf, start: 'center bottom', end: 'bottom bottom', scrub: 0.5 } });

    // 4. "We customize your ___" (runs only while the footer is on screen)
    let k = 0, timer;
    const next = () => {
      const out = words[k];
      k = (k + 1) % words.length;
      gsap.to(out, { yPercent: -120, duration: 0.8, ease: 'power4.inOut' });
      gsap.fromTo(words[k], { yPercent: 120 }, { yPercent: 0, duration: 0.8, ease: 'power4.inOut' });
    };
    ScrollTrigger.create({ trigger: sf, start: 'top bottom',
      onToggle: s => { clearInterval(timer); if (s.isActive) timer = setInterval(next, 2400); } });

    // 5. spotlight on the wordmark: sweeps by itself, follows the pointer when there is one
    const sweep = gsap.fromTo(spot, { attr: { cx: 80 } }, { attr: { cx: 920 }, duration: 4.5, yoyo: true, repeat: -1, ease: 'sine.inOut' });
    sf.addEventListener('pointermove', e => {
      const w = word.getBoundingClientRect();
      sweep.pause();
      gsap.to(spot, { attr: { cx: (e.clientX - w.left) / w.width * 1000 }, duration: 0.5, overwrite: 'auto' });
    });
    sf.addEventListener('pointerleave', () => sweep.play());
  }

  function status() {
    const now = new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }));
    const h = now.getHours() + now.getMinutes() / 60, open = h >= 10 && h < 20;
    document.getElementById('sfDot').classList.toggle('open', open);
    document.getElementById('sfOpen').textContent = open ? 'Open now · closes 8 PM' : 'Closed · opens 10 AM';
    document.getElementById('sfClock').textContent = now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });
    document.getElementById('sfYear').textContent = now.getFullYear();
  }
  status(); setInterval(status, 30000);

  addEventListener('load', () => ScrollTrigger.refresh());
})();
