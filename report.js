
const C = { ink: '#17263A', slate: '#5B6B7C', line: '#D5DEE5', teal: '#1E7F86', amber: '#E0A030', red: '#C8453B', green: '#3F8F6B' };
export const REPORT_COLOURS = C;
const BY_HAND = '<span class="byhand">Date of birth<i></i></span><span class="byhand">NHS number<i></i></span>';

const CSS = `
:root{
  --ink:#17263A; --slate:#5B6B7C; --mist:#EEF3F6; --line:#D5DEE5;
  --teal:#1E7F86; --teal-soft:#DDEEEF;
  --teal-ink:#18727A; --red-ink:#B0372E; --green-ink:#2D7354;
  --amber:#E0A030; --amber-soft:#FBF0D9;
  --red:#C8453B; --red-soft:#F8E1DE;
  --green:#3F8F6B; --green-soft:#E1F1E9;
}
*{box-sizing:border-box;margin:0;padding:0}
html{background:#9AA7B2;-webkit-text-size-adjust:100%;text-size-adjust:100%}
body{font-family:Inter,"Segoe UI",Arial,sans-serif;color:var(--ink);font-size:8.6pt;line-height:1.38;-webkit-print-color-adjust:exact;print-color-adjust:exact}
h1,h2,h3{font-family:Fraunces,Georgia,serif;font-weight:600;letter-spacing:-.01em}
@page{size:A4;margin:0}
.page{width:210mm;height:297mm;margin:10mm auto;background:#fff;padding:9mm 11mm 7mm;display:flex;flex-direction:column;gap:3.4mm;overflow:hidden;position:relative;box-shadow:0 6px 30px rgba(0,0,0,.25)}

.page{background:url(icons/report-stain-foot.jpg?s=1) left bottom/100% auto no-repeat,#fff}
.page:not(.page ~ .page){background:url(icons/report-stain-top.jpg?s=1) right -53px top -38px/363px auto no-repeat,url(icons/report-stain-foot.jpg?s=1) left bottom/100% auto no-repeat,#fff}
html.capture{background:#fff}
html.capture .page{margin:0;box-shadow:none}
.bar{position:sticky;top:0;z-index:2;display:flex;gap:12px;justify-content:center;align-items:center;padding:10px 16px;background:#17263A;color:#fff;font-size:15px}
.bar button{font:600 16px Inter,Arial,sans-serif;min-height:44px;padding:0 20px;border-radius:22px;border:0;background:#fff;color:#17263A;cursor:pointer}
@media print{html{background:#fff}.page{margin:0;box-shadow:none;page-break-after:always;break-after:page}.page:last-child{page-break-after:auto;break-after:auto}.bar{display:none}}
.masthead{display:flex;justify-content:space-between;align-items:flex-end;gap:6mm;padding-bottom:2.6mm;border-bottom:1.6px solid var(--ink)}
.masthead h1{font-size:21pt;line-height:1.05}
.titlerow{display:flex;align-items:baseline;flex-wrap:wrap;column-gap:3mm;row-gap:.6mm}
.madeby{font-size:8.6pt;color:var(--slate);white-space:nowrap}
.madeby b{font-family:Fraunces,Georgia,serif;font-weight:600;font-size:10.5pt;color:var(--teal-ink)}
.masthead .sub{color:var(--slate);font-size:8.6pt;margin-top:1.5mm}
.who{text-align:right;font-size:8pt;color:var(--slate);line-height:1.5;flex:none}
.who .byhand{display:block;margin-top:1.2mm;white-space:nowrap}.who .byhand i{display:inline-block;width:34mm;border-bottom:.3mm solid var(--slate);margin-left:1.5mm;height:3.6mm;vertical-align:baseline}
.who strong{display:block;color:var(--ink);font-size:11pt;font-family:Fraunces,Georgia,serif;font-weight:600}
.partly{background:var(--amber-soft);border-radius:2mm;padding:2.1mm 3.6mm;font-size:9pt;font-weight:600}
.runner{display:flex;justify-content:space-between;align-items:baseline;padding-bottom:2mm;border-bottom:1.2px solid var(--ink)}
.runner h2{font-size:13pt}
.runner span{color:var(--slate);font-size:7.6pt}
h2.sec{font-size:12.5pt;display:flex;align-items:baseline;gap:3mm}
h2.sec small{font-family:Inter,sans-serif;font-weight:400;font-size:7.6pt;color:var(--slate);letter-spacing:0}
.latest{display:flex;gap:4mm;align-items:flex-start;background:var(--mist);border-left:1.6mm solid var(--slate);border-radius:0 2mm 2mm 0;padding:2.4mm 4mm}
.latest.lvl-red{background:var(--red-soft);border-left-color:var(--red)}
.latest.lvl-amber{background:var(--amber-soft);border-left-color:var(--amber)}
.latest .who,.latest .words,.latest .near{text-align:left}
.latest .who{color:var(--slate);font-size:7.8pt;margin-bottom:.8mm}
.latest .words{margin:0}
.latest .near{margin-top:.8mm;color:var(--slate);font-size:7.8pt}
.latest b{font-family:Fraunces,Georgia,serif;font-size:10.5pt;display:block;margin-bottom:.4mm}
.latest .when{flex:none;font-weight:600;color:var(--ink);font-size:8pt;width:19mm;line-height:1.25}
.latest.lvl-red .when{color:#B0372E}
.latest.lvl-amber .when{color:#8A5E10}
.tiles{display:grid;grid-template-columns:repeat(4,1fr);gap:2.6mm}
.tile{border-radius:2mm;padding:2.4mm 3.2mm 2.2mm;background:var(--mist);border-top:1.1mm solid var(--line);min-height:17.5mm;display:flex;flex-direction:column;justify-content:space-between}
.tile.red{background:var(--red-soft);border-top-color:var(--red)}
.tile.amber{background:var(--amber-soft);border-top-color:var(--amber)}
.tile.green{background:var(--green-soft);border-top-color:var(--green)}
.tile .k{font-size:7.4pt;color:var(--slate);font-weight:500}
.tile .v{font-family:Fraunces,Georgia,serif;font-size:16pt;line-height:1.05;margin:.8mm 0}
.tile .v em{font-style:normal;display:inline-block;overflow-wrap:normal;word-break:normal;font-size:8.5pt;font-family:Inter,sans-serif;font-weight:500;color:var(--slate);margin-left:.6mm}
.tile .n{font-size:7.4pt;line-height:1.3}
.cgrid{display:grid;grid-template-columns:1fr 1fr;gap:2.6mm}
.c{border:1px solid var(--line);border-radius:2.2mm;padding:1.8mm 3mm 1.2mm;position:relative}
.c .h{display:flex;justify-content:space-between;align-items:baseline;gap:2mm}
.c h3{font-family:Inter,sans-serif;font-size:8pt;font-weight:600;letter-spacing:0}
.c .stat{font-size:7.2pt;font-weight:600;padding:.3mm 1.8mm;border-radius:10mm;background:var(--mist);color:var(--ink);white-space:nowrap}
.c .stat.red{background:var(--red-soft);color:var(--red-ink)}
.c .stat.amber{background:var(--amber-soft);color:#8A5E10}
.c .stat.green{background:var(--green-soft);color:var(--green-ink)}
.c svg{display:block;width:100%;height:auto;margin-top:.6mm}
.c .blegend{display:flex;flex-wrap:wrap;column-gap:3mm;row-gap:.4mm;font-size:6.6pt;color:var(--slate);margin-top:.6mm}
.c .blegend i{display:inline-block;width:3.4mm;height:1.6mm;border-radius:.5mm;margin-right:1mm;vertical-align:middle}
.foot{display:flex;justify-content:space-between;font-size:6.6pt;color:var(--slate);border-top:1px solid var(--line);padding-top:1.6mm;margin-top:auto;align-items:baseline;gap:4mm}
.foot .made{white-space:nowrap}
.foot .made b{font-family:Fraunces,Georgia,serif;font-weight:600;font-size:7.6pt;color:var(--teal-ink)}
.fxsess{margin-top:1.6mm}
.fxs-h{display:flex;flex-wrap:wrap;gap:0 3mm;align-items:baseline;font-size:7.6pt;margin-bottom:1mm}
.fxs-h b{color:#8A5E10;font-weight:600}
.fxs-h span{color:var(--slate);font-size:7.2pt}
.fxt{width:100%;border-collapse:collapse;font-size:7.3pt;line-height:1.3;background:#fff}
.fxt th,.fxt td{border:1px solid var(--line);padding:.7mm 1.6mm;text-align:left;vertical-align:top}
.fxt tr:first-child th{background:#F3EBD8;font-size:6.6pt;text-transform:uppercase;letter-spacing:.05em;font-weight:600}
.fxt tr:first-child th span{display:block;text-transform:none;letter-spacing:0;font-weight:400;color:var(--slate)}
.fxt th[scope=row]{font-weight:600;width:28%}
.fxt td.none{color:var(--slate)}
.fxt td.score{font-variant-numeric:tabular-nums}
.fxt td.na{color:var(--slate);font-style:italic}
.fxt td.mild{background:#FBF3DC}
.fxt td.mod{background:#F6DFA8;font-weight:600}
.fxt td.sev{background:var(--red-soft);color:#8E2A22;font-weight:600}
.fxt tr.sub th{background:#FBF6EA;font-size:6.6pt;font-weight:600;color:var(--slate);text-transform:uppercase;letter-spacing:.05em}
`;

export function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function latestHtml(L, attrs) {
  return `<div class="latest${L.level ? ' lvl-' + L.level : ''}"${attrs}><div class="when">${esc(L.when1)}<br>${esc(L.when2)}</div><div><b>${esc(L.title)}</b>`
    + (L.who ? `<p class="who">${esc(L.who)}</p>` : '') + (L.text ? `<p class="words">${esc(L.text)}</p>` : '')
    + ((L.readings || []).length ? `<p class="near">Readings near then: ${esc(L.readings.join('. '))}.</p>` : '') + '</div></div>';
}

