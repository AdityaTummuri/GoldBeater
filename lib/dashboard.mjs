// Dashboard renderer. Takes finished numbers, or a CSV file it reads and sums itself.
import { esc, json, shell } from './page.mjs';
import { canvas, runtime, seedOf } from './art.mjs';
import { workLook } from './looks.mjs';
import { mix, rgb, ensure } from './color.mjs';
import { num } from './text.mjs';


export function parseCsv(t) {
  const rows = [[]]; let q = false, v = '';
  const d = (t.split('\n')[0].match(/;/g) || []).length > (t.split('\n')[0].match(/,/g) || []).length ? ';' : ',';
  for (let i = 0; i < t.length; i++) { const c = t[i]; if (q) { if (c === '"') { if (t[i + 1] === '"') { v += '"'; i++; } else q = false; } else v += c; } else if (c === '"' && v === '') q = true; else if (c === d) { rows.at(-1).push(v); v = ''; } else if (c === '\n') { rows.at(-1).push(v.replace(/\r$/, '')); v = ''; rows.push([]); } else v += c; }
  if (v || rows.at(-1).length) rows.at(-1).push(v);
  const [head, ...body] = rows.filter((r) => r.some((x) => x.trim())); if (!head) return [];
  return body.map((r) => Object.fromEntries(head.map((h, i) => [h.replace(/^\uFEFF/, '').trim(), (r[i] ?? '').trim()])));
}
const MON = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');
const find = (cols, want) => cols.find((c) => c === want) || cols.find((c) => c.toLowerCase() === String(want).toLowerCase());

