// Shared by the ATS Resume Checker and the two interview prep pages: read PDF and DOCX files, make PDF and DOCX files,
// and the optional request to Claude with the visitor's own API key. Nothing is uploaded unless a key is used.
(function () {
  const A = window.ATS, $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const make = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids.filter((k) => k !== null && k !== undefined)); return e; };

  // ---- Libraries, loaded the first time they are needed ----
  const CDN = 'https://cdn.jsdelivr.net/npm/';
  const LIB = {
    mammoth: ['mammoth@1.13.1/mammoth.browser.min.js', 'sha384-bQoq4ieEm8Csj50AInBmWbAeEP4t5EXnDZS9LUXf3XyBh09kWLkOpaMb7BxarpIL'],
    jspdf: ['jspdf@4.2.1/dist/jspdf.umd.min.js', 'sha384-qovJwSBbRDPP5cEjCp8S0UP66wrvnjaa60XMOGzTNanrThcrGfXfnZkvgY8N1KT3'],
    docx: ['docx@9.17.0/dist/index.iife.js', 'sha384-yRcifl0PVy7J+yyKO/kHYfVFXg/cxFx84N8eQkTMK8X5+dFzhnqyp1pzvAfjCg5z'],
  };
  const loading = {};
  const lib = (name) => loading[name] || (loading[name] = new Promise((ok, no) => {
    const s = make('script'); s.src = CDN + LIB[name][0]; s.integrity = LIB[name][1]; s.crossOrigin = 'anonymous';
    s.onload = () => ok(window[name]); s.onerror = () => { delete loading[name]; s.remove(); no(new Error('A needed file could not be loaded. Check your connection and try again.')); };
    document.head.append(s);
  }));
  const pdfjs = async () => {
    const base = CDN + 'pdfjs-dist@6.5.438/legacy/build/';
    let m; try { m = await import(base + 'pdf.min.mjs'); } catch (e) { throw new Error('The PDF reader could not be loaded. Check your connection, or paste your resume text.'); }
    m.GlobalWorkerOptions.workerSrc = base + 'pdf.worker.min.mjs';
    return m;
  };
  let ruler;
  const widthOf = async () => {
    const { jsPDF } = await lib('jspdf');
    ruler = ruler || new jsPDF({ unit: 'pt', format: 'letter' });
    let now = null;
    return (t, st) => { if (st !== now) { ruler.setFont('helvetica', st || 'normal'); now = st; } return ruler.getStringUnitWidth(t, { doKerning: false }); };
  };

  // ---- Read a resume file ----
  async function readPdf(data) {
    const lib = await pdfjs();
    const pdf = await lib.getDocument({ data, isEvalSupported: false }).promise;
    let text = '', rows = 0, split = 0, images = 0;
    for (let n = 1; n <= pdf.numPages; n++) {
      const page = await pdf.getPage(n), { items } = await page.getTextContent();
      const marks = new Map();
      let y = null, end = 0, line = '';
      for (const it of items) {
        if (!it.str) continue;
        const x = it.transform[4], yy = it.transform[5], h = it.height || Math.abs(it.transform[3]) || 10;
        if (it.str.trim()) { const k = Math.round(yy / 3); (marks.get(k) || marks.set(k, []).get(k)).push([x, x + it.width, it.str]); }
        if (y === null || Math.abs(yy - y) > h * 0.5) {
          if (!it.str.trim()) continue;
          text += line + '\n' + (y !== null && (yy > y || y - yy > h * 1.9) ? '\n' : ''); line = it.str;
        } else { const gap = x - end; line += (gap > h * 1.6 ? '    ' : gap > h * 0.14 && !/\s$/.test(line) && !/^\s/.test(it.str) ? ' ' : '') + it.str; }
        y = yy; end = x + it.width;
      }
      text += line + '\n';
      for (const r of marks.values()) {
        rows++; r.sort((a, b) => a[0] - b[0]);
        for (let i = 1; i < r.length; i++) if (r[i][0] - r[i - 1][1] > 18 && r.slice(0, i).map((c) => c[2]).join('').length > 12 && r.slice(i).map((c) => c[2]).join('').replace(/\d{4}|present|[-–\s]/gi, '').length > 14) { split++; break; }
      }
      const ops = await page.getOperatorList();
      images += ops.fnArray.filter((f) => f === lib.OPS.paintImageXObject || f === lib.OPS.paintInlineImageXObject).length;
    }
    await pdf.loadingTask.destroy();
    return { text, file: { columns: split >= 8 && split / rows > 0.25, images } };
  }
  async function readDocx(data) {
    const m = await lib('mammoth');
    const { value } = await m.convertToHtml({ arrayBuffer: data }, { convertImage: m.images.imgElement(() => Promise.resolve({ src: '' })) });
    // DOMParser does not run scripts or load pictures, and only text is taken from it.
    const body = new DOMParser().parseFromString(value, 'text/html').body, out = [];
    const line = (el) => { $$('br', el).forEach((b) => b.replaceWith('\n')); return el.textContent.trim(); };
    const walk = (el) => { for (const c of [...el.children]) {
      if (c.matches('ul,ol')) { for (const li of [...c.children]) { const sub = $$('ul,ol', li); sub.forEach((s) => s.remove()); out.push('• ' + line(li)); sub.forEach((s) => walk(make('div', '', s))); } }
      else if (c.matches('table')) $$('tr', c).forEach((r) => { const cells = [...r.children]; if (cells.length > 1 && cells.every((d) => d.children.length < 2)) out.push(cells.map(line).filter(Boolean).join('    ')); else cells.forEach(walk); });
      else if (c.matches('h1,h2,h3,h4')) out.push('', line(c));
      else out.push(line(c));
    } };
    walk(body);
    return { text: out.join('\n'), file: { unwrapped: true, tables: $$('table', body).length, images: $$('img', body).length } };
  }
  // Gives { text, file }, or throws an error whose message can be shown as it is.
  async function readFile(f) {
    const ext = (f.name.match(/\.(\w+)$/) || [])[1] || '';
    if (!/^(pdf|docx)$/i.test(ext)) throw new Error(/^doc$/i.test(ext) ? 'Old .doc files cannot be read. Save it as DOCX or PDF first.' : 'Choose a PDF or DOCX file.');
    if (f.size > 10 * 1024 * 1024) throw new Error('That file is over 10 MB. Save a smaller copy, or paste the text.');
    let r;
    try { const data = await f.arrayBuffer(); r = /pdf/i.test(ext) ? await readPdf(data) : await readDocx(data); } catch (e) {
      throw new Error(e && e.name === 'PasswordException' ? 'This PDF has a password. Save a copy without one.' : /could not be loaded/.test((e && e.message) || '') ? e.message : 'This file could not be read. Try the other format, or paste the text.');
    }
    const text = r.text.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
    if (text.replace(/\s/g, '').length < 80) throw new Error('No readable text in this file. It may be a scan or picture, which an ATS cannot read either. Paste the text instead.');
    return { text, file: r.file };
  }
  // The upload button and drop area. done(text, file) runs when a file was read.
  function upload(input, drop, note, done) {
    const read = async (f) => {
      if (!f) return;
      note.classList.remove('bad'); note.textContent = 'Reading ' + f.name + '…';
      try { const r = await readFile(f); done(r.text, r.file); note.textContent = 'Read ' + f.name + '. Check the text below.'; } catch (e) { note.textContent = e.message; note.classList.add('bad'); }
    };
    input.addEventListener('change', (e) => { read(e.target.files[0]); e.target.value = ''; });
    ['dragover', 'dragenter'].forEach((n) => drop.addEventListener(n, (e) => { if ([...e.dataTransfer.types].includes('Files')) { e.preventDefault(); drop.classList.add('over'); } }));
    ['dragleave', 'drop'].forEach((n) => drop.addEventListener(n, () => drop.classList.remove('over')));
    drop.addEventListener('drop', (e) => { if (e.dataTransfer.files.length) { e.preventDefault(); read(e.dataTransfer.files[0]); } });
  }

  // ---- Ask Claude, with the visitor's own key ----
  async function askClaude(key, system, content, schema, max = 16000) {
    let r;
    try {
      r = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2026-10-21', 'anthropic-beta': 'server-side-fallback-2026-07-01', 'anthropic-dangerous-direct-browser-access': 'true' },
        body: JSON.stringify({ model: 'claude-opus-5-5', max_tokens: max, fallbacks: 'default', system, output_config: { effort: 'medium', format: { type: 'json_schema', schema } }, messages: [{ role: 'user', content }] }),
      });
    } catch (e) { throw new Error('Claude could not be reached'); }
    if (!r.ok) {
      const d = await r.json().catch(() => null), why = d && d.error && d.error.message;
      throw new Error(r.status === 401 ? 'The API key was not accepted' : r.status === 429 ? 'Your API account hit its rate limit' : r.status === 529 || r.status >= 500 ? 'Claude is busy right now' : 'Claude returned an error' + (why ? ' (' + why + ')' : ''));
    }
    const d = await r.json();
    if (d.stop_reason === 'refusal') throw new Error('Claude declined this request');
    if (d.stop_reason === 'max_tokens') throw new Error('The answer was cut off');
    try { return JSON.parse(d.content.filter((b) => b.type === 'text').map((b) => b.text).join('')); } catch (e) { throw new Error('Claude\'s answer could not be read'); }
  }

  // ---- Make files ----
  const clean = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '').slice(0, 60);
  const give = (blob, name) => { const a = make('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 30000); };
  async function pdfOf(l, title) {
    const { jsPDF } = await lib('jspdf'), d = new jsPDF({ unit: 'pt', format: 'letter' });
    d.setProperties({ title });
    for (let p = 2; p <= l.pages; p++) d.addPage();
    for (const o of l.ops) {
      d.setPage(o.page);
      if (o.rule) { d.setDrawColor(120, 126, 145); d.setLineWidth(0.6); d.line(o.x, o.y, o.x2, o.y); continue; }
      d.setFont('helvetica', o.s || 'normal'); d.setFontSize(o.size); d.text(o.t, o.x, o.y);
    }
    return d.output('blob');
  }
  // The Word file uses the same sizes and exact line heights as the PDF, so both come out the same length.
  async function docxOf(items, o, title, creator) {
    const D = await lib('docx'), tw = (n) => Math.round(n * 20), inner = A.PAGE.w - 2 * o.margin;
    const paras = items.map((b, i) => {
      const size = (b.k === 'name' ? 1.8 : b.k === 'tag' ? 1.1 : b.k === 'h' ? 1.12 : 1) * o.fs, prev = i && items[i - 1].k;
      const pad = i === 0 || prev === 'h' ? 0 : { tag: 1, contact: 1, h: o.gap * 9, job: o.gap * 5, p: o.gap * 2, li: o.gap * 1.6, skill: o.gap * 1.6, para: o.gap * 9 }[b.k] || 0;
      const run = (text, x = {}) => new D.TextRun({ text, font: 'Arial', size: Math.round(size * 2), color: '000000', ...x });
      const m = b.k === 'skill' && b.t.match(/^([^,:]{2,40}:)\s*(.*)$/s), bold = ['name', 'tag', 'h', 'job'].includes(b.k);
      const children = m ? [run(m[1] + ' ', { bold: true }), run(m[2])] : [run(b.t, { ...(bold ? { bold } : {}), ...(b.k === 'sub' ? { italics: true } : {}) })];
      if (b.r) children.push(new D.TextRun({ children: [new D.Tab(), b.r], font: 'Arial', size: Math.round(o.fs * 2), color: '000000' }));
      return new D.Paragraph({
        children, spacing: { before: tw(pad), after: b.k === 'h' ? tw(o.gap * 3) : 0, line: tw(size * o.lh), lineRule: D.LineRuleType.EXACT },
        ...(b.k === 'h' ? { heading: D.HeadingLevel.HEADING_1, border: { bottom: { style: D.BorderStyle.SINGLE, size: 5, color: '787E91', space: 0 } } } : {}),
        ...(b.k === 'li' ? { numbering: { reference: 'dots', level: 0 } } : {}),
        ...(b.r ? { tabStops: [{ type: D.TabStopType.RIGHT, position: tw(inner) }] } : {}),
        keepNext: ['h', 'job', 'sub'].includes(b.k), widowControl: false,
      });
    });
    const doc = new D.Document({
      title, creator: creator || '', styles: { default: { document: { run: { font: 'Arial', size: Math.round(o.fs * 2) } } } },
      numbering: { config: [{ reference: 'dots', levels: [{ level: 0, format: D.LevelFormat.BULLET, text: '•', alignment: D.AlignmentType.LEFT, style: { paragraph: { indent: { left: tw(o.fs * 1.15), hanging: tw(o.fs * 0.85) } }, run: { font: 'Arial' } } }] }] },
      sections: [{ properties: { page: { size: { width: tw(A.PAGE.w), height: tw(A.PAGE.h) }, margin: { top: tw(o.margin), bottom: tw(o.margin), left: tw(o.margin), right: tw(o.margin), header: 0, footer: 0 } } }, children: paras }],
    });
    return D.Packer.toBlob(doc);
  }

  window.ATSIO = { widthOf, upload, askClaude, clean, give, pdfOf, docxOf };
})();