function lineBreaks(arr) {
  const at = arr.map((v, i) => (v == null ? -1 : i)).filter((i) => i >= 0);
  const gaps = at.slice(1).map((i, k) => i - at[k]);
  const mid = gaps.slice().sort((a, b) => a - b)[Math.floor((gaps.length - 1) / 2)] || 1;
  const most = mid === 1 ? 1 : mid * 2;
  return new Set(at.filter((i, k) => k === 0 || i - at[k - 1] > most));
}
let reading = false;
export function renderChart(cfg, days) {
  const W = reading ? 170 : 300, H = 96, L = 22, R = 6, T = 6, B = 14;
  const pw = W - L - R, ph = H - T - B, n = days.length;
  const bw = Math.max(1.2, Math.min(14, pw / n * 0.62)), pad = cfg.type === 'stack' || cfg.type === 'bars' ? bw / 2 + 1 : 0;
  const x = (i) => L + (n === 1 ? pw / 2 : pad + i * (pw - 2 * pad) / (n - 1));
  const span = cfg.max - cfg.min || 1;
  const y = (v) => T + ph - ((v - cfg.min) / span) * ph;
  let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(cfg.title + '. ' + cfg.stat)}">`;
  (cfg.bands || []).forEach((b) => {
    const top = Math.min(b.to, cfg.max), bottom = Math.max(b.from, cfg.min);
    if (top <= bottom) return;
    s += `<rect x="${L}" y="${y(top).toFixed(1)}" width="${pw}" height="${(y(bottom) - y(top)).toFixed(1)}" fill="${b.c}" opacity=".16"/>`;
  });
  cfg.ticks.forEach((t) => {
    s += `<line x1="${L}" x2="${W - R}" y1="${y(t).toFixed(1)}" y2="${y(t).toFixed(1)}" stroke="${C.line}" stroke-width=".6"/>`;
    s += `<text x="${L - 3}" y="${(y(t) + 2.4).toFixed(1)}" font-size="6.4" fill="${C.slate}" text-anchor="end">${esc(cfg.tickFmt ? cfg.tickFmt(t) : t)}</text>`;
  });
  const marks = n <= 1 ? [0] : n <= 7 && !reading ? days.map((d, i) => i) : [...new Set((reading ? [0, 0.5, 1] : [0, 0.23, 0.46, 0.69, 1]).map((f) => Math.round(f * (n - 1))))];
  marks.forEach((i) => {
    const anchor = n > 1 && i === 0 ? 'start' : n > 1 && i === n - 1 ? 'end' : 'middle';
    s += `<text x="${x(i).toFixed(1)}" y="${H - 3}" font-size="6.2" fill="${C.slate}" text-anchor="${anchor}">${esc(days[i])}</text>`;
  });
  (cfg.marks || []).forEach((i) => { if (i >= 0 && i < n) s += `<path d="M${(x(i) - 1.6).toFixed(1)} ${(T + ph + 2.2).toFixed(1)} L${(x(i) + 1.6).toFixed(1)} ${(T + ph + 2.2).toFixed(1)} L${x(i).toFixed(1)} ${(T + ph - 0.4).toFixed(1)} Z" fill="${C.ink}"/>`; });
  (cfg.dots || []).forEach((i) => { if (i >= 0 && i < n) s += `<circle cx="${x(i).toFixed(1)}" cy="${(T + ph + 4.6).toFixed(1)}" r="1.15" fill="${cfg.dotC || C.teal}"/>`; });
  const any = cfg.series.some((se) => se.d.some((v) => v != null));
  if (!any) {
    s += `<text x="${L + pw / 2}" y="${T + ph * 0.25 + 2}" font-size="7" fill="${C.slate}" text-anchor="middle">No readings in this period</text>`;
  } else if (cfg.type === 'stack') {
    for (let i = 0; i < n; i++) {
      let base = 0;
      cfg.series.forEach((se) => {
        const v = se.d[i];
        if (!v) return;
        const top = y(Math.min(base + v, cfg.max)), bot = y(Math.min(base, cfg.max));
        s += `<rect x="${(x(i) - bw / 2).toFixed(1)}" y="${top.toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.max(0, bot - top).toFixed(1)}" fill="${se.c}"/>`;
        base += v;
      });
    }
  } else if (cfg.type === 'bars') {
    cfg.series[0].d.forEach((v, i) => {
      if (v == null) return;
      const col = cfg.flagBelow && v < cfg.flagBelow ? C.amber : cfg.series[0].c;
      const top = y(Math.min(v, cfg.max));
      s += `<rect x="${(x(i) - bw / 2).toFixed(1)}" y="${top.toFixed(1)}" width="${bw.toFixed(1)}" height="${(y(cfg.min) - top).toFixed(1)}" rx="1" fill="${col}"/>`;
    });
  } else {
    const r = n > 60 ? 0.9 : n > 31 ? 1.2 : 1.6;
    cfg.series.forEach((se) => {
      let d = '';
      const cut = lineBreaks(se.d);
      se.d.forEach((v, i) => { if (v == null) return; d += (cut.has(i) ? 'M' : 'L') + x(i).toFixed(1) + ' ' + y(v).toFixed(1) + ' '; });
      if (!se.hollow) s += `<path d="${d}" fill="none" stroke="${se.c}" stroke-width="1.5"${se.dash ? ' stroke-dasharray="3 2"' : ''} stroke-linejoin="round" stroke-linecap="round"/>`;
      se.d.forEach((v, i) => { if (v != null) s += se.hollow ? `<circle cx="${x(i).toFixed(1)}" cy="${y(v).toFixed(1)}" r="${r + 0.4}" fill="#fff" stroke="${se.c}" stroke-width="1"/>` : `<circle cx="${x(i).toFixed(1)}" cy="${y(v).toFixed(1)}" r="${r}" fill="${se.c}"/>`; });
    });
  }
  return s + '</svg>';
}

function tileHtml(t) {
  return `<div class="tile ${esc(t.tone || '')}" data-k="${esc(t.k)}"><div class="k">${esc(t.k)}</div><div class="v">${esc(t.v)}${t.unit ? `<em>${esc(t.unit)}</em>` : ''}</div><div class="n">${esc(t.note)}</div></div>`;
}

function fxHtml(d, i) {
  const tone = (g) => (g === 3 ? 'sev' : g === 2 ? 'mod' : g === 1 ? 'mild' : g === -1 ? 'na' : g === -2 ? 'blank' : g === -3 ? 'score' : 'none');
  const T = d.table || { cols: [], rows: [], also: [] };
  const head = `<tr><th scope="col">${T.anyAnswered ? 'Side effect' : ''}</th>${T.cols.map((c) => `<th scope="col">${esc(c.head)}<span>${esc(c.sub)}</span></th>`).join('')}</tr>`;
  const row = (r) => `<tr><th scope="row">${esc(r.name)}</th>${r.cells.map((c) => `<td class="${tone(c.g)}">${esc(c.word)}</td>`).join('')}</tr>`;
  if (reading) {
    const line = (r) => { const said = r.cells.map((c, k) => (c.word && c.g !== -2 ? `<i class="${tone(c.g)}"><small>${esc(T.cols[k].head)}</small>${esc(c.word)}</i>` : '')).join(''); return said ? `<div class="fxr"><b>${esc(r.name)}</b><div>${said}</div></div>` : ''; };
    const nobody = !T.rows.length && T.anyAnswered ? line({ name: 'None of these', cells: T.cols.map((c) => ({ g: c.answered ? 0 : -1, word: c.answered ? 'None' : c.early ? 'Before this report' : 'Not answered' })) }) : '';
    return `<div class="fxsess" data-i="${i}"><div class="fxs-h"><b>${esc(d.when)}</b>${d.moods ? `<span>${esc(d.moods)}</span>` : ''}</div>${T.anyAnswered ? T.rows.map(line).join('') + nobody : ''}`
      + `${(T.scores || []).length ? `<p class="fxsub">Scores, out of 10</p>${T.scores.map(line).join('')}` : ''}${T.also.length ? `<p class="fxsub">Also logged on the Symptom tile those days, score out of 10</p>${T.also.map(line).join('')}` : ''}</div>`;
  }
  const none = !T.rows.length && T.anyAnswered ? `<tr><th scope="row">None of these</th>${T.cols.map((c) => `<td class="${c.answered ? 'none' : 'na'}">${c.answered ? 'None' : c.early ? 'Before this report' : 'Not answered'}</td>`).join('')}</tr>` : '';
  const also = T.also.length ? `<tr class="sub"><th colspan="${T.cols.length + 1}">Also logged on the Symptom tile those days, score out of 10</th></tr>${T.also.map(row).join('')}` : '';
  const scores = (T.scores || []).length ? `<tr class="sub"><th colspan="${T.cols.length + 1}">Scores, out of 10</th></tr>${T.scores.map(row).join('')}` : '';
  return `<div class="fxsess" data-i="${i}"><div class="fxs-h"><b>${esc(d.when)}</b>${d.moods ? `<span>${esc(d.moods)}</span>` : ''}</div><table class="fxt">${head}${T.anyAnswered ? T.rows.map(row).join('') + none : ''}${scores}${also}</table></div>`;
}

function chartLegend(c) {
  const AMB = 'rgba(224,160,48,.45)', RD = 'rgba(200,69,59,.45)';
  const sw = (it) => it.c === 'amber' ? AMB : it.c === 'red' ? RD : it.c;
  if (!c.legend || !c.legend.length) return '';
  return `<div class="blegend">${c.legend.map((it) => it.tri
    ? `<span><i style="width:0;height:0;border-radius:0;background:none;border-left:1.2mm solid transparent;border-right:1.2mm solid transparent;border-bottom:1.8mm solid ${it.c || '#17263A'}"></i>${esc(it.t)}</span>`
    : `<span><i style="background:${it.ring ? '#fff' : sw(it)}${it.ring ? ';width:1.8mm;height:1.8mm;border-radius:50%;box-sizing:border-box;border:.25mm solid ' + sw(it) : it.dot ? ';width:1.6mm;height:1.6mm;border-radius:50%' : it.line ? ';height:.7mm' : ''}"></i>${esc(it.t)}</span>`).join('')}</div>`;
}

const madeBy = (n, total = 2) => `<span class="made">Created with <b>My Medical Daybook</b> · Page ${n} of ${total}</span>`;