// {csv, date, value, group, unit, label} -> finished content. No arithmetic is left to the model.
export function fromCsv(c, text) {
  const rows = parseCsv(text), cols = Object.keys(rows[0] || {});
  if (!rows.length) throw new Error(`"${c.csv}" has no rows.`);
  const isDate = (k) => rows.slice(0, 20).every((r) => /^\d{4}-\d{2}/.test(r[k])), isNum = (k) => rows.slice(0, 20).every((r) => r[k] !== '' && Number.isFinite(parseFloat(r[k].replace(/[^0-9.-]/g, ''))) && !/[a-z]{2}/i.test(r[k]));
  const need = (k, test, what) => { const f = c[k] ? find(cols, c[k]) : cols.find(test); if (!f && c[k]) throw new Error(`No column "${c[k]}". Columns: ${cols.join(', ')}.`); if (!f && what) throw new Error(`Say which column is the ${what}. Columns: ${cols.join(', ')}.`); return f; };
  const D = need('date', isDate, 'date (YYYY-MM-DD)'), V = need('value', (k) => k !== D && isNum(k), 'number'), G = need('group', (k) => k !== D && !isNum(k) && new Set(rows.map((r) => r[k])).size <= 24);
  const days = [...new Set(rows.map((r) => r[D].slice(0, 10)))].sort(), span = (new Date(days.at(-1)) - new Date(days[0])) / 864e5, monthly = span > 62 || days.every((d) => d.length < 10), key = (r) => r[D].slice(0, monthly ? 7 : 10), keys = [...new Set(rows.map(key))].sort();
  const sum = (f) => rows.filter(f).reduce((s, r) => s + num(r[V]), 0), tot = keys.map((k) => sum((r) => key(r) === k)), all = tot.reduce((a, b) => a + b, 0);
  const name = c.label || V.replace(/_/g, ' '), Name = name[0].toUpperCase() + name.slice(1), unit = c.unit || '', lab = (k) => (monthly ? `${MON[+k.slice(5, 7) - 1]} ${k.slice(0, 4)}` : `${+k.slice(8, 10)} ${MON[+k.slice(5, 7) - 1]}`);
  // A month that stops early would look like a fall, so compare the last complete one.
  const maxDay = (k) => Math.max(...days.filter((d) => d.startsWith(k)).map((d) => +d.slice(8, 10) || 31)), partial = monthly && keys.length > 2 && maxDay(keys.at(-1)) + 4 < maxDay(keys.at(-2)), at = keys.length - (partial ? 2 : 1), now = keys[at], before = keys[at - 1];
  const last = tot[at], prev = tot[at - 1], ch = prev ? (last - prev) / Math.abs(prev) * 100 : null, pct = (x) => `${x >= 0 ? '+' : '-'}${Math.abs(x).toFixed(1)}%`, bi = tot.indexOf(Math.max(...tot));
  const groups = G ? [...new Set(rows.map((r) => r[G]))].map((g) => ({ name: g || 'Not set', value: sum((r) => r[G] === g), series: keys.map((k) => sum((r) => key(r) === k && r[G] === g)) })).sort((a, b) => b.value - a.value) : [];
  const f = (v) => fmt(v, unit), gl = G && G.replace(/_/g, ' ').toLowerCase();
  return {
    title: c.title || (ch === null ? `${Name} came to ${f(all)}` : `${Name} ${ch >= 0 ? 'rose' : 'fell'} ${Math.abs(ch).toFixed(1)}% ${monthly ? 'in' : 'on'} ${lab(now)}`),
    note: c.note || `${lab(keys[0])} to ${lab(keys.at(-1))}${partial ? ` (${lab(keys.at(-1))} is not finished)` : ''}`, unit,
    kpis: [{ label: `Total ${name}`, value: f(all) }, { label: lab(now), value: f(last), change: ch === null ? '' : `${pct(ch)} on ${lab(before)}`, dir: Math.sign(ch || 0) * (c.good === 'down' ? -1 : 1) }, { label: `Best ${monthly ? 'month' : 'day'}: ${lab(keys[bi])}`, value: f(tot[bi]) }, ...(groups[0] ? [{ label: `Top ${gl}: ${groups[0].name}`, value: `${(groups[0].value / all * 100).toFixed(0)}%`, change: 'of the total' }] : [])],
    series: { title: `${Name} by ${monthly ? 'month' : 'day'}`, unit, labels: keys.map(lab), lines: [{ name: 'Total', values: tot }, ...(groups.length > 1 ? groups.slice(0, 3).map((g) => ({ name: g.name, values: g.series })) : [])] },
    breakdown: groups.length > 1 ? { title: `${Name} by ${gl}`, unit, items: groups.slice(0, 8).map(({ name: n, value }) => ({ name: n, value })) } : null,
    table: groups.length > 1 ? { title: `Every ${gl}`, columns: [G.replace(/_/g, ' ')[0].toUpperCase() + G.replace(/_/g, ' ').slice(1), 'Total', 'Share', lab(now), 'Change'], rows: groups.map((g) => { const a = g.series[at], b = g.series[at - 1]; return [g.name, f(g.value), `${(g.value / all * 100).toFixed(1)}%`, f(a), b ? pct((a - b) / Math.abs(b) * 100) : 'New']; }) } : null,
    source: `${String(c.csv).split(/[\\/]/).pop()}, ${rows.length.toLocaleString('en')} rows`,
  };
}
export const fmt = (v, u = '') => { const a = Math.abs(v), s = a >= 1e6 ? (a / 1e6).toFixed(a >= 1e7 ? 1 : 2) + 'M' : a >= 1e4 ? (a / 1e3).toFixed(1) + 'k' : a.toLocaleString('en', { maximumFractionDigits: a < 10 ? 2 : a < 100 ? 1 : 0 }); return (v < 0 ? '-' : '') + (/^[^\w\s%]{1,2}$/.test(u) ? u + s : u === '%' ? s + '%' : s + (u ? ' ' + u : '')); };

