// Nav state, mobile menu, section highlighting and quiet reveals.
// Everything works without this file; it only adds polish.
(() => {
  const doc = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const nav = document.querySelector('[data-nav]');
  const toggle = document.querySelector('.nav__toggle');
  const menu = document.getElementById('menu');
  const behind = document.querySelectorAll('main, .foot');

  addEventListener('scroll', () => nav.classList.toggle('is-scrolled', scrollY > 8), { passive: true });

  const setMenu = open => {
    toggle.setAttribute('aria-expanded', String(open));
    menu.hidden = !open;
    behind.forEach(el => { el.inert = open; }); // keep Tab out of the page under the menu
    document.body.style.overflow = open ? 'hidden' : '';
    if (open) menu.querySelector('a').focus();
  };
  toggle.addEventListener('click', () => setMenu(toggle.getAttribute('aria-expanded') !== 'true'));
  menu.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && !menu.hidden) { setMenu(false); toggle.focus(); } });
  matchMedia('(min-width: 861px)').addEventListener('change', e => e.matches && setMenu(false));

  // highlight the section in view (home page only)
  const links = [...document.querySelectorAll('.nav__links a[data-section]')];
  const sections = links.map(a => document.getElementById(a.dataset.section)).filter(Boolean);
  if (document.getElementById('work') && 'IntersectionObserver' in window) {
    const seen = new IntersectionObserver(entries => {
      entries.forEach(en => {
        if (!en.isIntersecting) return;
        links.forEach(a => a.dataset.section === en.target.id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    sections.forEach(s => seen.observe(s));
  }

  // reveals: opt-in only when motion is welcome
  if (reduce || !('IntersectionObserver' in window)) return;
  doc.classList.add('js');
  const io = new IntersectionObserver(entries => {
    entries.forEach(en => { if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); } });
  }, { rootMargin: '0px 0px -8% 0px' });
  document.querySelectorAll('.reveal').forEach(el => {
    if (el.getBoundingClientRect().top < innerHeight) el.classList.add('is-in');
    io.observe(el);
  });
})();