function hatchLines(x, y, w, h) {
  let s = '';
  for (let k = -h; k < w; k += 3) {
    const t0 = Math.max(0, -k / h), t1 = Math.min(1, (w - k) / h);
    if (t1 <= t0) continue;
    s += `<line x1="${(x + k + h * t0).toFixed(2)}" y1="${(y + h - h * t0).toFixed(2)}" x2="${(x + k + h * t1).toFixed(2)}" y2="${(y + h - h * t1).toFixed(2)}" stroke="#fff" stroke-width="1.1" opacity=".85"/>`;
  }
  return s;
}
const MEDS_CSS = `
.tile.teal{background:var(--teal-soft);border-top-color:var(--teal)}
.mtable{width:100%;border-collapse:collapse;table-layout:fixed;border-top:1px solid var(--line)}
.mtable th{font-size:7.4pt;color:var(--slate);text-align:left;font-weight:600;padding:1.4mm 2mm;background:var(--mist);border-bottom:1.3px solid var(--ink)}
.mtable td{padding:2.2mm 2mm 2mm;border-bottom:1px solid var(--line);vertical-align:top;font-size:8.6pt;line-height:1.36;overflow-wrap:anywhere}
.mtable td b{font-weight:600}
.mtable .sm{display:block;font-size:7.6pt;color:var(--slate);margin-top:.4mm}
.mtable .also{display:inline-block;font-size:7.4pt;color:var(--slate);background:var(--mist);border-radius:2mm;padding:.2mm 2mm;margin-top:.8mm}
.mtable col.c1{width:27%}.mtable col.c2{width:31%}.mtable col.c3{width:19%}.mtable col.c4{width:23%}
.mtable tr.grp td{background:var(--teal-soft);padding:1.6mm 2mm;font-size:7.8pt;color:var(--slate)}
.mtable tr.grp b{font-family:Fraunces,Georgia,serif;font-size:9.8pt;color:var(--ink);margin-right:2mm}
.mpill{display:inline-block;font-size:6.8pt;font-weight:600;border-radius:2.4mm;padding:.3mm 2.2mm;margin-right:1.6mm;background:var(--mist);color:var(--slate)}
.mpill.teal{background:var(--teal-soft);color:#16656B}
.mpill.amber{background:var(--amber-soft);color:#8A5E10}
.mpill.green{background:var(--green-soft);color:#2D7354}
.mpill.red{background:var(--red-soft);color:#B0372E}
.mpill.slate{background:var(--mist);color:var(--slate);border:1px solid var(--line)}
.mtable td .mpill.tag{display:block;width:fit-content;margin:0 0 1.2mm;padding:.4mm 2.4mm}
.mbar{height:1.5mm;border-radius:.75mm;background:var(--line);margin:1.2mm 0 .6mm;overflow:hidden}
.mbar i{display:block;height:100%;background:var(--teal);border-radius:.75mm}
.mbody{flex:1;display:flex;flex-direction:column;gap:5mm;min-height:0}
.msec h2{margin-bottom:2mm}
.mnone{color:var(--slate)}
`;
function medsRow(r, i) {
  const sm = (t) => (t ? `<span class="sm">${esc(t)}</span>` : '');
  const bar = r.bar == null ? '' : `<div class="mbar"><i style="width:${Math.round(Math.max(0, Math.min(1, r.bar)) * 100)}%"></i></div>`;
  return `<tr data-i="${i}">`
    + `<td>${r.tag ? `<span class="mpill tag ${esc(r.tag.cls)}">${esc(r.tag.text)}</span>` : ''}<b>${esc(r.name)}</b>${sm(r.purpose)}</td>`
    + `<td>${esc(r.dose || '')}${r.lines.map(sm).join('')}${(r.also || []).map((a) => `<span class="also">${esc(a)}</span>`).join('<br>')}</td>`
    + `<td>${esc(r.taken)}${sm(r.takenSub)}</td>`
    + `<td><b>${esc(r.doses)}</b>${r.dosesSub.map(sm).join('')}${bar}${sm(r.last14)}${r.fx ? `<span class="also">${esc(r.fx)}</span>` : ''}</td></tr>`;
}
const MEDS_HEAD = '<table class="mtable"><colgroup><col class="c1"><col class="c2"><col class="c3"><col class="c4"></colgroup><thead><tr><th>Medicine</th><th>Dose and how often</th><th>Taken</th><th>Doses logged</th></tr></thead><tbody>';
const medsGroupRow = (g, i, cont) => `<tr class="grp"${i === null ? '' : ` data-i="${i}"`}><td colspan="4"><b>${esc(g.label)}</b>${esc(cont ? 'continued' : g.note + ' · ' + g.rows.length)}</td></tr>`;
const partlyHtml = (M) => (M.partly ? '<p class="partly">This was made without a signal, from what was on one phone. Some entries for these dates may be missing.</p>' : '');
export function medsReportHtml(M) {
  const total = M.pages.length;
  const pages = M.pages.map((idx, p) => {
    let html = '', open = null;
    const close = () => { if (open !== null) { html += '</tbody></table></div>'; open = null; } };
    idx.forEach((i) => {
      const it = M.items[i];
      const sec = M.sections[it.s];
      if (it.t === 'sec' || open !== it.s) {
        close();
        const cont = it.t !== 'sec';
        html += `<div class="msec"><h2 class="sec"${cont ? '' : ` data-i="${i}"`}>${esc(sec.title)}${cont ? ', continued' : sec.note ? ` <small>${esc(sec.note)}</small>` : ''}</h2>${MEDS_HEAD}`;
        open = it.s;
        if (it.t === 'row' && sec.groups[it.g].label) html += medsGroupRow(sec.groups[it.g], null, true);
      }
      if (it.t === 'grp') html += medsGroupRow(sec.groups[it.g], i, false);
      if (it.t === 'row') html += medsRow(sec.groups[it.g].rows[it.r], i);
    });
    close();
    if (!M.sections.length) html = '<p class="mnone">No medicines on the list yet.</p>' + html;
    const bars = idx.some((i) => { const it = M.items[i]; return it.t === 'row' && M.sections[it.s].groups[it.g].rows[it.r].bar != null; });
    const tiles = p === 0 && M.tiles.length ? `<div class="tiles">${M.tiles.map(tileHtml).join('')}</div>` : '';
    const top = p === 0
      ? `<div class="masthead"><div><div class="titlerow"><h1>Medicine history</h1></div><div class="sub">Every medicine on the list, with its dose, how often and the doses logged, including finished courses.</div></div><div class="who"><strong>${esc(M.patient)}</strong>Up to: ${esc(M.upTo)}<br>Prepared: ${esc(M.prepared)}${BY_HAND}</div></div>${partlyHtml(M)}${tiles}`
      : `<div class="runner"><h2>Medicine history</h2><span>${esc(M.patient)} · up to ${esc(M.upTo)}</span></div>`;
    return `<section class="page flow" id="page${p + 1}">${top}<div class="mbody">${html}</div><div class="foot"><span>Doses as logged in Daybook. Not medical advice.${bars ? ' Bars: the last 14 days, doses taken against due or days used.' : ''}</span>${madeBy(p + 1, total)}</div></section>`;
  }).join('\n');
  return `<!doctype html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="script-src 'none'; object-src 'none'; base-uri 'none'">
<title>Medicine history, ${esc(M.patient)}</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,600&family=Inter:wght@400;500;600&display=swap" rel="stylesheet">
<style>${CSS}${FLOW_CSS}${MEDS_CSS}</style>
</head>
<body class="meds">
${pages}
</body>
</html>`;
}
const MEDLIST_CSS = `
.lbody{flex:1;display:flex;flex-direction:column;gap:4.5mm;min-height:0}
.lead{font-size:9pt;color:var(--slate)}
.ltable{width:100%;border-collapse:collapse;table-layout:fixed}
.ltable th{font-size:6.6pt;text-transform:uppercase;letter-spacing:.08em;color:var(--slate);text-align:left;font-weight:600;padding:1.4mm 2mm;border-bottom:1.3px solid var(--ink)}
.ltable td{padding:2.2mm 2mm;border-bottom:1px solid var(--line);vertical-align:top;font-size:9pt;line-height:1.35;overflow-wrap:anywhere}
.ltable td:first-child,.ltable th:first-child{padding-left:0}
.ltable td b{font-weight:600}
.ltable td.why{color:var(--slate)}
.ltable col.c1{width:31%}.ltable col.c2{width:23%}.ltable col.c3{width:25%}.ltable col.c4{width:21%}
.ltable.hosp td{background:rgba(238,243,246,.7)}
.lsec h2{margin-bottom:1.6mm}
.lsec h2 small{font-family:Inter,sans-serif;font-weight:400;font-size:8pt;color:var(--slate);margin-left:2mm}
.lnote{background:var(--amber-soft);border-radius:2.4mm;padding:2.6mm 3.4mm;font-size:8.6pt}
.lnone{color:var(--slate)}
`;
export function medListHtml(L) {
  const total = L.pages.length;
  const pages = L.pages.map((idx, p) => {
    let html = '', open = null;
    const close = () => { if (open !== null) { html += '</tbody></table></div>'; open = null; } };
    idx.forEach((i) => {
      const it = L.items[i];
      if (it.t === 'note') { close(); html += `<p class="lnote" data-i="${i}">${esc(L.note)}</p>`; return; }
      const sec = L.sections[it.s];
      if (it.t === 'sec' || open !== it.s) {
        close();
        const cont = it.t !== 'sec';
        html += `<div class="lsec"><h2${cont ? '' : ` data-i="${i}"`}>${esc(sec.title)}${cont ? ', continued' : sec.note ? ` <small>${esc(sec.note)}</small>` : ''}</h2>`
          + `<table class="ltable${sec.hosp ? ' hosp' : ''}"><colgroup><col class="c1"><col class="c2"><col class="c3"><col class="c4"></colgroup><thead><tr>${sec.head.map((x) => `<th>${esc(x)}</th>`).join('')}</tr></thead><tbody>`;
        open = it.s;
      }
      if (it.t === 'row') {
        const r = sec.rows[it.r];
        html += `<tr data-i="${i}"><td><b>${esc(r.name)}</b></td><td>${esc(r.dose || '')}</td><td>${esc(r.often || '')}</td><td class="why">${esc(r.why || '')}</td></tr>`;
      }
    });
    close();
    if (!L.sections.length) html = '<p class="lnone">No medicines on the list are being taken now.</p>' + html;
    const top = p === 0
      ? `<div class="masthead"><div><div class="titlerow"><h1>My medicines</h1><span class="madeby">Created with <b>My Medical Daybook</b></span></div><div class="sub">What I take now, from my own record in Daybook. Please check anything important with me or my pharmacist.</div></div><div class="who"><strong>${esc(L.patient)}</strong>As on ${esc(L.asOn)}${BY_HAND}</div></div>${partlyHtml(L)}`
      : `<div class="runner"><h2>My medicines</h2><span>${esc(L.patient)} · as on ${esc(L.asOn)}</span></div>`;
    return `<section class="page" id="page${p + 1}">${top}<div class="lbody">${html}</div><div class="foot"><span>My own record, kept in Daybook. Not medical advice.</span>${madeBy(p + 1, total)}</div></section>`;
  }).join('\n');
  return `<!doctype html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="script-src 'none'; object-src 'none'; base-uri 'none'">
<title>My medicines, ${esc(L.patient)}</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,600&family=Inter:wght@400;500;600&display=swap" rel="stylesheet">
<style>${CSS}${MEDLIST_CSS}</style>
</head>
<body class="medlist">
${pages}
</body>
</html>`;
}
export function fitMedListReport(frame, L, opts = {}) { return paginate(frame, L, medListHtml, opts); }

