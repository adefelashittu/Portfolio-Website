// Static site build: node build.mjs  →  dist/
// No dependencies. Content lives in content/, presentation here and in src/.
import { readFileSync, writeFileSync, mkdirSync, rmSync, cpSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';

const OUT = 'dist';
const site = JSON.parse(readFileSync('content/site.json', 'utf8'));
const work = readdirSync('content/work').filter(f => f.endsWith('.json'))
  .map(f => JSON.parse(readFileSync(join('content/work', f), 'utf8')))
  .sort((a, b) => a.order - b.order);
const products = work.filter(w => w.group === 'product');
const lab = work.filter(w => w.group === 'lab');
const caseUrl = w => `/${w.group === 'product' ? 'work' : 'projects'}/${w.slug}/`;
const year = new Date().getFullYear();

const esc = s => String(s).replace(/(\w)'(\w)/g, '$1’$2').replace(/s' /g, 's’ ').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ext = (href, label, cls = '') => `<a class="${cls}" href="${esc(href)}" rel="noopener noreferrer" target="_blank">${esc(label)}<span class="sr-only"> (opens in a new tab)</span></a>`;
const arrow = '<svg class="arr" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h9M8.5 4.5 12 8l-3.5 3.5"/></svg>';
const pad = n => String(n).padStart(2, '0');

// ---------- components ----------
function diagram(d, { compact = false } = {}) {
  const node = (n, i) => `<li class="dg__node${n.tone ? ' is-' + n.tone : ''}"><span class="dg__i">${pad(i + 1)}</span><span class="dg__label">${esc(n.label)}</span><span class="dg__note">${esc(n.note)}</span></li>`;
  if (d.kind === 'branch') {
    const main = d.nodes.filter(n => n.tone !== 'blocked'), blocked = d.nodes.filter(n => n.tone === 'blocked');
    return `<figure class="dg dg--branch${compact ? ' dg--compact' : ''}"><figcaption class="dg__title">${esc(d.title)}</figcaption><ol class="dg__rail">${main.map(node).join('')}</ol><ul class="dg__blocked">${blocked.map(n => `<li class="dg__node is-blocked"><span class="dg__i" aria-hidden="true">✕</span><span class="dg__label">${esc(n.label)}</span><span class="dg__note">${esc(n.note)}</span></li>`).join('')}</ul></figure>`;
  }
  return `<figure class="dg dg--${d.kind}${compact ? ' dg--compact' : ''}"><figcaption class="dg__title">${esc(d.title)}</figcaption><ol class="dg__rail">${d.nodes.map(node).join('')}</ol></figure>`;
}

function terminal(text, label) {
  return `<figure class="term"><figcaption class="term__bar"><span class="term__dots" aria-hidden="true"><i></i><i></i><i></i></span>${esc(label)}</figcaption><pre tabindex="0"><code>${esc(text)}</code></pre></figure>`;
}

function shot(e) {
  return `<figure class="shot"><img src="${e.src}" width="${e.width}" height="${e.height}" alt="${esc(e.alt)}" loading="lazy" decoding="async"><figcaption>${esc(e.caption)}</figcaption></figure>`;
}

const nav = (active) => `
<a class="skip" href="#main">Skip to content</a>
<header class="nav" data-nav>
  <div class="nav__in">
    <a class="nav__name" href="/">Adefela Shittu</a>
    <nav class="nav__links" aria-label="Main">
      ${[['Work', '/#work'], ['Experience', '/#experience'], ['About', '/#about'], ['Contact', '/#contact']].map(([l, h]) => `<a href="${h}" data-section="${h.slice(2)}"${active === h.slice(2) ? ' aria-current="true"' : ''}>${l}</a>`).join('')}
    </nav>
    <a class="btn btn--small nav__cv" href="${site.cv}" download>Download CV</a>
    <button class="nav__toggle" type="button" aria-expanded="false" aria-controls="menu"><span class="sr-only">Menu</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h16M4 16h16"/></svg></button>
  </div>
  <div class="menu" id="menu" hidden>
    <nav aria-label="Mobile">
      ${[['Work', '/#work'], ['Experience', '/#experience'], ['About', '/#about'], ['Contact', '/#contact']].map(([l, h]) => `<a href="${h}">${l}</a>`).join('')}
      <a class="btn" href="${site.cv}" download>Download CV</a>
    </nav>
  </div>
</header>`;

const footer = () => `
<footer class="foot">
  <div class="wrap foot__in">
    <p>© ${year} Adefela Shittu · Lagos, Nigeria</p>
    <p class="foot__links"><a href="mailto:${site.email}">Email</a>${ext(site.linkedin, 'LinkedIn')}${ext(site.github, 'GitHub')}<a href="${site.cv}" download>CV</a></p>
  </div>
</footer>`;

function page({ path, title, description, body, active = '', jsonld = [], noindex = false }) {
  const url = site.url + path;
  return `<!doctype html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
${noindex ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${url}">`}
<meta property="og:type" content="website">
<meta property="og:site_name" content="Adefela Shittu">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${site.url}/og.png">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Adefela Shittu, Lagos, Nigeria. Building, exploring and engineering technology.">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#f3eee5">
<link rel="icon" href="/favicon.ico" sizes="32x32">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;500&display=swap">
<link rel="stylesheet" href="/styles.css">
<script src="/main.js" defer></script>
${jsonld.map(j => `<script type="application/ld+json">${JSON.stringify(j).replace(/</g, '\\u003c')}</script>`).join('\n')}
</head>
<body>
${nav(active)}
<main id="main">
${body}
</main>
${footer()}
</body>
</html>
`;
}

// ---------- home ----------
const person = {
  '@type': 'Person', '@id': site.url + '/#person', name: site.name, url: site.url + '/', description: site.description,
  jobTitle: 'Co-founder & Chief Technology Officer', worksFor: { '@type': 'Organization', name: 'Yarnin (GuthPoint Canada Inc.)', url: 'https://yarnin.ca' },
  alumniOf: { '@type': 'CollegeOrUniversity', name: 'APG Shimla University' },
  address: { '@type': 'PostalAddress', addressLocality: 'Lagos', addressCountry: 'NG' },
  email: 'mailto:' + site.email, sameAs: [site.linkedin, site.github],
  knowsAbout: ['Cybersecurity', 'Threat detection', 'Phishing analysis', 'Software development', 'Web development', 'IT infrastructure'],
};

const productRow = (w, i) => `
<article class="feat feat--${i % 2 ? 'flip' : 'std'} feat--${w.slug} reveal">
  <div class="feat__text">
    <p class="mono feat__meta"><span>${pad(i + 1)}</span>${esc(w.role)} · ${esc(w.period)}</p>
    <h3 class="feat__title"><a href="${caseUrl(w)}">${esc(w.title)}</a></h3>
    <p class="feat__tag">${esc(w.tagline)}</p>
    <p>${esc(w.summary)}</p>
    <a class="link" href="${caseUrl(w)}">Read the case study${arrow}</a>
  </div>
  <div class="feat__plate">${diagram(w.diagram, { compact: true })}</div>
</article>`;

const labMini = w => {
  if (w.slug === 'recon-scan') return `<pre class="mini mini--term" aria-hidden="true">$ python3 main.py 127.0.0.1 \\\n    -p 1-10000\n[+] 2121  open  FTP\n[+] 2222  open  SSH</pre>`;
  if (w.slug === 'soc-detection-lab') return `<pre class="mini mini--term" aria-hidden="true">[CRITICAL] WIN-306\n  UAC bypass key planted\n[CRITICAL] WIN-108\n  fodhelper started a program</pre>`;
  if (w.slug === 'phishing-email-analyser') return `<pre class="mini mini--term" aria-hidden="true">LIKELY PHISHING (100/100)\n+40  DMARC failed\n+40  Link shows another site\n+35  Look-alike link</pre>`;
  if (w.slug === 'tic-tac-toe') return `<ul class="mini mini--ttt" aria-hidden="true">${['X','O','','O','X','','','','X'].map((c, i) => `<li${[0, 4, 8].includes(i) ? ' class="is-win"' : ''}>${c}</li>`).join('')}</ul>`;
  if (w.slug === 'malware-simulation') return `<ul class="mini mini--grid" aria-hidden="true">${w.diagram.nodes.map(n => `<li>${esc(n.label)}</li>`).join('')}</ul>`;
  return `<ul class="mini mini--net" aria-hidden="true">${w.diagram.nodes.map(n => `<li>${esc(n.label)}</li>`).join('')}</ul>`;
};

const labItem = (w, i) => `
<article class="lab__item reveal">
  ${labMini(w)}
  <p class="mono lab__n">${pad(i + 4)}</p>
  <h4 class="lab__title"><a href="${caseUrl(w)}">${esc(w.title)}</a></h4>
  <p>${esc(w.tagline)}.</p>
  <p class="mono lab__stack">${w.stack.slice(0, 3).map(esc).join(' · ')}</p>
  <a class="link" href="${caseUrl(w)}">Read the case study${arrow}</a>
</article>`;

const sectionHead = (n, label, title, lead = '') => `
<div class="shead reveal">
  <p class="mono shead__label"><span>${n}</span>${esc(label)}</p>
  <div><h2>${esc(title)}</h2>${lead ? `<p class="lead">${esc(lead)}</p>` : ''}</div>
</div>`;

const X = site.experience;
const home = page({
  path: '/',
  title: 'Adefela Shittu | Cybersecurity graduate and CTO of Yarnin, Lagos',
  description: site.description,
  jsonld: [{ '@context': 'https://schema.org', '@type': 'ProfilePage', url: site.url + '/', mainEntity: person }],
  body: `
<section class="hero" id="top" aria-labelledby="hero-h">
  <div class="wrap hero__grid">
    <p class="mono hero__pos">${esc(site.name)} · ${esc(site.positioning)}</p>
    <h1 id="hero-h" class="hero__h">${esc(site.hero.headline).replace('engineering', '<em>engineering</em>')}</h1>
    <div class="hero__side">
      <p class="hero__statement">${esc(site.hero.statement)}</p>
      <div class="hero__actions">
        <a class="btn" href="#work">See selected work${arrow}</a>
        <a class="btn btn--ghost" href="${site.cv}" download>Download CV <span class="mono btn__note">PDF</span></a>
      </div>
    </div>
    <dl class="hero__facts">
      <div><dt>Based in</dt><dd>${esc(site.location)}</dd></div>
      <div><dt>Currently</dt><dd>CTO at Yarnin · Project Head, Celebration Society · Head of Design &amp; IT, Ini Oluwa</dd></div>
      <div><dt>Open to</dt><dd>${esc(site.availability)}</dd></div>
    </dl>
  </div>
</section>

<section class="sec" id="work" aria-labelledby="work-h">
  <div class="wrap">
    ${sectionHead('01', 'Selected work', 'Products I build and run', 'Three organisations rely on technology I designed, built or run, from a public record for voice consent to a cooperative’s savings platform.').replace('<h2>', '<h2 id="work-h">')}
    <div class="feats">${products.map(productRow).join('')}</div>
    <div class="lab" id="lab">
      <div class="lab__head reveal">
        <h3>Security and side projects</h3>
        <p>Tools and simulations I built to understand how systems are attacked and defended, plus smaller builds that keep my engineering sharp.</p>
      </div>
      <div class="lab__grid">${lab.map(labItem).join('')}</div>
    </div>
  </div>
</section>

<section class="sec sec--tint" id="experience" aria-labelledby="exp-h">
  <div class="wrap">
    ${sectionHead('02', 'Experience', 'Experience since 2022', 'Three current roles where I’m responsible for the technology, and the client-facing work that came before them.').replace('<h2>', '<h2 id="exp-h">')}
    <ol class="tl">
      ${X.current.map(r => `
      <li class="tl__row reveal">
        <div class="tl__when"><p class="mono">${esc(r.period)}</p><p class="tl__org">${esc(r.org)}</p><p class="tl__entity">${esc(r.entity)}</p></div>
        <div class="tl__what">
          <h3>${esc(r.role)}</h3>
          <p class="tl__plain">${esc(r.plain)}</p>
          <ul>${r.points.map(p => `<li>${esc(p)}</li>`).join('')}</ul>
          <a class="link" href="${caseUrl(work.find(w => w.slug === r.case))}">Read the case study${arrow}</a>
        </div>
      </li>`).join('')}
    </ol>
    <div class="earlier reveal">
      <h3 class="mono earlier__h">Earlier</h3>
      <ul class="earlier__list">
        <li class="earlier__sim"><p class="mono">${esc(X.simulation.period)}</p><div><h4>${esc(X.simulation.role)} <span class="tag">Virtual job simulation</span></h4><p class="earlier__org">${esc(X.simulation.org)}</p><p>${esc(X.simulation.note)}</p></div></li>
        ${X.earlier.map(r => `<li><p class="mono">${esc(r.period)}</p><div><h4>${esc(r.role)}</h4><p class="earlier__org">${esc(r.org)}</p><p>${esc(r.note)}</p></div></li>`).join('')}
      </ul>
    </div>
  </div>
</section>

<section class="sec" id="about" aria-labelledby="about-h">
  <div class="wrap about">
    <p class="mono shead__label reveal"><span>03</span>About</p>
    <h2 id="about-h" class="about__h reveal">${esc(site.about.title)}</h2>
    <div class="about__body reveal">${site.about.paragraphs.map(p => `<p>${esc(p)}</p>`).join('')}</div>
  </div>
</section>

<section class="sec sec--line" id="interests" aria-labelledby="int-h">
  <div class="wrap">
    ${sectionHead('04', 'Areas of interest', 'Where I’m exploring and growing', 'Fields I work in or want to go deeper into.').replace('<h2>', '<h2 id="int-h">')}
    <ul class="interests reveal">${site.interests.map((x, i) => `<li><span class="mono">${pad(i + 1)}</span><h3>${esc(x.name)}</h3><p>${esc(x.note)}</p></li>`).join('')}</ul>
  </div>
</section>

<section class="sec sec--tint" id="skills" aria-labelledby="skills-h">
  <div class="wrap">
    ${sectionHead('05', 'Technical expertise', 'Tools and skills I use', 'The projects above show how I use them.').replace('<h2>', '<h2 id="skills-h">')}
    <div class="skills reveal">${site.skills.map(g => `<div class="skills__group"><h3>${esc(g.group)}</h3><ul>${g.items.map(i => `<li>${esc(i)}</li>`).join('')}</ul></div>`).join('')}</div>
  </div>
</section>

<section class="sec" id="education" aria-labelledby="edu-h">
  <div class="wrap edu">
    ${sectionHead('06', 'Education and certifications', 'A cybersecurity degree, and the courses since', '').replace('<h2>', '<h2 id="edu-h">')}
    <div class="edu__degree reveal">
      <p class="mono">${esc(site.education.period)}</p>
      <h3>${esc(site.education.degree)}</h3>
      <p>${esc(site.education.school)}</p>
    </div>
    <div class="edu__certs reveal">
      <h3 class="mono earlier__h">Certifications and training</h3>
      <table class="certs">
        <caption class="sr-only">Certifications and courses completed</caption>
        <thead><tr><th scope="col">Course</th><th scope="col">Issuer</th><th scope="col">Year</th></tr></thead>
        <tbody>${site.certifications.map(c => `<tr><td>${esc(c.name)}</td><td>${esc(c.issuer)}</td><td class="mono">${esc(c.year)}</td></tr>`).join('')}</tbody>
      </table>
    </div>
  </div>
</section>

${contactBlock()}
`,
});

function contactBlock() {
  return `
<section class="contact" id="contact" aria-labelledby="contact-h">
  <div class="wrap">
    <p class="mono shead__label"><span>07</span>Contact</p>
    <h2 id="contact-h" class="contact__h">Have a role or a project in mind? <em>Let’s talk.</em></h2>
    <div class="contact__grid">
      <a class="contact__email" href="mailto:${site.email}">${esc(site.email)}${arrow}</a>
      <dl class="contact__list">
        <div><dt>LinkedIn</dt><dd>${ext(site.linkedin, 'linkedin.com/in/adefela-shittu')}</dd></div>
        <div><dt>GitHub</dt><dd>${ext(site.github, 'github.com/adefelashittu')}</dd></div>
        <div><dt>Location</dt><dd>${esc(site.location)}</dd></div>
        <div><dt>CV</dt><dd><a href="${site.cv}" download>Download the PDF</a></dd></div>
      </dl>
    </div>
  </div>
</section>`;
}

// ---------- case studies ----------
function casePage(w) {
  const idx = work.indexOf(w), next = work[(idx + 1) % work.length];
  const evidence = w.evidence.filter(e => e.type !== 'placeholder'); // a to-do note, not page content
  const crumbs = [['Home', '/'], [w.group === 'product' ? 'Selected work' : (w.slug === 'tic-tac-toe' ? 'Side projects' : 'Security projects'), w.group === 'product' ? '/#work' : '/#lab'], [w.title, caseUrl(w)]];
  return page({
    path: caseUrl(w),
    title: `${w.title}: ${w.tagline} · Adefela Shittu`,
    description: w.summary,
    active: 'work',
    jsonld: [{ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: crumbs.map(([n, u], i) => ({ '@type': 'ListItem', position: i + 1, name: n, item: site.url + u.replace('/#work', '/').replace('/#lab', '/') })) }],
    body: `
<article class="case case--${w.slug}">
  <header class="case__hero">
    <div class="wrap">
      <nav class="crumbs mono" aria-label="Breadcrumb"><ol>${crumbs.map(([n, u], i) => `<li>${i === crumbs.length - 1 ? `<span aria-current="page">${esc(n)}</span>` : `<a href="${u}">${esc(n)}</a>`}</li>`).join('')}</ol></nav>
      <h1 class="case__h">${esc(w.title)}</h1>
      <p class="case__tag">${esc(w.tagline)}</p>
      <dl class="case__facts">
        <div><dt>Role</dt><dd>${esc(w.role)}</dd></div>
        <div><dt>${w.group === 'product' ? 'Organisation' : 'Built with'}</dt><dd>${esc(w.org)}</dd></div>
        <div><dt>${w.group === 'product' ? 'Period' : 'Status'}</dt><dd>${esc(w.period)}</dd></div>
        ${w.links.length ? `<div><dt>Links</dt><dd>${w.links.map(l => ext(l.href, l.label)).join('<br>')}</dd></div>` : ''}
      </dl>
    </div>
  </header>
  <div class="wrap case__intro">
    <p class="case__summary">${esc(w.summary)}</p>
    <ul class="chips" aria-label="Technologies and techniques">${w.stack.map(s => `<li>${esc(s)}</li>`).join('')}</ul>
  </div>
  <div class="case__plate"><div class="wrap">${diagram(w.diagram)}</div></div>
  <div class="wrap case__body">
    ${w.sections.map(s => `
    <section class="case__sec reveal">
      <h2>${esc(s.h)}</h2>
      <div>${(s.p || []).map(p => `<p>${esc(p)}</p>`).join('')}${s.list ? `<ul>${s.list.map(i => `<li>${esc(i)}</li>`).join('')}</ul>` : ''}</div>
    </section>`).join('')}
    ${evidence.length ? `<section class="case__sec reveal">
      <h2>${evidence.some(e => e.type === 'terminal') ? 'In action' : 'Screens'}</h2>
      <div class="case__evidence">${evidence.map(e => e.type === 'terminal' ? terminal(e.text, e.label) : shot(e)).join('')}</div>
    </section>` : ''}
    <section class="case__sec reveal">
      <h2>What I learned</h2>
      <div><ul>${w.lessons.map(l => `<li>${esc(l)}</li>`).join('')}</ul></div>
    </section>
  </div>
  <nav class="next" aria-label="Next case study">
    <div class="wrap"><a href="${caseUrl(next)}"><span class="mono">Next case study</span><span class="next__t">${esc(next.title)}${arrow}</span></a></div>
  </nav>
</article>
${contactBlock()}`,
  });
}

const notFound = page({
  path: '/404.html', title: 'Page not found · Adefela Shittu', description: 'This page does not exist.', noindex: true,
  body: `<section class="hero hero--404"><div class="wrap"><p class="mono hero__pos">404</p><h1 class="hero__h">This page doesn’t exist.</h1><p class="hero__statement">It may have moved when the site was rebuilt.</p><div class="hero__actions"><a class="btn" href="/">Go to the homepage${arrow}</a><a class="btn btn--ghost" href="${site.cv}" download>Download CV</a></div></div></section>`,
});

// ---------- write ----------
rmSync(OUT, { recursive: true, force: true });
const out = (p, s) => { mkdirSync(dirname(join(OUT, p)), { recursive: true }); writeFileSync(join(OUT, p), s); };
cpSync('static', OUT, { recursive: true });
cpSync('src/styles.css', join(OUT, 'styles.css'));
cpSync('src/main.js', join(OUT, 'main.js'));
out('index.html', home);
out('404.html', notFound);
for (const w of work) out(caseUrl(w) + 'index.html', casePage(w));
const urls = ['/', ...work.map(caseUrl)];
out('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `  <url><loc>${site.url}${u}</loc></url>`).join('\n')}\n</urlset>\n`);
out('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${site.url}/sitemap.xml\n`);

// ---------- self-check: every internal link and anchor resolves ----------
const pages = new Map();
const walk = d => readdirSync(d, { withFileTypes: true }).forEach(e => { const p = join(d, e.name); e.isDirectory() ? walk(p) : p.endsWith('.html') && pages.set('/' + p.slice(OUT.length + 1), readFileSync(p, 'utf8')); });
walk(OUT);
const ids = html => new Set([...html.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]));
const broken = [];
for (const [file, html] of pages) {
  for (const [, ref] of html.matchAll(/(?:href|src)="(\/[^"]*|#[^"]*)"/g)) {
    const [path, hash] = ref.split('#');
    const target = path === '' ? file : path.endsWith('/') ? path + 'index.html' : path;
    if (!existsSync(join(OUT, target))) { broken.push(`${file} → ${ref}`); continue; }
    if (hash && pages.has(target) && !ids(pages.get(target)).has(hash)) broken.push(`${file} → ${ref} (no #${hash})`);
  }
}
if (broken.length) { console.error('Broken internal links:\n' + broken.join('\n')); process.exit(1); }
const todo = work.flatMap(w => w.evidence.filter(e => e.type === 'placeholder').map(e => `  ${w.slug}: ${e.needed}`));
if (todo.length) console.log('Screenshots still to add (hidden on the site):\n' + todo.join('\n'));
console.log(`Built ${pages.size} pages, ${urls.length} in the sitemap; all internal links resolve.`);