export function dashboard(look, brand, c) {
  const l = workLook(look), seed = (seedOf(brand.name + (brand.art || '')) % 90) / 9 + 1, dark = !!l.dark, K = (c.kpis || []).slice(0, 5);
  const s = c.series && Array.isArray(c.series.labels) ? { ...c.series, lines: (c.series.lines || [{ name: c.series.title || 'Value', values: c.series.values || [] }]).slice(0, 5).map((x) => ({ name: String(x.name), values: (x.values || []).map(num) })) } : null;
  const b = c.breakdown && (c.breakdown.items || []).length ? { ...c.breakdown, items: c.breakdown.items.map((i) => ({ name: i.name || i.label, value: num(i.value) })) } : null, max = b && Math.max(...b.items.map((i) => Math.abs(i.value)), 1e-9);
  const t = c.table && (c.table.rows || []).length ? { ...c.table, columns: c.table.columns || Object.keys(c.table.rows[0]), rows: c.table.rows.map((r) => (Array.isArray(r) ? r : Object.values(r))) } : null;
  const isNum = t && t.columns.map((_, i) => i > 0 && t.rows.every((r) => /^[^a-z]*[\d.,]+\s*[a-z%]{0,4}$/i.test(String(r[i] ?? '')) || r[i] === 'New'));
  const cols = [l.field, l.accent !== l.field ? l.accent : mix(l.field, l.ink, 0.55), look.id === 'alloy' ? '#c2185b' : l.artC[1], mix(l.ink, l.bg, 0.45), mix(l.field, l.bg, 0.4)].map((x) => ensure(x, l.soft === l.bg ? l.bg : l.bg, 3));
  const head = dark ? l.heroBg : l.id === 'alloy' ? '#c9ced2' : l.id === 'press' || l.id === 'porcelain' ? l.field : look.bg, headInk = dark ? l.ink : l.id === 'alloy' ? '#0b0c10' : l.id === 'press' || l.id === 'porcelain' ? l.onField : look.ink, a0 = `rgb(${rgb(head).join(' ')} / `;
  const kp = K.map((k) => { const chg = String(k.change ?? ''), dir = k.dir ?? (/^\s*[-−]/.test(chg) ? -1 : /^\s*\+/.test(chg) ? 1 : 0) * (k.good === 'down' ? -1 : 1); return `<div><dt>${esc(k.label)}</dt><dd>${esc(k.value)}</dd>${chg ? `<p class="${dir > 0 ? 'up' : dir < 0 ? 'dn' : ''}">${esc(chg)}</p>` : ''}</div>`; }).join('');
  const body = `<header><div class="ha">${canvas(look, seed.toFixed(2))}</div><div class="wrap"><p class="bn"><strong>${esc(brand.name)}</strong><span>${esc(c.note)}</span></p><h1>${esc(c.title)}</h1>${c.text ? `<p class="lead">${esc(c.text)}</p>` : ''}</div></header>
<main class="wrap">${K.length ? `<dl class="k" style="--n:${K.length}">${kp}</dl>` : ''}
<div class="g${s && b ? '' : ' one'}">${s ? `<section class="c"><div class="hd"><h2>${esc(s.title)}</h2>${s.lines.length > 1 ? `<div class="lg" role="group" aria-label="Lines shown">${s.lines.map((x, i) => `<button type="button" aria-pressed="true" data-i="${i}" style="--c:var(--series-${i + 1})">${esc(x.name)}</button>`).join('')}</div>` : ''}</div><div class="ch" id="chart" tabindex="0" role="img" aria-label="${esc(s.title)}. Use the left and right arrow keys to read values."></div><p id="tip" class="tip" aria-live="polite"></p></section>` : ''}
${b ? `<section class="b"><h2>${esc(b.title)}</h2><ul>${b.items.map((i, n) => `<li><span>${esc(i.name)}</span><b>${esc(fmt(i.value, b.unit))}</b><i style="width:${(Math.abs(i.value) / max * 100).toFixed(1)}%"${n ? '' : ' class="top"'}></i></li>`).join('')}</ul></section>` : ''}</div>
${t ? `<section class="t"><div class="hd"><h2>${esc(t.title || 'Details')}</h2>${t.rows.length > 7 ? '<label class="q"><span class="sr">Search the table</span><input id="q" type="search" placeholder="Search"></label>' : ''}</div><div class="sc"><table><thead><tr>${t.columns.map((x, i) => `<th scope="col"${isNum[i] ? ' class="n"' : ''}><button type="button" data-s="${i}">${esc(x)}</button></th>`).join('')}</tr></thead><tbody>${t.rows.map((r) => `<tr>${t.columns.map((x, i) => (i ? `<td${isNum[i] ? ' class="n"' : ''}>${esc(r[i])}</td>` : `<th scope="row">${esc(r[i])}</th>`)).join('')}</tr>`).join('')}</tbody></table></div></section>` : ''}
${c.source ? `<footer>Source: ${esc(c.source)}</footer>` : ''}</main>`;
  const css = `
.wrap{padding-inline:max(20px,calc((100% - 1360px)/2),3.4vw)}
header{position:relative;isolation:isolate;overflow:hidden;background:${head};color:${headInk};padding-block:24px clamp(96px,9vw,132px)}
.ha{position:absolute;inset:0 0 0 38%;z-index:-1}.ha::after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,${a0}1) 0,${a0}.86) 46%,${a0}0) 94%)}
.bn{display:flex;gap:18px;align-items:baseline;font-size:16px}.bn strong{font:var(--dw) ${Math.round(23 * look.scale ** 0.5)}px/1 var(--display);letter-spacing:var(--dt)}
h1{font-size:clamp(${Math.round(33 * look.scale ** 0.6)}px,${(4.2 * look.scale ** 0.8).toFixed(2)}vw,${Math.round(60 * look.scale ** 0.8)}px);max-width:15em;margin-top:clamp(30px,4.4vw,60px)}.lead{margin-top:16px;font-size:19px;max-width:36em}
h2{font-size:clamp(20px,1.7vw,25px);line-height:1.15;letter-spacing:-.01em}
.k{position:relative;display:grid;grid-template-columns:repeat(var(--n),minmax(0,1fr));margin:-68px 0 0;background:${dark ? l.soft : '#ffffff'};border-radius:var(--r);box-shadow:0 24px 50px -28px rgb(0 0 0 / ${dark ? 0.8 : 0.4}),0 0 0 1px ${`rgb(${rgb(l.ink).join(' ')} / .09)`}}
.k div{padding:24px clamp(16px,1.8vw,28px) 26px}.k div+div{border-left:1px solid var(--line)}.k dt{color:${ensure(l.mut, dark ? l.soft : '#ffffff', 4.6)};font-size:15px;line-height:1.35}.k dd{font:var(--dw) clamp(28px,2.7vw,41px)/1.05 var(--display);letter-spacing:var(--dt);margin-top:8px;font-variant-numeric:lining-nums}.k p{font-size:15px;margin-top:8px;font-weight:600}.up{color:${dark ? '#8df0b4' : '#0b6b3a'}}.dn{color:${dark ? '#ffb3a8' : '#b3190d'}}
.g{display:grid;grid-template-columns:minmax(0,2fr) minmax(0,1fr);gap:48px 4.4vw;margin-top:clamp(44px,5vw,68px)}.g.one{grid-template-columns:minmax(0,1fr)}
.hd{display:flex;flex-wrap:wrap;gap:12px 24px;justify-content:space-between;align-items:center}.lg{display:flex;flex-wrap:wrap;gap:4px 6px}.lg button{display:flex;align-items:center;gap:8px;min-height:40px;padding:0 10px;border:0;background:none;border-radius:99px;font-size:15px;cursor:pointer}.lg button::before{content:"";width:16px;height:4px;border-radius:2px;background:var(--c)}.lg button:hover{background:var(--soft)}.lg button:active,thead button:active{opacity:.65}thead button:hover{color:var(--link)}.lg button[aria-pressed=false]{opacity:.5;text-decoration:line-through}
.ch{height:clamp(270px,29vw,390px);margin-top:16px;touch-action:pan-y;border-radius:4px}.ch svg{display:block;width:100%;height:100%;overflow:visible}.ch text{font:14px var(--body);fill:var(--mut);font-variant-numeric:tabular-nums}.tip{min-height:26px;margin-top:10px;font-size:15px;display:flex;flex-wrap:wrap;gap:2px 18px;font-variant-numeric:tabular-nums}.tip b{font-weight:600}
.b{display:flex;flex-direction:column}.b ul{flex:1;display:grid;gap:17px;margin-top:24px;align-content:space-between;max-height:440px;padding-bottom:36px}.b li{display:grid;grid-template-columns:1fr auto;gap:7px 12px;font-size:16px;line-height:1.3}.b li b{font-weight:600;font-variant-numeric:tabular-nums}.b i{grid-column:1/-1;height:14px;background:${mix(l.ink, l.bg, dark ? 0.6 : 0.68)};border-radius:${Math.min(l.radius, 5)}px;min-width:2px}.b .top{background:var(--field)}
.t{margin-top:clamp(48px,5.4vw,76px)}.q input{height:44px;width:min(240px,60vw);padding:0 14px;font-size:16px;background:var(--soft);border:1px solid var(--line);border-radius:${l.radius > 10 ? 99 : l.radius}px}
.sc{overflow-x:auto;margin-top:16px}table{width:100%;border-collapse:collapse;font-size:16px;font-variant-numeric:tabular-nums}thead th{border-bottom:1.5px solid var(--ink);padding:0}thead button{width:100%;min-height:44px;padding:0 14px 0 0;border:0;background:none;text-align:left;font-weight:600;font-size:15px;cursor:pointer;white-space:nowrap}.n,.n button{text-align:right}thead .n button{padding:0 0 0 14px}thead [aria-sort] button{color:var(--link);text-decoration:underline;text-underline-offset:5px}tbody th,td{padding:13px 14px 13px 0;border-bottom:1px solid var(--line);text-align:left;font-weight:400}tbody th{font-weight:600}td.n{padding:13px 0 13px 14px}tbody tr:hover{background:var(--soft)}
footer{color:var(--mut);font-size:15px;padding-block:32px 48px}main>:last-child:not(footer){margin-bottom:64px}
@media(max-width:900px){.g{grid-template-columns:minmax(0,1fr)}.k{grid-template-columns:repeat(2,minmax(0,1fr))}.k div{border-top:1px solid var(--line)}.k div:nth-child(-n+2){border-top:0}.k div:nth-child(odd){border-left:0}.k div:last-child:nth-child(odd){grid-column:1/-1}.ha{inset:0 0 0 45%;opacity:.55}}
@media(max-width:480px){body{font-size:16px}table{font-size:15px}.bn{flex-direction:column;gap:6px}}`;
  const js = `${s ? `{
const S=${json({ labels: s.labels, unit: s.unit || c.unit || '', lines: s.lines })},C=${json(cols.map((_, i) => `var(--series-${i + 1})`))},box=document.getElementById('chart'),tip=document.getElementById('tip'),on=S.lines.map(()=>true);let cur=S.labels.length-1;
const F=v=>{const u=S.unit,a=Math.abs(v),s=a>=1e6?(a/1e6).toFixed(a>=1e7?1:2)+'M':a>=1e4?(a/1e3).toFixed(1)+'k':a.toLocaleString('en',{maximumFractionDigits:a<10?2:a<100?1:0});return(v<0?'-':'')+(/^[^\\w\\s%]{1,2}$/.test(u)?u+s:u=='%'?s+'%':s+(u?' '+u:''))};
const E=s=>String(s).replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';');let X=()=>0;
const nice=m=>{const p=10**Math.floor(Math.log10(m)),r=m/p;return(r<=1?1:r<=2?2:r<=2.5?2.5:r<=5?5:10)*p};
const draw=()=>{const w=box.clientWidth,h=box.clientHeight,vis=S.lines.filter((_,i)=>on[i]),v=vis.flatMap(l=>l.values),hi=Math.max(...v,0),lo=Math.min(...v,0),st=nice((hi-lo||1)/4),t0=Math.floor(lo/st)*st,t1=Math.ceil(hi/st)*st,L=12+Math.max(...[t0,t1,t0+st].map(x=>F(x).length))*8,R=10,T=10,B=30,n=S.labels.length;
X=i=>L+(w-L-R)*(n<2?.5:i/(n-1));const Y=y=>T+(h-T-B)*(1-(y-t0)/(t1-t0||1));let o='';for(let y=t0;y<=t1+st/2;y+=st)o+='<line x1="'+L+'" x2="'+(w-R)+'" y1="'+Y(y)+'" y2="'+Y(y)+'" stroke="var(--line)"/><text x="'+(L-10)+'" y="'+(Y(y)+5)+'" text-anchor="end">'+E(F(+y.toFixed(6)))+'</text>';
const every=Math.max(1,Math.ceil(n/((w-L)/92)));S.labels.forEach((l,i)=>{if((n-1-i)%every==0)o+='<text x="'+X(i)+'" y="'+(h-6)+'" text-anchor="'+(n>1&&i==n-1?'end':X(i)-L<30?'start':'middle')+'">'+E(l)+'</text>'});
S.lines.map((l,i)=>[l,i]).reverse().forEach(([l,i])=>{if(!on[i])return;const d=l.values.map((y,k)=>(k?'L':'M')+X(k).toFixed(1)+' '+Y(y).toFixed(1)).join('');if(!i)o+='<path d="'+d+'L'+X(l.values.length-1)+' '+Y(Math.max(t0,0))+'L'+X(0)+' '+Y(Math.max(t0,0))+'Z" fill="'+C[0]+'" opacity=".11"/>';o+='<path d="'+d+'" fill="none" stroke="'+C[i]+'" stroke-width="'+(i?2:3.5)+'" stroke-linejoin="round" stroke-linecap="round"/>'});
o+='<line x1="'+X(cur)+'" x2="'+X(cur)+'" y1="'+T+'" y2="'+(h-B)+'" stroke="var(--ink)" opacity=".45"/>';S.lines.forEach((l,i)=>{if(on[i]&&l.values[cur]!=null)o+='<circle cx="'+X(cur)+'" cy="'+Y(l.values[cur])+'" r="5" fill="'+C[i]+'" stroke="var(--bg)" stroke-width="2"/>'});
box.innerHTML='<svg aria-hidden="true">'+o+'</svg>';tip.innerHTML='<b>'+E(S.labels[cur])+'</b>'+S.lines.map((l,i)=>on[i]?'<span>'+E(l.name)+' <b>'+E(F(l.values[cur]??0))+'</b></span>':'').join('')};
const at=e=>{const x=e.clientX-box.getBoundingClientRect().left;let b=0;S.labels.forEach((_,i)=>{if(Math.abs(X(i)-x)<Math.abs(X(b)-x))b=i});if(b!=cur){cur=b;draw()}};box.addEventListener('pointermove',at);box.addEventListener('pointerdown',at);
box.addEventListener('keydown',e=>{const d={ArrowLeft:-1,ArrowRight:1}[e.key];if(d){e.preventDefault();cur=Math.max(0,Math.min(S.labels.length-1,cur+d));draw()}});
document.querySelectorAll('.lg button').forEach(b=>b.onclick=()=>{const i=+b.dataset.i;if(on[i]&&on.filter(Boolean).length<2)return;on[i]=!on[i];b.setAttribute('aria-pressed',on[i]);draw()});const ro=new ResizeObserver(draw);ro.observe(box);}` : ''}
${t ? `{
const tb=document.querySelector('tbody'),n=s=>{s=s.trim();const m={k:1e3,M:1e6}[s.match(/\\d([kM])\\b/)?.[1]]||1,v=parseFloat(s.replace(/[^0-9.-]/g,''));return isNaN(v)?null:v*m};
document.querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>{const i=+b.dataset.s,th=b.parentNode,d=th.getAttribute('aria-sort')=='descending'?1:-1,num=th.classList.contains('n');document.querySelectorAll('thead th').forEach(x=>x.removeAttribute('aria-sort'));th.setAttribute('aria-sort',d>0?'ascending':'descending');
[...tb.rows].sort((a,c)=>{const x=a.cells[i].textContent,y=c.cells[i].textContent;return d*(num?(n(x)??-1/0)-(n(y)??-1/0):y.localeCompare(x)*-1)}).forEach(r=>tb.append(r))});
const q=document.getElementById('q');if(q)q.oninput=()=>{for(const r of tb.rows)r.hidden=!r.textContent.toLowerCase().includes(q.value.toLowerCase())};}` : ''}
${runtime([look.art])}`;
  return shell({ ...l, heroBg: head }, { title: `${brand.name} dashboard`, description: c.title, css, body, script: js, colors: { head, 'head-ink': headInk, card: dark ? l.soft : '#ffffff', bar: mix(l.ink, l.bg, dark ? 0.6 : 0.68), up: dark ? '#8df0b4' : '#0b6b3a', down: dark ? '#ffb3a8' : '#b3190d', ...Object.fromEntries(cols.map((x, i) => [`series-${i + 1}`, x])) } });
}