export function fitMedsReport(frame, M, opts = {}) { return paginate(frame, M, medsReportHtml, opts); }
async function paginate(frame, M, render, opts = {}) {
  const write = (html) => new Promise((resolve) => { frame.onload = () => resolve(); frame.srcdoc = html; });
  M.pages = [M.items.map((_, i) => i)];
  for (let pass = 0; pass < 200; pass++) {
    await write(render(M));
    const doc = frame.contentDocument;
    doc.documentElement.classList.add('capture');
    if (doc.fonts && doc.fonts.ready) await Promise.race([doc.fonts.ready, new Promise((r) => setTimeout(r, opts.fontWait || 3000))]);
    let moved = false;
    const pages = [...doc.querySelectorAll('.page')];
    for (let p = 0; p < pages.length && !moved; p++) {
      const foot = pages[p].querySelector('.foot'), pr = pages[p].getBoundingClientRect(), pcs = doc.defaultView.getComputedStyle(pages[p]);
      const limit = Math.min(foot.getBoundingClientRect().top, pr.top + pages[p].clientHeight - parseFloat(pcs.paddingBottom || 0) - foot.offsetHeight - 6) - 1;
      const els = [...pages[p].querySelectorAll('[data-i]')].filter((e) => e.dataset.i !== '');
      const bottom = (e) => e.getBoundingClientRect().bottom;
      const bad = els.find((e) => bottom(e) > limit);
      if (!bad) continue;
      const idx = M.pages[p];
      let at = idx.indexOf(Number(bad.dataset.i));
      while (at > 0 && /^(sec|grp)$/.test(M.items[idx[at - 1]].t)) at -= 1;
      if (at <= 0 && p > 0) return { ok: false, over: ['Page ' + (p + 1)], R: M, doc };
      if (at < 0) at = 0;
      const rest = idx.splice(at);
      if (M.secs) {
        const tall = pr.height - parseFloat(pcs.paddingTop || 0) - (pr.bottom - limit) - 95, runs = [[]];
        const box = new Map(els.map((e) => [Number(e.dataset.i), e.getBoundingClientRect()]));
        let top = null;
        rest.forEach((n) => {
          const b = box.get(n), run = runs[runs.length - 1];
          if (top == null) top = b.top;
          if (run.length && b.bottom - top > tall) {
            const back = [];
            while (run.length > 1 && M.items[run[run.length - 1]].t === 'grp') back.unshift(run.pop());
            runs.push([...back, n]); top = back.length ? box.get(back[0]).top : b.top;
          } else run.push(n);
        });
        const next = M.pages[p + 1];
        if (next) next.unshift(...runs.pop());
        M.pages.splice(p + 1, 0, ...runs);
      } else if (M.pages[p + 1]) M.pages[p + 1].unshift(...rest); else M.pages.push(rest);
      moved = true;
    }
    if (!moved) {
      return { ok: true, R: M, doc };
    }
  }
  return { ok: false, over: ['Report'], R: M };
}

