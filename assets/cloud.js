// Find box and category buttons on the cloud service pages (cloud/*.html and the table in cloud-services.html).
(function () {
  const box = document.querySelector('.finder');
  if (!box) return;
  const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];
  const input = box.querySelector('input'), chips = $$('[data-cat]', box), found = document.getElementById('found'), none = document.getElementById('none');
  const rows = $$('.svc, .clouds-table tbody tr').map((el) => ({ el, cat: el.dataset.cat || el.closest('section').id, text: el.textContent.toLowerCase() }));
  const sections = $$('.svc').length ? $$('main > section') : [];
  const table = document.querySelector('.tablewrap');
  let cat = '';
  box.hidden = false;
  const apply = () => {
    const words = input.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    let n = 0;
    rows.forEach((r) => {
      const ok = (!cat || r.cat === cat) && words.every((w) => r.text.includes(w));
      r.el.hidden = !ok;
      if (ok) n++;
    });
    // Hide a category with nothing in it, and the overview while a filter is on.
    sections.forEach((s) => { s.hidden = s.id === 'overview' ? !!(cat || words.length) : !s.querySelector('.svc:not([hidden])'); });
    if (table) table.hidden = !n;
    chips.forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.cat === cat)));
    found.textContent = n === rows.length ? rows.length + ' in total' : n + ' of ' + rows.length + ' shown';
    none.hidden = n > 0;
  };
  const reset = () => { cat = ''; input.value = ''; apply(); };
  input.addEventListener('input', apply);
  box.addEventListener('click', (e) => {
    const c = e.target.closest('[data-cat]');
    if (c) { cat = cat === c.dataset.cat ? '' : c.dataset.cat; apply(); }
  });
  // A link to a hidden service or category shows everything again first.
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href*="#"]');
    if (!a || a.pathname !== location.pathname) return;
    const t = document.getElementById(decodeURIComponent(a.hash.slice(1)));
    if (t && (t.hidden || t.closest('[hidden]'))) reset();
  }, true);
  apply();
})();
