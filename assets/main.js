// Builds the top bar, sidebar, Topics panel and search from assets/site-data.js.
(function () {
  const S = window.SITE;
  const root = document.documentElement.dataset.root || '';
  const file = location.pathname.split('/').pop() || 'index.html';
  const here = root ? location.pathname.split('/').slice(-2).join('/') : file;
  const $ = (sel, el = document) => el.querySelector(sel);
  const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];
  const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // Same-page links stay as #anchors so they scroll instead of reloading.
  const href = (u) => {
    const [page, hash] = u.split('#');
    return hash && page === here ? '#' + hash : root + u;
  };
  const isHere = (u) => u === here;

  // ---- NEW labels ----
  // In site-data.js, "added" marks a new page or topic and "updated" marks a page with new content inside.
  // In a page, data-added on a question or section marks that part. Labels disappear 2 days after the time given.
  const NEW_FOR = 2 * 24 * 60 * 60 * 1000;
  const fresh = (time) => !!time && Date.now() - Date.parse(time) < NEW_FOR;
  const NEW = ' <span class="new">New</span>';
  const newUrls = [];
  (function walk(o, page) {
    if (!o || typeof o !== 'object') return;
    const u = o.u || o.url || (page && o.id ? page + '#' + o.id : '');
    if (u && fresh(o.added)) newUrls.push(u);
    if (u && fresh(o.updated)) newUrls.push(u + '#');
    Object.values(o).forEach((v) => walk(v, u || page));
  })(S, '');
  // A link is new when its page or topic is new, or when something inside that page is.
  const isNew = (u) => newUrls.some((n) => n === u || n.startsWith(u + '#'));
  const newTag = (u) => (isNew(u) ? NEW : '');

  const articles = S.articles.map((a) => ({ t: a.short, u: a.url }));
  const az = (a, b) => a.t.localeCompare(b.t, 'en', { sensitivity: 'base', numeric: true });
  const short = (g) => g.title.replace(/ (services|architecture)$/, '');
  // Topics: six groups, the areas of each group, and the topics of each area in A to Z order.
  // A menu item with "sub" opens in place and shows the items inside it.
  const areas = S.technologies.map((g) => ({ ...g, sub: [{ t: 'Whole page: ' + g.title, u: g.u, long: g.title }, ...g.topics.map((x) => ({ t: x.t, u: g.u + '#' + x.id })).sort(az)] }));
  const groupNames = [...new Set(areas.map((g) => g.group))];
  const topicGroups = groupNames.map((n) => ({ t: n, items: areas.filter((g) => g.group === n) }));
  const articleTopics = { t: 'Articles by topic', items: S.topics.map((t) => ({ t, u: 'articles.html?topic=' + encodeURIComponent(t) })).sort(az) };
  const technologies = [{ t: 'All topics', u: 'technologies.html' }, ...S.technologies];
  const architectures = [{ t: 'All architectures', u: 'architecture.html' }, ...S.architectures];
  // Cloud menu: one column per cloud, with its services, full designs and topic pages.
  const clouds = [S.cloudHub, ...S.cloud];
  const cloudGroups = S.cloud.map((c, n) => {
    const a = S.architectures[n], name = short(c);
    return { t: name, items: [
      { t: 'All ' + c.title, u: c.u },
      { t: 'Services by category', sub: c.topics.map((x) => ({ t: x.t, u: c.u + '#' + x.id, long: x.t + ', ' + name })) },
      { t: 'Reference architectures', sub: [{ t: 'All ' + short(a) + ' designs', u: a.u }, ...a.topics.map((x) => ({ t: x.t, u: a.u + '#' + x.id, long: x.t + ', ' + short(a) }))] },
      ...S.technologies.filter((g) => g.group === 'Cloud platforms' && g.title.startsWith(name)).map((g) => ({ t: g.title, u: g.u })),
    ] };
  });
  const compareItems = [S.cloudHub, { t: 'Same service on each cloud', u: 'cloud-services.html#compare' }, architectures[0]];
  const flat = (items) => items.flatMap((i) => i.sub || [i]);
  // The Interview menu holds the interview pages, and Career holds the rest.
  const isPrep = (g) => g.t === 'Interview practice';
  const careerGroups = S.career.filter((g) => !isPrep(g));
  const prep = S.career.filter(isPrep).flatMap((g) => g.items);
  // Interview menu: the nine role sections, then the practice pages.
  const roleUrls = S.roles.flatMap((g) => g.items.map((i) => i.u));
  const prepGroups = [...S.roles, { t: 'Practice', items: [{ t: 'All roles', u: 'interview.html' }, ...prep.filter((i) => !roleUrls.includes(i.u))] }];
  const menus = [
    { name: 'Profile', items: [...S.profile, { t: 'Contact', u: 'index.html#contact' }, ...S.expertise], groups: [{ t: 'About', items: [...S.profile, { t: 'Contact', u: 'index.html#contact' }] }, { t: 'Expertise', items: S.expertise }], narrow: true },
    { name: 'Career', items: careerGroups.flatMap((g) => g.items), groups: careerGroups, narrow: true },
    { name: 'Interview', items: prepGroups.flatMap((g) => g.items), groups: prepGroups, on: here.startsWith('interview') },
    { name: 'Cloud', items: [...compareItems, ...cloudGroups.flatMap((g) => flat(g.items))], groups: [{ t: 'Compare', items: compareItems }, ...cloudGroups], clouds: true, on: /^(cloud|architecture)/.test(here) },
    { name: 'Topics', items: [technologies[0], ...areas.flatMap((g) => g.sub)], groups: [{ t: 'Start here', items: [technologies[0]] }, ...topicGroups], areas: true, on: here.startsWith('technologies') },
    { name: 'Articles', items: [{ t: 'All articles', u: 'articles.html' }, ...articles, ...articleTopics.items], groups: [{ t: 'Articles', items: [{ t: 'All articles', u: 'articles.html' }, ...articles] }, articleTopics], narrow: true },
  ];
  // A role can be in two sections, so keep each address once.
  const everything = [...new Map(menus.flatMap((m) => m.items).map((i) => [i.u, i])).values()];

  // ---- Starred items, remembered in this browser ----
  const KEY = 'starred-v2';
  let starred;
  try { starred = JSON.parse(localStorage.getItem(KEY)); } catch (e) { /* storage unavailable */ }
  if (!Array.isArray(starred)) {
    starred = S.starred.slice();
    // Keep anything starred before the career pages were added.
    try { starred = [...new Set([...starred, ...(JSON.parse(localStorage.getItem('starred-v1')) || [])])]; } catch (e) { /* nothing to carry over */ }
  }
  const saveStars = () => { try { localStorage.setItem(KEY, JSON.stringify(starred)); } catch (e) { /* keep for this page only */ } };

  const STAR = '<svg class="star" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l3 6.9 7.5.6-5.7 5 1.7 7.4L12 18l-6.5 3.9 1.7-7.4-5.7-5 7.5-.6z"/></svg>';
  const itemHTML = (i) => '<div class="item"><a href="' + esc(href(i.u)) + '"' + (isHere(i.u) ? ' aria-current="page"' : '') + '>' + esc(i.t) + (i.best ? ' <em title="Best match">Best</em>' : '') + newTag(i.u) +
    '</a><button type="button" data-star="' + esc(i.u) + '" aria-pressed="' + starred.includes(i.u) + '" aria-label="Star ' + esc(i.t) + '">' + STAR + '</button></div>';
  const entryHTML = (i) => (i.sub ? '<details class="more-items"><summary>' + esc(i.t) + (i.sub.some((x) => isNew(x.u)) ? NEW : '') + ' <span>' + (i.topics || i.sub).length + '</span></summary>' + i.sub.map(itemHTML).join('') + '</details>' : itemHTML(i));
  const starRank = (u) => { const n = S.starred.indexOf(u); return n < 0 ? S.starred.length : n; };
  const starLabel = (i) => (i.u === 'technologies.html' ? { t: 'All topics', u: i.u } : i.long ? { t: i.long, u: i.u } : i);
  const starredHTML = () => everything.filter((i) => starred.includes(i.u)).sort((a, b) => starRank(a.u) - starRank(b.u)).map(starLabel).map(itemHTML).join('') ||
    '<p class="none">Nothing starred yet. Use the star next to any menu item.</p>';
  const menuHTML = (m, i) => '<div class="menu' + (m.wide ? ' wide' : '') + (m.clouds ? ' clouds' : '') + (m.areas ? ' areas' : '') + '"><button type="button" class="pill' + (m.on ? ' on' : '') + '" aria-expanded="false" aria-controls="drop' + i + '"><span class="lab">' +
    (m.icon || '') + m.name + '</span><span class="caret" aria-hidden="true">▾</span>' + (m.fresh ? NEW : '') + '</button><div class="drop" id="drop' + i + '">' + m.html + '</div></div>';

  // ---- Top bar ----
  const mac = /Mac|iPhone|iPad/.test(navigator.platform);
  const bar = $('.topbar');
  const li = (cls) => '<a class="pill round outline ' + cls + '" href="' + S.linkedin + '" target="_blank" rel="noopener">LinkedIn <span class="badge" title="Articles published">' + S.articles.length + '</span></a>';
  const contact = (cls) => '<a class="pill ' + cls + '" href="' + href('index.html#contact') + '">Contact</a>';
  // Pages that are a tab of their own, without a menu. On wide screens they get a second row in the bar.
  const tools = '<div class="tabs">' + S.tools.map((i) => '<a class="pill tab' + (isHere(i.u) ? ' on" aria-current="page' : '') + '" href="' + esc(href(i.u)) + '">' + esc(i.t) + newTag(i.u) + '</a>').join('') + '</div>';
  bar.innerHTML = '<a class="brand" href="' + root + 'index.html">Vishwajeet Singh</a><nav class="menus" id="menus" aria-label="Main">' +
    [{ name: 'Starred', icon: STAR, on: true, html: starredHTML() }, ...menus.map((m) => ({
      name: m.name, on: m.on || m.items.some((i) => isHere(i.u)), wide: !!m.groups && !m.narrow, clouds: m.clouds, areas: m.areas, fresh: m.items.some((i) => isNew(i.u)),
      html: m.groups ? '<div class="cols">' + m.groups.map((g) => '<section><h3>' + esc(g.t) + '</h3>' + g.items.map(entryHTML).join('') + '</section>').join('') + '</div>' : m.items.map(itemHTML).join(''),
    }))].map(menuHTML).join('') + tools + contact('only-small') + li('only-small') + '</nav>' +
    '<button type="button" class="pill round" id="open-search">Search <span class="kbd">' + (mac ? '⌘K' : 'Ctrl K') + '</span></button>' +
    contact('ext') + li('ext') +
    '<button type="button" class="pill burger" aria-expanded="false" aria-controls="menus">Menu</button>';

  const closeMenus = (except) => $$('.menu.open').forEach((m) => {
    if (m !== except) { m.classList.remove('open'); $('.pill', m).setAttribute('aria-expanded', 'false'); }
  });
  const burger = $('.burger');
  const setNav = (open) => {
    document.documentElement.classList.toggle('nav-open', open);
    burger.setAttribute('aria-expanded', String(open));
    burger.textContent = open ? 'Close' : 'Menu';
    if (!open) closeMenus();
  };
  burger.addEventListener('click', () => setNav(!document.documentElement.classList.contains('nav-open')));
  matchMedia('(min-width:1263px)').addEventListener('change', (e) => { if (e.matches) setNav(false); });

  bar.addEventListener('click', (e) => {
    const star = e.target.closest('[data-star]');
    if (star) {
      const u = star.dataset.star;
      starred = starred.includes(u) ? starred.filter((s) => s !== u) : [...starred, u];
      saveStars();
      $$('[data-star]', bar).forEach((b) => b.setAttribute('aria-pressed', String(starred.includes(b.dataset.star))));
      const list = $('#drop0');
      if (!list.contains(star)) list.innerHTML = starredHTML();
      return;
    }
    const pill = e.target.closest('.menu>.pill');
    if (pill) {
      const m = pill.parentElement, open = !m.classList.contains('open');
      closeMenus(m);
      if (open && $('#drop0', m)) $('#drop0').innerHTML = starredHTML();
      m.classList.toggle('open', open);
      pill.setAttribute('aria-expanded', String(open));
      return;
    }
    if (e.target.closest('a')) setNav(false);
  });
  document.addEventListener('click', (e) => { if (!e.target.closest('.menu')) closeMenus(); });

  // ---- Left sidebar ----
  const side = $('#side');
  const sideLink = (i) => '<a href="' + esc(href(i.u)) + '"' + (isHere(i.u) ? ' aria-current="page"' : '') + '>' + esc(i.t) + newTag(i.u) + '</a>';
  const techSide = '<h2>Topics</h2>' + sideLink(technologies[0]) + topicGroups.map((g) => '<h2>' + esc(g.t) + '</h2>' + g.items.map(sideLink).join('')).join('');
  const cloudSide = '<h2>Cloud services</h2>' + clouds.map(sideLink).join('');
  const archSide = '<h2>Architecture</h2>' + architectures.map(sideLink).join('');
  const careerSide = S.career.map((g) => '<h2>' + esc(g.t) + '</h2>' + g.items.map(sideLink).join('')).join('');
  // Role pages: the roles of the same section, then the nine sections.
  const roleGroup = S.roles.find((g) => g.items.some((i) => isHere(i.u))) || null;
  const roleSide = (roleGroup ? '<h2>' + esc(roleGroup.t) + '</h2>' + roleGroup.items.map(sideLink).join('') : '') + '<h2>Interview roles</h2>' + [{ t: 'All roles', u: 'interview.html' }, ...S.roles.map((g) => ({ t: g.t, u: 'interview.html#' + g.id }))].map(sideLink).join('') + '<h2>Practice</h2>' + prepGroups[prepGroups.length - 1].items.slice(1).map(sideLink).join('');
  side.innerHTML = here.startsWith('interview') ? roleSide : /^(cloud|architecture)/.test(here) ? cloudSide + archSide + techSide : here.startsWith('technologies') ? techSide + cloudSide + archSide : here.startsWith('career/') ? careerSide : '<h2>Profile</h2>' + [{ t: 'Home', u: 'index.html' }, ...S.profile, { t: 'Contact', u: 'index.html#contact' }].map(sideLink).join('') +
    '<h2>Articles</h2>' + [{ t: 'All articles', u: 'articles.html' }, ...articles].map(sideLink).join('') + cloudSide + archSide + techSide;

  // ---- NEW labels inside the page ----
  const main = $('main');
  const siteRoot = new URL(root || '.', location.href).href;
  const addTag = (el) => { if (el && !$('.new', el)) el.insertAdjacentHTML('beforeend', NEW); };
  const partIsNew = (el) => fresh(el.dataset.added) || (!!el.id && newUrls.includes(here + '#' + el.id));
  if (newUrls.includes(here)) addTag($('h1', main));
  $$('[data-added], section[id]', main).filter(partIsNew).forEach((el) => addTag($('summary, h2, h3, b', el) || el));
  $$('a[href]', main).filter((a) => !a.closest('p, .btn, .meta') && a.href.startsWith(siteRoot) && isNew(a.href.slice(siteRoot.length))).forEach((a) => addTag($('b', a) || a));

  // ---- Right Topics panel ----
  const rail = $('#rail');
  const posts = $$('.post');
  const hub = posts.length > 0;
  rail.innerHTML = '<h2>Topics</h2><button type="button" class="rail-toggle" aria-expanded="false" aria-controls="rail-body">' + (hub ? 'Filter by topic' : 'Topics on this page') +
    '<span aria-hidden="true">▾</span></button><div class="rail-body" id="rail-body"><label class="sr" for="q">Search ' + (hub ? 'articles' : 'topics') +
    '</label><input id="q" type="search" placeholder="Search ' + (hub ? 'articles' : 'topics') + '…"><div class="rail-btns">' +
    (hub ? '' : '<a class="small" href="#top">Overview</a>') + '<button type="button" class="small" id="showall">Show all</button></div><div class="rail-list"></div></div>';
  const q = $('#q'), list = $('.rail-list'), toggle = $('.rail-toggle');
  const setRail = (open) => { rail.classList.toggle('open', open); toggle.setAttribute('aria-expanded', String(open)); };
  toggle.addEventListener('click', () => setRail(!rail.classList.contains('open')));

  if (hub) {
    const count = $('#count'), empty = $('#empty');
    let topic = new URLSearchParams(location.search).get('topic');
    if (!S.topics.includes(topic)) topic = null;
    list.innerHTML = S.topics.map((t) => '<button type="button" class="topic" aria-pressed="false" data-topic="' + esc(t) + '">' + esc(t) + ' <span>' +
      posts.filter((p) => p.dataset.tag === t).length + '</span></button>').join('');
    const apply = () => {
      const term = q.value.trim().toLowerCase();
      let shown = 0;
      posts.forEach((p) => {
        const ok = (!topic || p.dataset.tag === topic) && (!term || p.textContent.toLowerCase().includes(term));
        p.hidden = !ok;
        if (ok) shown++;
      });
      $$('.topic', list).forEach((b) => { const on = b.dataset.topic === topic; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
      count.textContent = shown + ' of ' + posts.length + ' articles' + (topic ? ' · ' + topic : '');
      empty.hidden = shown !== 0;
    };
    q.addEventListener('input', apply);
    list.addEventListener('click', (e) => {
      const b = e.target.closest('.topic');
      if (b) { topic = topic === b.dataset.topic ? null : b.dataset.topic; apply(); }
    });
    $('#showall').addEventListener('click', () => { topic = null; q.value = ''; apply(); });
    apply();
  } else {
    // Every element with data-topic on the page becomes an entry.
    // The All technologies page lists every topic from every area instead.
    const all = here === 'technologies.html';
    const marks = all ? [] : $$('[data-topic]', $('main'));
    const entries = all ? areas.flatMap((g) => g.sub.slice(1)).map((i) => ({ t: i.t, h: href(i.u), n: isNew(i.u) })) : marks.map((m) => ({ t: m.dataset.topic, h: '#' + m.id, n: partIsNew(m) || $$('[data-added]', m).some(partIsNew) }));
    if (all) toggle.firstChild.textContent = 'All topics';
    list.innerHTML = entries.map((e) => '<a class="topic" href="' + esc(e.h) + '">' + esc(e.t) + (e.n ? NEW : '') + '</a>').join('') + '<p class="count" hidden>No topics match.</p>';
    const links = $$('.topic', list);
    const apply = () => {
      const term = q.value.trim().toLowerCase();
      links.forEach((l) => { l.hidden = !l.textContent.toLowerCase().includes(term); });
      $('.count', list).hidden = links.some((l) => !l.hidden);
    };
    q.addEventListener('input', apply);
    $('#showall').addEventListener('click', () => { q.value = ''; apply(); });
    list.addEventListener('click', (e) => { if (e.target.closest('a')) setRail(false); });
    let queued = false;
    const spy = () => {
      queued = false;
      let cur = -1;
      marks.forEach((m, i) => { if (m.getBoundingClientRect().top < 130) cur = i; });
      if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4 && scrollY > 0) cur = marks.length - 1;
      links.forEach((l, i) => {
        const on = i === cur;
        if (on && !l.classList.contains('on') && rail.scrollHeight > rail.clientHeight) rail.scrollTop = l.offsetTop - rail.clientHeight / 2;
        l.classList.toggle('on', on);
      });
    };
    addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(spy); } }, { passive: true });
    spy();
  }

  // ---- Search (⌘K / Ctrl K) ----
  // The same rule as slug() in scripts/cloud.py.
  const slug = (n) => n.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const index = [
    ...[...S.profile, ...S.expertise, { t: 'Contact', u: 'index.html#contact' }].map((i) => ({ t: i.t, d: 'Profile', u: i.u })),
    ...S.tools.flatMap((i) => [{ t: i.t, d: i.d, u: i.u }, ...i.sections.map((x) => ({ t: x.t, d: i.t, u: i.u + '#' + x.id }))]),
    ...S.career.flatMap((g) => g.items.flatMap((i) => [{ t: i.t, d: g.t + ' · ' + i.d, u: i.u },
      ...i.sections.map((x) => ({ t: x.t, d: i.t, u: i.u + '#' + x.id }))])),
    ...everything.filter((i) => i.u.startsWith('interview/')).map((i) => ({ t: i.t, d: 'Interview · ' + i.d, u: i.u })),
    { t: 'Interview questions by role', d: 'Interview', u: 'interview.html' },
    ...S.technologies.flatMap((g) => [{ t: g.title, d: 'Topics · ' + g.summary, u: g.u },
      ...g.topics.map((x) => ({ t: x.t, d: 'Topics · ' + g.title, u: g.u + '#' + x.id }))]),
    { t: 'Cloud services', d: 'Azure, AWS and Google Cloud, with a comparison table', u: S.cloudHub.u },
    ...S.cloud.flatMap((g) => [{ t: g.title, d: 'Cloud · ' + g.summary, u: g.u },
      ...g.topics.flatMap((x) => x.services.split('|').map((n) => ({ t: n, d: 'Cloud · ' + g.title + ' · ' + x.t, u: g.u + '#' + slug(n) })))]),
    ...S.architectures.flatMap((g) => [{ t: g.title, d: 'Architecture · ' + g.summary, u: g.u },
      ...g.topics.map((x) => ({ t: x.t + ' on ' + g.title.split(' ')[0], d: 'Architecture · ' + g.title, u: g.u + '#' + x.id }))]),
    ...S.articles.flatMap((a) => [{ t: a.title, d: a.topic + ' · ' + a.summary, u: a.url },
      ...a.sections.map((s) => ({ t: s.t, d: a.short, u: a.url + '#' + s.id }))]),
  ];
  const dlg = document.createElement('dialog');
  dlg.setAttribute('aria-label', 'Search this site');
  dlg.innerHTML = '<div class="find"><input type="search" aria-label="Search this site" placeholder="Search pages, articles and sections…"><button type="button" class="small">Close</button></div><div class="hits"></div>';
  document.body.append(dlg);
  const box = $('input', dlg), hits = $('.hits', dlg);
  let sel = 0;
  const mark = () => $$('a', hits).forEach((a, i) => { a.classList.toggle('sel', i === sel); if (i === sel) a.scrollIntoView({ block: 'nearest' }); });
  const search = () => {
    const words = box.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const found = (words.length ? index.filter((i) => words.every((w) => (i.t + ' ' + i.d).toLowerCase().includes(w))) : index.filter((i) => !/\/.*#/.test(i.u)));
    const first = (i) => words.length && i.t.toLowerCase().includes(words[0]) ? 0 : 1;
    found.sort((a, b) => first(a) - first(b));
    hits.innerHTML = found.slice(0, 20).map((i) => '<a href="' + esc(href(i.u)) + '">' + esc(i.t) + newTag(i.u) + '<small>' + esc(i.d) + '</small></a>').join('') ||
      '<p>No results. Try a shorter word.</p>';
    sel = 0; mark();
  };
  const openSearch = () => { if (dlg.open) return; setNav(false); box.value = ''; dlg.showModal(); search(); box.focus(); };
  $('#open-search').addEventListener('click', openSearch);
  $('button', dlg).addEventListener('click', () => dlg.close());
  box.addEventListener('input', search);
  dlg.addEventListener('click', (e) => { if (e.target === dlg || e.target.closest('a')) dlg.close(); });
  dlg.addEventListener('keydown', (e) => {
    const n = $$('a', hits).length;
    if (!n) return;
    if (e.key === 'ArrowDown') { sel = (sel + 1) % n; mark(); e.preventDefault(); }
    if (e.key === 'ArrowUp') { sel = (sel + n - 1) % n; mark(); e.preventDefault(); }
    if (e.key === 'Enter' && e.target === box) { $$('a', hits)[sel].click(); e.preventDefault(); }
  });
  document.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openSearch(); }
    if (e.key === 'Escape' && !dlg.open) {
      const open = $('.menu.open>.pill');
      if (open) { closeMenus(); open.focus(); } else if (document.documentElement.classList.contains('nav-open')) { setNav(false); burger.focus(); }
    }
  });

  // ---- Copy buttons on 1-liners ----
  $$('.liner').forEach((l) => {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = 'Copy';
    b.setAttribute('aria-label', 'Copy this 1-liner');
    b.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText($('span', l).textContent); b.textContent = 'Copied'; } catch (e) { b.textContent = 'Copy failed'; }
      setTimeout(() => { b.textContent = 'Copy'; }, 1600);
    });
    l.append(b);
  });

  // The panels above are added after load, so re-apply a #section link.
  if (location.hash) { const t = document.getElementById(decodeURIComponent(location.hash.slice(1))); if (t) t.scrollIntoView({ behavior: 'instant' }); }
})();