const SW = (bg) => `<i style="background:${bg}"></i>`;
const FLOW_CSS = `
.page.flow{gap:4mm}
.flow .b{flex:1;display:flex;flex-direction:column;gap:4.4mm;min-height:0}
.flow .sayline{font-size:9pt;background:var(--mist);border-radius:2mm;padding:2.1mm 3.6mm}
.flow .sayline b{font-weight:600}
.flow .tiles .tile{min-height:22mm;justify-content:flex-start}
.flow .tile .k{font-size:7.9pt}
.flow .tile .n{font-size:7.9pt}
.flow .sect{display:flex;flex-direction:column}
.flow h2.sec{margin-bottom:2.2mm;flex-wrap:wrap;row-gap:.4mm}
.flow h2.sec small{font-size:8pt}
.flow .pts{list-style:none;display:grid;gap:1.6mm;font-size:9.8pt;line-height:1.42}
.flow .pts li{position:relative;padding-left:3.6mm;overflow-wrap:anywhere}
.flow .pts li::before{content:"";position:absolute;left:0;top:1.7mm;width:1.8mm;height:1.8mm;border-radius:50%;background:var(--teal)}
.flow .pts b{font-weight:600}
.flow .pts .sm{color:var(--slate);font-size:8pt}
.flow .box{border:1px solid var(--line);border-radius:2.4mm;padding:3mm 3.8mm;background:#fff}
.flow .box h3{font-family:Inter,"Segoe UI",Arial,sans-serif;font-size:9.4pt;font-weight:600;letter-spacing:0;display:flex;justify-content:space-between;align-items:baseline;gap:4mm;margin-bottom:1mm}
.flow .box h3 small{font-weight:400;font-size:7.9pt;color:var(--slate)}
.flow .box svg{display:block;width:100%;height:auto}
.flow .lg{display:flex;flex-wrap:wrap;gap:1mm 4.4mm;font-size:7.7pt;color:var(--slate);margin-top:1.4mm}
.flow .lg i{display:inline-block;width:4mm;height:1.4mm;border-radius:.6mm;margin-right:1.2mm;vertical-align:middle}
.flow .lg i.sq{height:2.8mm}
.flow .lg i.dot{width:1.9mm;height:1.9mm;border-radius:50%}
.flow .lg i.tri{width:0;height:0;border-radius:0;border-left:1.4mm solid transparent;border-right:1.4mm solid transparent;border-bottom:2.2mm solid var(--ink)}
.flow .qa{background:var(--teal-soft);border-radius:2mm;padding:2.3mm 3.6mm;font-size:9.8pt;font-weight:600;line-height:1.35;margin-bottom:2mm;overflow-wrap:anywhere}
.flow .qa span{display:block;font-weight:400;font-size:8pt;color:var(--slate);margin-top:.4mm}
.flow .g2{display:grid;grid-template-columns:1fr 1fr;gap:4mm;align-items:start}
.flow .mo{display:grid;grid-template-columns:19mm 13mm 1fr;gap:1.6mm;font-size:8.8pt;line-height:1.38;padding:1.7mm 2.4mm;border-left:1.2mm solid var(--amber);background:#FBF6EA;margin-bottom:1.4mm;overflow-wrap:anywhere}
.flow .mo.hi{border-left-color:var(--teal);background:#EEF6F6}
.flow .mo time{color:var(--slate);font-weight:600}
.flow .mo b{font-weight:600}
.flow table.w{width:100%;border-collapse:collapse;font-size:8.4pt;line-height:1.34;table-layout:fixed}
.flow table.w th{font-size:7.4pt;text-align:left;color:var(--slate);font-weight:600;padding:1.4mm 2mm;border-bottom:1.3px solid var(--ink);background:var(--mist);vertical-align:bottom}
.flow table.w td{padding:1.4mm 2mm;border-bottom:1px solid var(--line);vertical-align:top;background:#fff;overflow-wrap:anywhere}
.flow table.w td:first-child{font-weight:600}
.flow table.w td.low{background:var(--amber-soft)}
.flow table.w .q0{color:var(--slate)}
.flow table.w .sm{color:var(--slate);font-size:7.6pt}
.flow table.w b{font-weight:600}
.flow table.w b.half{color:#8A5E10}
.flow table.w p{margin:0 0 .6mm}
.flow table.w p:last-child{margin:0}
.flow table.w tr.wk td{background:var(--teal-soft);font-family:Fraunces,Georgia,serif;font-weight:600;font-size:9.8pt;padding:1.6mm 2mm}
.flow table.w tr.wk span{font-family:Inter,"Segoe UI",Arial,sans-serif;font-weight:400;font-size:7.8pt;color:var(--slate);margin-left:2mm}
.flow .who2{color:#9A5527;font-weight:600}
.flow .mx{display:grid;grid-template-columns:32mm 1fr 15mm;gap:1mm 2mm;align-items:center;font-size:8pt;margin-top:1.4mm}
.flow .mxc{display:grid;gap:.8mm}
.flow .mxc i{height:3.9mm;border-radius:.8mm;background:var(--mist)}
.flow .mxc i.on{background:var(--teal)}
.flow .mxc i.warn{background:var(--amber)}
.flow .mxc span{font-size:6.6pt;color:var(--slate);text-align:center}
.flow .mx .cnt{color:var(--slate);text-align:right;font-size:7.6pt}
.flow .from{font-size:8.4pt;line-height:1.4;margin-top:1.6mm;overflow-wrap:anywhere}
.flow .froms{margin-top:2.6mm;padding-top:2.2mm;border-top:1px solid var(--line);font-size:8.6pt;line-height:1.4;display:grid;gap:1.4mm}
.flow .froms p{color:var(--slate);font-size:8.2pt}
.flow .froms p b{color:var(--ink);font-weight:600}
.flow .froms div{display:grid;grid-template-columns:32mm 1fr;gap:2mm;overflow-wrap:anywhere}
.flow .froms div b{font-weight:600}
.flow .froms div small{display:block;font-weight:400;font-size:7.6pt;color:var(--slate)}
.flow .pat{display:grid;grid-template-columns:repeat(4,1fr);gap:2.4mm}
.flow .pat div{background:var(--mist);border-radius:2mm;padding:2.2mm 3mm;font-size:8.4pt;line-height:1.38;overflow-wrap:anywhere}
.flow .pat b{display:block;font-weight:600;font-size:9pt}
.flow .pat em{font-style:normal;color:var(--slate);display:block;margin-bottom:.8mm;font-size:7.9pt}
.flow table.w .sm{font-weight:400}
.flow .cgrid{gap:3mm}
.flow .c{border-radius:2.4mm;padding:2.2mm 3.2mm 1.6mm;background:#fff}
.flow .c h3{font-size:8.6pt}
.flow .keyline{display:block;line-height:1.5}
.flow .keyline b{color:var(--ink);font-weight:600}
.flow .latest{padding:2.8mm 4mm;font-size:9pt}
.flow .xg{display:grid;gap:.6mm;align-items:center;font-size:8pt}
.flow .xg .nm{padding-right:1.6mm;line-height:1.25;overflow-wrap:anywhere}
.flow .xg .hd{text-align:center;color:var(--slate);font-size:6.2pt;line-height:1.15}
.flow .xg .hd.mon{font-weight:600;color:var(--ink)}
.flow .xg .cl{height:3.9mm;border-radius:.8mm}
.flow .xg .cl.d{background:var(--teal)}
.flow .xg .cl.m{border:.35mm solid #8C9AA8;background:#fff}
.flow .xg .cl.x{background:var(--mist);height:1.2mm;margin:0 .6mm}
.flow .fxsess{margin:0 0 2.4mm}
.flow .fxs-h{font-size:8.8pt}
.flow .fxs-h span{font-size:8pt}
.flow .fxt{font-size:8.2pt}
.flow .fxt tr:first-child th,.flow .fxt tr.sub th{text-transform:none;letter-spacing:0;font-size:7.6pt;background:var(--mist);color:var(--slate)}
`;
function trendMarks(n, x, H, labels) {
  const want = reading ? Math.min(n, 4) : n <= 8 ? n : 6, at = [];
  for (let k = 0; k < want; k++) at.push(Math.round(k * (n - 1) / Math.max(1, want - 1)));
  return [...new Set(at)].map((i) => `<text x="${x(i).toFixed(1)}" y="${H - 1.6}" font-size="${reading ? 3.7 : 2.9}" fill="${C.slate}" text-anchor="${n > 1 && i === 0 ? 'start' : n > 1 && i === n - 1 ? 'end' : 'middle'}">${esc(labels[i])}</text>`).join('');
}
function moodTrend(c, labels) {
  const n = labels.length, W = reading ? 104 : 186, H = 66, L = 8, B = 9, T = 3, pw = W - L - 3, ph = H - T - B, step = n > 1 ? pw / (n - 1) : pw;
  const pad = reading ? 3.5 : 0, x = (i) => L + 1 + (n > 1 ? pad + i * (pw - 1 - 2 * pad) / (n - 1) : pw / 2), y = (v) => T + ph * (1 - Math.max(0, Math.min(10, v)) / 10);
  const has = (a) => (a || []).some((v) => v != null), long = n > 21;
  const roll = (a) => (!long ? a : a.map((_, i) => { const l = a.slice(Math.max(0, i - 3), i + 4).filter((v) => v != null); return l.length ? l.reduce((t, v) => t + v, 0) / l.length : null; }));
  const path = (a) => { const cutAt = lineBreaks(a); let d = ''; a.forEach((v, i) => { if (v != null) d += (cutAt.has(i) || !d ? 'M' : 'L') + x(i).toFixed(1) + ' ' + y(v).toFixed(1); }); return d; };
  let s = `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" font-family="Inter,sans-serif" role="img" aria-label="Mood, with pain and sleep behind it">`;
  const hosp = (c.hospital || []).slice().sort((a, b) => a - b);
  for (let k = 0; k < hosp.length; k++) {
    let a = hosp[k], b = a; while (k + 1 < hosp.length && hosp[k + 1] === b + 1) { k++; b = hosp[k]; }
    s += `<rect x="${(x(a) - step / 2).toFixed(1)}" y="${T}" width="${((b - a + 1) * step).toFixed(1)}" height="${ph}" fill="#F8E1DE"/>`;
  }
  [0, 2, 4, 6, 8, 10].forEach((v) => { s += `<line x1="${L}" x2="${W - 2}" y1="${y(v).toFixed(1)}" y2="${y(v).toFixed(1)}" stroke="#E3E9EE" stroke-width=".25"/><text x="${L - 1.5}" y="${(y(v) + 1).toFixed(1)}" font-size="${reading ? 3.7 : 2.8}" fill="${C.slate}" text-anchor="end">${v}</text>`; });
  const bw = Math.min(step * 0.72, 5);
  (c.sleep || []).forEach((v, i) => { if (v != null) s += `<rect x="${(x(i) - bw / 2).toFixed(1)}" y="${y(v).toFixed(1)}" width="${bw.toFixed(1)}" height="${(y(0) - y(v)).toFixed(1)}" fill="#DCEBED"/>`; });
  if (has(c.pain)) s += `<path d="${path(roll(c.pain))}" fill="none" stroke="#C2703D" stroke-width=".7" stroke-dasharray="1.6 1.1" stroke-linejoin="round"/>` + (long ? '' : c.pain.map((v, i) => (v == null ? '' : `<circle cx="${x(i).toFixed(1)}" cy="${y(v).toFixed(1)}" r=".8" fill="#C2703D"/>`)).join(''));
  if (has(c.mood)) {
    const low = new Set(c.low || []), line = `<path d="${path(roll(c.mood))}" fill="none" stroke="${C.teal}" stroke-width="1.2" stroke-linejoin="round" stroke-linecap="round"/>`;
    const dots = c.mood.map((v, i) => (v == null ? '' : `<circle cx="${x(i).toFixed(1)}" cy="${y(v).toFixed(1)}" r="${long ? (n > 120 ? .7 : .9) : 1.4}" fill="${low.has(i) ? C.amber : long ? '#7FB6BA' : C.teal}"/>`)).join('');
    s += long ? dots + line : line + dots;
  }
  (c.sessions || []).forEach((i) => { s += `<path d="M${(x(i) - 1.5).toFixed(1)} ${(y(0) + 2.6).toFixed(1)}h3l-1.5-2.4z" fill="${C.ink}"/>`; });
  s += trendMarks(n, x, H, labels);
  if (!has(c.mood) && !has(c.pain)) s += `<text x="${W / 2}" y="${H / 2}" font-size="${reading ? 4.2 : 3.4}" fill="${C.slate}" text-anchor="middle">No mood scores in this period</text>`;
  return s + '</svg>';
}
function dayBars(o) {
  const D = o.days, n = D.length, W = reading ? 104 : 186, two = reading && n <= 7, H = reading ? Math.max(o.H, 46) + (two ? 4 : 0) : o.H, L = reading ? 11 : 10, T = reading ? 8 : 6, B = two ? 12 : 8, pw = W - L, ph = H - T - B, bw = Math.min(pw / Math.max(1, n) * 0.64, 12), few = n <= 21, said = (v) => String(o.fmt ? o.fmt(v) : v), broad = (v, f) => [...said(v)].reduce((t, c) => t + (/[,.]/.test(c) ? 0.3 : 0.62), 0) * f, wide = D.some((d) => String(o.get(d) == null ? '' : o.fmt ? o.fmt(o.get(d)) : o.get(d)).length > 4);
  const x = (i) => L + (i + 0.5) * pw / n, slot = pw / Math.max(1, n), room = D.every((d) => o.get(d) == null || broad(o.get(d), 3.7) + 0.6 < slot), y = (v) => T + ph * (1 - Math.min(v, o.max) / o.max);
  let s = `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" font-family="Inter,sans-serif" role="img" aria-label="${esc(o.label)}">`;
  [0, o.max / 2, o.max].forEach((v) => { s += `<line x1="${L}" x2="${W}" y1="${y(v).toFixed(1)}" y2="${y(v).toFixed(1)}" stroke="#E3E9EE" stroke-width=".25"/><text x="${L - 1.4}" y="${(y(v) + 1).toFixed(1)}" font-size="${reading ? 3.7 : 2.6}" fill="${C.slate}" text-anchor="end">${Math.round(v * 10) / 10}</text>`; });
  if (!D.some((d) => o.get(d) != null)) return s + `<text x="${W / 2}" y="${H / 2}" font-size="${reading ? 4.2 : 3.2}" fill="${C.slate}" text-anchor="middle">${esc(o.empty)}</text></svg>`;
  D.forEach((d, i) => {
    const v = o.get(d);
    if (v == null) { if (d.leftOut && o.mark) s += `<text x="${x(i).toFixed(1)}" y="${(y(0) - 1.6).toFixed(1)}" font-size="3.6" fill="${C.slate}" text-anchor="middle">?</text>`; return; }
    const tall = y(0) - y(v);
    s += `<rect x="${(x(i) - bw / 2).toFixed(1)}" y="${y(v).toFixed(1)}" width="${bw.toFixed(1)}" height="${tall.toFixed(1)}" rx=".7" fill="${o.color(v, d)}"/>`;
    if (o.hatch && o.hatch(d) && tall > 0) s += hatchLines(x(i) - bw / 2, y(v), bw, tall);
    if (reading) {
      const t = String(o.fmt ? o.fmt(v) : v);
      const over = y(v) - 1.4, near = o.line && over > y(o.line.v) - 1 && over - 3 < y(o.line.v) + 1;
      if (few && room) s += `<text x="${x(i).toFixed(1)}" y="${(near && tall > 6 ? y(v) + 4.6 : over).toFixed(1)}" font-size="3.7" font-weight="600" fill="${C.ink}" stroke="#fff" stroke-width="1" paint-order="stroke" text-anchor="middle">${esc(t)}</text>`;
    } else if (few) {
      const f = n > 14 ? 2.3 : wide && n > 10 ? 2.4 : 3, inside = tall > 6 && broad(v, f) < bw - 0.4, striped = o.hatch && o.hatch(d);
      s += `<text x="${x(i).toFixed(1)}" y="${(inside ? y(0) - 2 : y(v) - 1.2).toFixed(1)}" font-size="${f}" font-weight="600" fill="${inside && !striped ? '#fff' : C.ink}" ${!inside || striped ? 'stroke="#fff" stroke-width="1" paint-order="stroke"' : ''} text-anchor="middle">${esc(said(v))}</text>`;
    }
  });
  if (o.line) s += `<line x1="${L}" x2="${W}" y1="${y(o.line.v).toFixed(1)}" y2="${y(o.line.v).toFixed(1)}" stroke="${C.ink}" stroke-width=".4" stroke-dasharray="1.4 1"/><text x="${W}" y="${(y(o.line.v) - 1).toFixed(1)}" font-size="${reading ? 3.7 : 2.8}" font-weight="600" fill="${C.ink}" stroke="#fff" stroke-width="1" paint-order="stroke" text-anchor="end">${esc(o.line.t)}</text>`;
  if (o.ref) {
    let last = -1;
    D.forEach((d, i) => { const v = o.ref.get(d); if (v == null) return; last = i; s += `<line x1="${(L + i * pw / n).toFixed(1)}" x2="${(L + (i + 1) * pw / n).toFixed(1)}" y1="${y(v).toFixed(1)}" y2="${y(v).toFixed(1)}" stroke="${C.ink}" stroke-width=".4" stroke-dasharray="1.4 1"/>`; });
    if (last >= 0) s += `<text x="${W}" y="${(y(o.ref.get(D[last])) - 1).toFixed(1)}" font-size="${reading ? 3.7 : 2.8}" font-weight="600" fill="${C.ink}" stroke="#fff" stroke-width="1" paint-order="stroke" text-anchor="end">${esc(o.ref.t)}</text>`;
  }
  if (reading && few) {
    const gap = n > 14 ? 3 : 1, put = (i, at, t) => `<text x="${x(i).toFixed(1)}" y="${at}" font-size="3.7" fill="${C.slate}" text-anchor="middle">${esc(t)}</text>`;
    s += D.map((d, i) => (i % gap ? '' : two ? put(i, H - 6.4, String(d.dow).split(' ')[0]) + put(i, H - 2, d.num) : put(i, H - 2.2, d.num))).join('');
  } else s += few ? D.map((d, i) => `<text x="${x(i).toFixed(1)}" y="${H - 2.4}" font-size="${n > 14 ? 2.3 : 2.7}" fill="${C.slate}" text-anchor="middle">${esc(n > 14 ? d.num : d.dow)}</text>`).join('') : trendMarks(n, x, H, D.map((d) => d.label));
  return s + '</svg>';
}
function hourBars(h, span) {
  const W = reading ? 330 : 700, H = 118, L = reading ? 16 : 22, R = reading ? 324 : 690, T = 16, B = 84, max = Math.max(1, ...h), bw = (R - L) / 24;
  let s = `<svg viewBox="0 0 ${W} ${H}" class="hours" role="img" aria-label="When-needed doses by hour of the day, ${span} days added together">`;
  ['Night', 'Morning', 'Afternoon', 'Evening'].forEach((q, k) => {
    const x = L + k * 6 * bw;
    if (k % 2 === 0) s += `<rect x="${x}" y="${T - 6}" width="${6 * bw}" height="${B - T + 6}" fill="#EEF3F6"/>`;
    s += `<text x="${x + 3 * bw}" y="${H - 4}" text-anchor="middle" font-size="12" fill="#4B5B6B">${q}</text>`;
    s += `<text x="${x}" y="${B + 13}" text-anchor="middle" font-size="10.5" fill="#4B5B6B">${String(k * 6).padStart(2, '0')}:00</text>`;
  });
  s += `<text x="${R}" y="${B + 13}" text-anchor="end" font-size="10.5" fill="#4B5B6B">24:00</text>`;
  s += `<line x1="${L}" y1="${B}" x2="${R}" y2="${B}" stroke="#D5DEE5"/>`;
  h.forEach((n, i) => {
    if (!n) return;
    const bh = (B - T) * n / max, x = L + i * bw + 2;
    s += `<rect x="${x.toFixed(1)}" y="${(B - bh).toFixed(1)}" width="${(bw - 4).toFixed(1)}" height="${bh.toFixed(1)}" rx="1.5" fill="#C2703D"/>`;
    s += `<text x="${(x + (bw - 4) / 2).toFixed(1)}" y="${(B - bh - 2).toFixed(1)}" text-anchor="middle" font-size="11" font-weight="600" fill="#17263A">${n}</text>`;
  });
  return s + '</svg>';
}
const pointHtml = (x) => `<li>${x.head ? `<b>${esc(x.head)}${/[.?!:]$/.test(x.head) ? '' : '.'}</b> ` : ''}${esc(x.text)}</li>`;
const FLOW_BLOCKS = {
  charts: (b) => `<div class="sect">${b.title ? `<h2 class="sec">${esc(b.title)}${b.note ? ` <small>${esc(b.note)}</small>` : ''}</h2>` : ''}<div class="cgrid">${b.charts.map((c) => `<div class="c"><div class="h"><h3>${esc(c.title)}</h3><span class="stat ${esc(c.tone || '')}">${esc(c.stat)}</span></div>${renderChart(c, b.labels)}${chartLegend(c)}</div>`).join('')}</div>${b.key ? `<div class="lg keyline">${b.key}</div>` : ''}</div>`,
  hours: (b) => `<div class="box"><h3>${esc(b.title)} <small>${esc(b.note)}</small></h3>${b.any ? hourBars(b.hourly, b.span) : ''}<ul class="pts" style="margin-top:1.6mm;font-size:8.8pt">${b.lines.map(pointHtml).join('')}</ul></div>`,
  xgrid: (b) => `<div class="box"><h3>Day by day <small>${esc(b.G.range)}. Each square is a day</small></h3><div class="xg" style="grid-template-columns:${reading ? '' : '34mm '}repeat(${b.G.head.length},minmax(0,1fr))" role="img" aria-label="Which exercises were done each day, ${esc(b.G.range)}">${reading ? '' : '<span></span>'}${b.G.head.map((d, k) => `<span class="hd${d.mon ? ' mon' : ''}">${reading && b.G.head.length > 14 && !d.mon && k ? '' : `${esc(d.dow)}<br>${esc(d.n)}`}</span>`).join('')}${b.G.rows.map((r) => `<span class="nm">${esc(r.name)}</span>${r.cells.map((c) => `<span class="cl ${c}"></span>`).join('')}`).join('')}</div><div class="lg"><span><i class="sq" style="background:${C.teal}"></i>Done</span><span><i class="sq" style="border:.35mm solid #8C9AA8;background:#fff"></i>Due, not ticked</span><span><i style="background:#EEF3F6"></i>Not due that day</span></div></div>`,
  latest: (b) => latestHtml(b.L, ''),
  say: (b) => `<div class="sayline">${esc(b.a)}<b>${esc(b.b)}</b>${esc(b.c)}</div>`,
  tiles: (b) => `<div class="tiles">${b.tiles.map(tileHtml).join('')}</div>`,
  points: (b) => `<div class="sect"><h2 class="sec">${esc(b.title)} <small>${esc(b.note)}</small></h2><ul class="pts">${b.points.map(pointHtml).join('')}</ul></div>`,
  mood: (b) => {
    const c = b.chart, long = b.labels.length > 21, any = (a) => (a || []).some((v) => v != null);
    const key = [any(c.mood) ? `<span><i style="background:${C.teal}"></i>${long ? 'Mood, 7-day average' : "Mood, the day's average"}</span>` : '',
      long && any(c.mood) ? '<span><i class="dot" style="background:#7FB6BA"></i>Each day\'s mood</span>' : '',
      (c.low || []).length ? `<span><i class="dot" style="background:${C.amber}"></i>A score of 4 or under that day</span>` : '',
      any(c.pain) ? `<span><i style="background:#C2703D"></i>${long ? 'Worst pain, 7-day average' : 'Worst pain'}</span>` : '',
      any(c.sleep) ? `<span><i class="sq" style="background:#DCEBED"></i>Hours asleep${c.sleep.some((v) => v > 10) ? ' (over 10 drawn at 10)' : ''}</span>` : '',
      (c.sessions || []).length ? '<span><i class="tri"></i>Treatment</span>' : '', (c.hospital || []).length ? '<span><i class="sq" style="background:#F8E1DE"></i>In hospital</span>' : ''].join('');
    return `<div class="box"><h3>${esc(b.title)} <small>Pain and sleep behind it</small></h3>${moodTrend(c, b.labels)}<div class="lg">${key}</div></div>`;
  },
  bars: (b) => `<div class="box"><h3>${esc(b.title)} <small>${esc(b.note || '')}</small></h3>${dayBars(b)}${b.from ? `<p class="from">${esc(b.from)} Shares are estimates.</p>` : ''}</div>`,
  usual: (b) => `<div class="sect"><h2 class="sec">A usual day <small>What was logged most often</small></h2><div class="pat">${b.meals.map((m) => `<div><b>${esc(m.name)}</b><em>${esc(m.on)}</em>${esc(m.what)}</div>`).join('')}</div></div>`,
  groups: (b) => {
    const cols = `grid-template-columns:repeat(${b.days.length},minmax(0,1fr))`;
    const heads = `<div class="mxc" style="${cols}">${b.days.map((d, k) => `<span>${reading && b.days.length > 14 && k % 3 ? '' : esc(d)}</span>`).join('')}</div>`;
    return `<div class="box"><h3>Food groups, day by day <small>${esc(b.span)}. Filled in: eaten that day</small></h3><div class="mx">${reading ? '' : `<div></div>${heads}<div></div>`}${b.rows.map((r) => { const cells = `<div class="mxc" style="${cols}">${r.s.split('').map((c) => `<i class="${c === '1' ? (r.g === 'good' ? 'on' : 'warn') : ''}"></i>`).join('')}</div>`, cnt = `<div class="cnt">${r.s.split('').filter((c) => c === '1').length} of ${b.ate || r.s.length}</div>`; return `<div>${esc(r.n)}</div>` + (reading ? cnt + cells : cells + cnt); }).join('')}${reading ? heads : ''}</div>${(b.from || []).length ? `<div class="froms"><p><b>Where the ambers come from.</b> Amber only marks a day with a food high in it, whatever the food was. It is something to talk through with the dietitian, not a right or wrong.${b.from.some((f) => f.share) ? ' Shares are estimates for those days.' : ''}</p>${b.from.map((f) => `<div><b>${esc(f.b)}<small>${esc(f.days)}</small></b><span>${esc(f.x)}</span></div>`).join('')}</div>` : ''}</div>`;
  },
  weight: (b) => `<div class="box"><h3>Weight <small>${esc(b.note)}</small></h3>${reading ? `<div class="wl">${b.list.map((w) => `<div><span>${esc(w.when)}</span><b>${esc(w.v)}</b></div>`).join('')}</div></div>` : `<table class="w"><tr>${b.list.map((w) => `<th>${esc(w.when)}</th>`).join('')}</tr><tr>${b.list.map((w) => `<td>${esc(w.v)}</td>`).join('')}</tr></table></div>`}`
};
const partHtml = (p) => `${p.b ? `<b${p.who ? ' class="who2"' : ''}>${esc(p.b)}</b> ` : ''}${p.x ? (p.q ? '“' + esc(p.x) + '”' : esc(p.x)) : ''}${p.sm ? ` <span class="sm">${esc(p.sm)}</span>` : ''}`;
export function flowReportHtml(M) {
  const total = M.pages.length, seen = new Set();
  let grp = null;
  const cellHtml = (c) => (c == null || typeof c !== 'object' ? esc(c == null ? '' : c) : Array.isArray(c.inl) ? c.inl.map((p) => esc(p.x) + (p.some ? ` <b class="half">${esc(p.some)}</b>` : '')).join(' ') : Array.isArray(c.parts) ? c.parts.map((p) => `<p>${partHtml(p)}</p>`).join('') : esc(c.x));
  const pages = M.pages.map((idx, p) => {
    let html = '', open = null, end = '';
    const close = () => { if (open) { html += end; open = null; } };
    idx.forEach((i) => {
      const it = M.items[i];
      if (it.k) { close(); html += `<div data-i="${i}">${FLOW_BLOCKS[it.k](it)}</div>`; return; }
      const S = M.secs[it.s], fresh = open !== it.s;
      if (open !== it.s) {
        close();
        const more = seen.has(it.s) ? ', continued' : '';
        seen.add(it.s); open = it.s;
        const heads = S.two ? `<div class="g2">${S.two.map((t) => `<h2 class="sec">${t ? esc(t + more) : ''}</h2>`).join('')}</div>` : `<h2 class="sec">${esc(S.title + more)}${S.note && !more ? ` <small>${esc(S.note)}</small>` : ''}</h2>`;
        html += `<div class="sect">${heads}`;
        if (S.head) { html += `<table class="w"><colgroup>${S.cols.map((w) => `<col${w ? ` style="width:${w}"` : ''}>`).join('')}</colgroup><thead><tr>${S.head.map((t) => `<th>${esc(t)}</th>`).join('')}</tr></thead><tbody>`; end = '</tbody></table></div>'; }
        else end = '</div>';
      }
      if (it.t === 'grp') grp = it;
      else if (fresh && grp && grp.s === it.s && seen.has(it.s) && S.head) html += `<tr class="wk"><td colspan="${S.head.length}">${esc(grp.title)}, continued</td></tr>`;
      if (S.head) {
        html += it.t === 'grp' ? `<tr class="wk" data-i="${i}"><td colspan="${S.head.length}">${esc(it.title)}${it.sub ? `<span>${esc(it.sub)}</span>` : ''}</td></tr>`
          : it.none ? `<tr data-i="${i}"><td>${esc(it.cells[0])}</td><td colspan="${S.head.length - 1}" class="q0">${esc(it.none)}</td></tr>`
          : `<tr data-i="${i}">${it.cells.map((c) => `<td${c && c.c ? ` class="${esc(c.c)}"` : ''}>${cellHtml(c)}</td>`).join('')}</tr>`;
      } else if (it.q) html += `<div class="qa" data-i="${i}">${esc(it.q)}<span>${esc(it.by)}</span></div>`;
      else if (it.li) html += `<ul class="pts" data-i="${i}" style="margin-bottom:1.6mm"><li>${partHtml(it.li)}</li></ul>`;
      else if (it.fx) html += fxHtml(it.fx, i);
      else if (it.mo) html += `<div class="g2" data-i="${i}">${it.mo.map((m, k) => (m ? `<div class="mo${k ? ' hi' : ''}"><time>${esc(m.when)}</time><b>${esc(m.v)}/10</b><span>“${esc(m.text)}”</span></div>` : '<div></div>')).join('')}</div>`;
      else if (it.duo) html += `<div class="g2" data-i="${i}" style="margin-bottom:1.6mm">${it.duo.map((x) => (x ? `<ul class="pts"><li>${partHtml(x)}</li></ul>` : '<div></div>')).join('')}</div>`;
      else if (it.pair) html += `<div class="g2" data-i="${i}" style="margin-bottom:1.6mm">${it.pair.map((x) => (x ? `<ul class="pts">${pointHtml(x)}</ul>` : '<div></div>')).join('')}</div>`;
    });
    close();
    const first = p === 0
      ? `<div class="masthead"><div><div class="titlerow"><h1>${esc(M.title)}</h1></div><div class="sub">${esc(M.sub)}</div></div><div class="who"><strong>${esc(M.patient)}</strong>Period: ${esc(M.period)}<br>Prepared: ${esc(M.prepared)}${BY_HAND}</div></div>${partlyHtml(M)}`
      : `<div class="runner"><h2>${esc(M.title)}${M.mode === 'full' ? ', full report' : ''}</h2><span>${esc(M.patient)} · ${esc(M.period)}</span></div>`;
    return `<section class="page flow" id="page${p + 1}">${first}<div class="b">${html}</div><div class="foot"><span>${esc(M.foot)}</span>${madeBy(p + 1, total)}</div></section>`;
  }).join('\n');
  return `<!doctype html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="script-src 'none'; object-src 'none'; base-uri 'none'">
<title>${esc(M.docTitle)}</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,600&family=Inter:wght@400;500;600&display=swap" rel="stylesheet">
<style>${CSS}${FLOW_CSS}</style>
</head>
<body>
${pages}
</body>
</html>`;
}
export function fitFlowReport(frame, M, opts = {}) { return paginate(frame, M, flowReportHtml, opts); }


const SUM_CSS = `
.sbody{flex:1;display:flex;flex-direction:column;gap:2.6mm;min-height:0}
.sbody h2{font-size:12.5pt;margin:2.2mm 0 0;padding-bottom:1mm;border-bottom:1.3px solid var(--ink)}
.sbody h2 small{font-family:Inter,sans-serif;font-weight:400;font-size:8pt;color:var(--slate);margin-left:2mm}
.sbody .tiles{grid-template-columns:repeat(4,1fr)}
.sp{font-size:9pt;line-height:1.4}
.sp b{font-weight:600}
.sp.none{color:var(--slate)}
.mtab{width:100%;border-collapse:collapse;table-layout:fixed}
.mtab th{font-size:6.6pt;text-transform:uppercase;letter-spacing:.08em;color:var(--slate);text-align:left;font-weight:600;padding:1mm 2mm;border-bottom:1px solid var(--line)}
.mtab td{padding:1.5mm 2mm;border-bottom:1px solid var(--line);vertical-align:top;font-size:9pt;line-height:1.32;overflow-wrap:anywhere}
.mtab td:first-child,.mtab th:first-child{padding-left:0}
.mtab col.c1{width:38%}.mtab col.c2{width:27%}.mtab col.c3{width:35%}
.snote{display:grid;grid-template-columns:24mm 1fr;gap:2mm;font-size:9pt;line-height:1.38;padding-bottom:1.6mm;border-bottom:1px solid var(--line)}
.snote time{color:var(--slate);font-variant-numeric:tabular-nums}
.snote b{font-weight:600}
.sq{font-size:9pt;line-height:1.38;padding:2mm 3mm;background:var(--mist);border-radius:2mm}
.sq b{font-weight:600}.sq span{display:block;color:var(--slate);font-size:8pt;margin-top:.6mm}
.send{background:var(--amber-soft);border-radius:2.4mm;padding:2.4mm 3.4mm;font-size:8.6pt;margin-top:1mm}
.gp .sbody h2{font-size:14pt;border:0;padding:0;margin:1mm 0 0}
.gp .send{background:none;color:var(--slate);padding:0;font-size:8pt}
.gq{display:grid;grid-template-columns:9mm 1fr;gap:3mm;padding:3mm 4mm;border-left:1.4mm solid var(--teal);background:var(--teal-soft);border-radius:0 2mm 2mm 0;overflow-wrap:anywhere}
.gq>i{font:600 17pt/1 Fraunces,Georgia,serif;color:var(--teal-ink)}
.gq h3{font-size:11.5pt;line-height:1.3}
.gq p{font-size:9pt;margin-top:1.2mm;line-height:1.4}
.gq p b{font-weight:600;color:var(--teal-ink)}
.gq small{display:block;font-size:8pt;color:var(--slate);margin-top:.8mm}
.gt{width:100%;border-collapse:collapse;table-layout:fixed}
.gt th{font-size:7.6pt;font-weight:600;color:var(--slate);text-align:left;padding:1mm 2mm;border-bottom:1.2px solid var(--ink)}
.gt td{font-size:9pt;padding:1.7mm 2mm;border-bottom:1px solid var(--line);vertical-align:top;line-height:1.35;overflow-wrap:anywhere}
.gt td:first-child,.gt th:first-child{padding-left:0;width:46mm;font-weight:600}
.gt th:last-child{width:42mm}
.gt tr.w{background:var(--amber-soft)}
.gt tr.w td:first-child{padding-left:2mm}
`;
export function summaryReportHtml(G) {
  const total = G.pages.length;
  const pages = G.pages.map((idx, p) => {
    let html = '', table = '';
    const close = () => { if (table) { html += '</tbody></table>'; table = ''; } };
    idx.forEach((i) => {
      const it = G.items[i];
      if (it.t !== 'mrow' && !(it.t === 'trow' && table === it.kind)) close();
      if (it.t === 'sec') html += `<h2 data-i="${i}">${esc(it.title)}${it.note ? ` <small>${esc(it.note)}</small>` : ''}</h2>`;
      else if (it.t === 'tiles') html += `<div class="tiles" data-i="${i}">${it.tiles.map(tileHtml).join('')}</div>`;
      else if (it.t === 'mrow') {
        if (!table) { html += `<table class="mtab"><colgroup><col class="c1"><col class="c2"><col class="c3"></colgroup><thead><tr><th>Medicine</th><th>Dose</th><th>How often</th></tr></thead><tbody>`; table = 'list'; }
        html += `<tr data-i="${i}"><td><b>${esc(it.name)}</b></td><td>${esc(it.dose || '')}</td><td>${esc(it.often || '')}</td></tr>`;
      } else if (it.t === 'trow') {
        if (!table) { html += `<table class="gt"><thead><tr><th>${it.kind === 'm' ? 'Medicine' : 'What'}</th><th>${it.kind === 'm' ? 'What changed' : 'What was logged'}</th><th>When</th></tr></thead><tbody>`; table = it.kind; }
        html += `<tr${it.warn ? ' class="w"' : ''} data-i="${i}"><td>${esc(it.a)}</td><td>${esc(it.b)}</td><td>${esc(it.c)}</td></tr>`;
      } else if (it.t === 'gq') html += `<div class="gq" data-i="${i}"><i>${it.n}</i><div><h3>${esc(it.text)}</h3>${it.fact ? `<p><b>From the record:</b> ${esc(it.fact)}</p>` : ''}${it.by ? `<small>${esc(it.by)}</small>` : ''}</div></div>`;
      else if (it.t === 'p') html += `<p class="sp${it.none ? ' none' : ''}" data-i="${i}">${it.label ? `<b>${esc(it.label)}</b> ` : ''}${esc(it.text)}</p>`;
      else if (it.t === 'note') html += `<div class="snote" data-i="${i}"><time>${esc(it.when)}</time><div>${it.who ? `<b>${esc(it.who)} wrote</b> ` : ''}“${esc(it.words)}”</div></div>`;
      else if (it.t === 'q') html += `<div class="sq" data-i="${i}"><b>${esc(it.text)}</b><span>${esc(it.by)}</span></div>`;
      else if (it.t === 'end') html += `<p class="send" data-i="${i}">${esc(it.text)}</p>`;
    });
    close();
    const top = p === 0
      ? `<div class="masthead"><div><div class="titlerow"><h1>${esc(G.title)}</h1><span class="madeby">Created with <b>My Medical Daybook</b></span></div><div class="sub">${esc(G.sub)}</div></div><div class="who"><strong>${esc(G.patient)}</strong>Period: ${esc(G.period)}<br>Prepared: ${esc(G.prepared)}${BY_HAND}</div></div>${partlyHtml(G)}`
      : `<div class="runner"><h2>${esc(G.title)}</h2><span>${esc(G.patient)} · ${esc(G.period)}</span></div>`;
    return `<section class="page" id="page${p + 1}">${top}<div class="sbody">${html}</div><div class="foot"><span>My own record, kept in Daybook. Not medical advice.</span>${madeBy(p + 1, total)}</div></section>`;
  }).join('\n');
  return `<!doctype html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="script-src 'none'; object-src 'none'; base-uri 'none'">
<title>${esc(G.title)}, ${esc(G.patient)}</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,600&family=Inter:wght@400;500;600&display=swap" rel="stylesheet">
<style>${CSS}${SUM_CSS}</style>
</head>
<body class="summary${G.gp ? ' gp' : ''}">
${pages}
</body>
</html>`;
}
export function fitSummaryReport(frame, G, opts = {}) {
  return paginate(frame, G, summaryReportHtml, opts);
}

const READ_CSS = `
html{font-size:calc(16px * var(--rs,1))}
html,body{background:#fff}
body{font-size:1.0625rem;line-height:1.5;padding:0 0 24px}
.page,.page:not(.page ~ .page){width:auto;height:auto;margin:0;padding:18px 16px 8px;gap:22px;overflow:visible;box-shadow:none;background:#fff}
.flow .b,.mbody,.sbody{gap:26px}
.masthead{display:block;padding-bottom:14px}
.masthead h1{font-size:1.875rem}
.masthead .sub{font-size:0.9375rem;margin-top:6px}
.who{text-align:left;font-size:0.9375rem;margin-top:12px}.who .byhand{display:none}.who strong{font-size:1.1875rem}
h2.sec,.sbody h2,.gp .sbody h2,.msec h2{font-size:1.4375rem;line-height:1.25;display:block;margin-bottom:10px}
h2.sec small,.flow h2.sec small,.sbody h2 small{display:block;font-size:0.9062rem;line-height:1.4;margin:4px 0 0}
.tiles,.sbody .tiles{grid-template-columns:repeat(auto-fit,minmax(min(100%,8.25rem),1fr));gap:10px}.tile{min-width:0;overflow-wrap:anywhere}
.tile,.flow .tiles .tile{min-height:0;padding:12px 14px;border-radius:10px;border-top-width:4px}
.tile .k,.flow .tile .k,.tile .n,.flow .tile .n{font-size:0.9062rem;line-height:1.35}
.tile .v{font-size:1.6875rem;margin:5px 0}.tile .v em{font-size:0.9375rem;margin-left:0.3rem}
.cgrid,.flow .g2,.flow .pat{grid-template-columns:1fr;gap:12px}
.flow .g2>div:empty,.flow .g2>h2:empty{display:none}
.flow .g2 .pts{font-size:1.0625rem}
.flow .box,.c,.flow .c{border-radius:12px;padding:14px}
.flow .box h3,.c h3,.flow .c h3{font-size:1.0625rem;display:block;line-height:1.35;margin-bottom:8px}
.flow .box h3 small{display:block;font-size:0.9062rem}
.c .h{flex-wrap:wrap;gap:6px 10px;margin-bottom:6px}.c .h h3,.flow .c .h h3{margin:0;min-width:0;overflow-wrap:anywhere}.c .stat{min-width:0;font-size:0.875rem;padding:3px 10px;white-space:normal;text-align:left;border-radius:14px}
.c .blegend,.flow .lg{font-size:0.875rem;gap:6px 14px;margin-top:8px}
.flow .pts{font-size:1.0625rem!important;line-height:1.5;gap:10px}.flow .pts li{padding-left:18px}
.flow .pts li::before{top:9px;width:8px;height:8px}
.flow .pts .sm,.flow table.w .sm,.mtable .sm{font-size:0.9062rem}
.partly,.flow .sayline,.flow .qa,.flow .latest{font-size:1.0625rem;padding:12px 14px;border-radius:10px}
.flow .qa span{font-size:0.9062rem}
.latest{display:block}.latest .when{width:auto;font-size:0.9375rem;margin-bottom:4px}
.latest b{font-size:1.1875rem}.latest .who,.latest .near{font-size:0.9062rem}
.flow .mo{grid-template-columns:auto 1fr;font-size:1rem;padding:10px 12px;gap:4px 12px;margin-bottom:10px}.flow .mo span{grid-column:1/-1}
.flow .pat div{font-size:1rem;padding:12px 14px;border-radius:10px}.flow .pat b{font-size:1.125rem}.flow .pat em{font-size:0.9062rem}
.flow .mxc i{height:20px;border-radius:4px}
.flow .from,.flow .froms,.flow .froms p{font-size:0.9688rem}.flow .froms{gap:12px;margin-top:14px;padding-top:12px}.flow .froms div{display:block}.flow .froms div small{font-size:0.875rem}
.foot{display:block;font-size:0.875rem;padding-top:12px}.foot .made{display:none}.madeby{font-size:0.875rem}
table.w,.mtable,.ltable,.gt,.mtab{border:0}
table,thead,tbody,tr,td,th{display:block;width:auto!important}
colgroup,thead{display:none}
table tbody tr{padding:12px 0;border-bottom:1px solid var(--line);background:none!important}table tbody tr:last-child{border-bottom:0}
.flow table.w td,.mtable td,.ltable td,.gt td,.mtab td{padding:3px 0!important;border:0;font-size:1.0625rem;line-height:1.45;background:none}
.flow table.w td.low{background:none}.flow table.w td.low .in{background:var(--amber-soft);border-radius:6px;padding:1px 8px;flex:0 1 auto}
.ltable.hosp td{background:none}
td.rl{display:flex;flex-wrap:wrap;gap:2px 10px}td.rl>.l{flex:0 1 7em}td.rl>.in{flex:1 1 9em}
td.rl>.l{color:var(--slate);font-size:0.9062rem;font-weight:400;padding-top:2px}
td.gone{display:none}
.in{min-width:0;overflow-wrap:anywhere}
.flow table.w tr td:first-child,.mtable tr td:first-child,.ltable tr td:first-child,.gt tr td:first-child,.mtab tr td:first-child{font-weight:600;font-size:1.125rem}
.flow table.w tr.wk,.mtable tr.grp{background:var(--teal-soft)!important;border:0;border-radius:10px;padding:10px 14px;margin-top:16px}
.flow table.w tr.wk td,.mtable tr.grp td{background:none;font-size:1.125rem;padding:0!important}
.flow table.w tr.wk span{display:block;margin:2px 0 0;font-size:0.9062rem}
.mtable tr.grp b{display:block;font-size:1.125rem;margin:0}.mtable tr.grp td{font-weight:400!important;font-size:0.9062rem!important}
.gt tr.w td:first-child{border-left:5px solid var(--amber);padding-left:10px!important}
.mpill{font-size:0.8438rem;padding:3px 10px;border-radius:12px}.mtable .also{font-size:0.9062rem;padding:3px 10px;border-radius:8px}
.mbar{height:6px;border-radius:3px;margin:6px 0}
.lbody{gap:26px}.lead,.lnote,.lnone,.mnone,.sp,.send,.gp .send{font-size:1rem;line-height:1.5}
.lnote,.send{padding:12px 14px;border-radius:10px}.gp .send{padding:0}
.lsec h2{font-size:1.4375rem;margin-bottom:10px}.lsec h2 small{display:block;font-size:0.9062rem;margin:4px 0 0}
.sbody h2,.gp .sbody h2{padding-bottom:8px;margin:10px 0 0}
.snote{display:block;font-size:1.0625rem;line-height:1.5;padding-bottom:12px}.snote time{display:block;font-size:0.9375rem}
.sq{font-size:1.0625rem;padding:12px 14px;border-radius:10px}.sq span{font-size:0.9062rem}
.gq{grid-template-columns:auto 1fr;gap:12px;padding:14px;border-left-width:5px;border-radius:0 10px 10px 0}
.gq>i{font-size:1.6875rem}.gq h3{font-size:1.125rem}.gq p{font-size:1rem;line-height:1.5;margin-top:6px}.gq small{font-size:0.9062rem;margin-top:4px}
.sw{overflow-x:auto;-webkit-overflow-scrolling:touch}.sw svg{width:max(100%,calc(100% * var(--rs,1) / 1.2))!important;max-width:none}
.wl{font-size:1.0625rem}.wl div{display:flex;justify-content:space-between;gap:12px;padding:9px 0;border-bottom:1px solid var(--line)}.wl div:last-child{border:0}.wl span{color:var(--slate)}
.fxr{padding:10px 0;border-bottom:1px solid var(--line);font-size:1.0625rem}.fxr b{display:block;font-weight:600;margin-bottom:6px}
.fxr div{display:flex;flex-wrap:wrap;gap:6px}.fxr i{font-style:normal;font-size:0.9375rem;line-height:1.35;padding:5px 10px;border-radius:8px;background:var(--mist)}
.fxr i small{display:block;font-size:0.8438rem;color:var(--slate)}.fxr i.mild{background:#FBF3DC}.fxr i.mod{background:#F6DFA8}.fxr i.mod small{color:#4A5866}.fxr i.sev{background:var(--red-soft);color:#8E2A22}.fxr i.sev small{color:#8E2A22}
.fxs-h,.flow .fxs-h{display:block;font-size:1.125rem;margin-bottom:4px}.fxs-h span,.flow .fxs-h span{display:block;font-size:0.9062rem}
.fxsub{font-size:0.9062rem;color:var(--slate);font-weight:600;padding-top:14px}
.flow .fxsess{margin:0 0 20px}
.flow .xg{gap:4px 2px;font-size:1rem}.flow .xg .nm{grid-column:1/-1;padding:10px 0 2px}.flow .xg .hd{font-size:0.8125rem}.flow .xg .cl{height:20px;border-radius:4px}.flow .xg .cl.x{height:5px;margin:0}.flow .xg .cl.m{border-width:2px}
.flow .mx{grid-template-columns:minmax(0,1fr) auto;font-size:0.9688rem;gap:4px 8px}.flow .mx .mxc{grid-column:1/-1;gap:3px;margin-bottom:10px}.flow .mxc span{font-size:0.8125rem}.flow .mx .cnt{font-size:0.9062rem}
.flow .keyline{display:block;line-height:1.6}
.side+.side{margin-top:26px}.side .pts{margin-bottom:10px}
.partgap{border-top:6px solid var(--mist);margin-top:18px}
@media (min-width:700px){.page,.page:not(.page ~ .page){max-width:760px;margin:0 auto}.tiles,.sbody .tiles{grid-template-columns:repeat(auto-fit,minmax(min(100%,10rem),1fr))}.box svg,.c svg{display:block;max-width:560px;margin-left:auto;margin-right:auto}}
`;
function joined(htmls) {
  const docs = htmls.map((x) => new DOMParser().parseFromString(x, 'text/html')), doc = docs[0], seen = new Set();
  docs.forEach((d, k) => {
    d.querySelectorAll('style').forEach((st) => { if (seen.has(st.textContent)) { if (!k) st.remove(); return; } seen.add(st.textContent); if (k) doc.head.append(st); });
    if (k) doc.body.append(...d.body.childNodes);
  });
  return doc;
}
const whole = (doc) => '<!doctype html>\n' + doc.documentElement.outerHTML;
export function pagesHtml(list) {
  return list.length === 1 ? list[0].html(list[0].R) : whole(joined(list.map((x) => x.html(x.R))));
}
export function readHtml(list) {
  let doc;
  reading = true;
  try { doc = joined(list.map((x) => x.html({ ...x.R, pages: [x.R.items.map((_, i) => i)] }))); } finally { reading = false; }
  doc.querySelectorAll('table').forEach((t) => {
    const heads = [...t.querySelectorAll('thead th')].map((x) => x.textContent.trim());
    t.querySelectorAll('tbody tr').forEach((r) => [...r.children].forEach((c, i) => {
      if (!i || c.colSpan > 1) return;
      if (!c.textContent.trim()) { c.className = 'gone'; return; }
      const into = doc.createElement('div'); into.className = 'in'; into.append(...c.childNodes); c.append(into);
      if (heads.length > 2 && heads[i]) { const l = doc.createElement('span'); l.className = 'l'; l.textContent = heads[i]; c.prepend(l); c.classList.add('rl'); }
    }));
  });
  doc.querySelectorAll('.latest .when br').forEach((b) => b.replaceWith(', '));
  doc.querySelectorAll('.sect').forEach((sect) => {
    const top = sect.querySelector(':scope > .g2 > h2');
    if (!top) return;
    const rows = [...sect.querySelectorAll(':scope > .g2')], sides = [0, 1].map((k) => rows.map((r) => r.children[k]).filter((x) => x && x.textContent.trim()));
    sect.replaceChildren(...sides.filter((l) => l.length > 1 || (l[0] && l[0].tagName !== 'H2')).map((l) => { const d = doc.createElement('div'); d.className = 'side'; d.append(...l); return d; }));
  });
  doc.querySelectorAll('.box > svg, .c > svg').forEach((v) => { const w = doc.createElement('div'); w.className = 'sw'; v.replaceWith(w); w.append(v); });
  doc.querySelectorAll('.page ~ .page').forEach((p) => p.classList.add('partgap'));
  const st = doc.createElement('style'); st.textContent = READ_CSS; doc.head.append(st);
  const vp = doc.createElement('meta'); vp.name = 'viewport'; vp.content = 'width=device-width, initial-scale=1'; doc.head.prepend(vp);
  return whole(doc);
}
