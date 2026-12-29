// Languages: reading a language name, spotting one from its script, the words each renderer says itself, and how a script is set.
// Runs in Node and in the browser. mark(), local() and fold() are also sent to pages as text, so they may use nothing outside themselves.

// ---- which language ----
const NAMES = (type) => new Intl.DisplayNames(['en'], { type, fallback: 'none' });
const ALSO = { chinese: 'zh-Hans', mandarin: 'zh-Hans', cantonese: 'zh-Hant-HK', 'chinese (traditional)': 'zh-Hant', 'chinese (simplified)': 'zh-Hans', 'portuguese (brazil)': 'pt-BR', brazilian: 'pt-BR', 'brazilian portuguese': 'pt-BR', farsi: 'fa', castilian: 'es', tagalog: 'fil', 'zh-cn': 'zh-Hans', 'zh-tw': 'zh-Hant' };
let byName;
function named(s) {
  if (!byName) {
    byName = new Map(); const own = [], n = NAMES('language'), az = 'abcdefghijklmnopqrstuvwxyz';
    for (const a of az) for (const b of az) { const c = a + b, x = Intl.getCanonicalLocales(c)[0] === c && n.of(c); if (x) { byName.set(x.toLowerCase(), c); own.push(c); } }
    for (const c of ['zh-Hans', 'zh-Hant', 'pt-BR', 'fil', 'ckb']) byName.set((n.of(c) || c).toLowerCase(), c);
    for (const c of own) { const x = new Intl.DisplayNames([c], { type: 'language', fallback: 'none' }).of(c)?.toLowerCase(); if (x && !byName.has(x)) byName.set(x, c); } // the name a language calls itself
    for (const [k, c] of Object.entries(ALSO)) byName.set(k, c);
  }
  return byName.get(s);
}
// "French", "français", "fr_FR" or "pt-BR" -> a canonical code, or '' when it is not a language.
export function langOf(v) {
  const s = String(v ?? '').trim().replace(/_/g, '-').toLowerCase().slice(0, 60); if (!s) return ''; if (Object.hasOwn(ALSO, s)) return ALSO[s];
  if (/^[a-z]{2,3}(?:-[a-z]{4})?(?:-(?:[a-z]{2}|\d{3}))?$/.test(s)) try {
    const l = new Intl.Locale(s), r = l.region && NAMES('region').of(l.region) ? l.region : ''; if (NAMES('language').of(l.language)) return [l.language, l.script && NAMES('script').of(l.script) ? l.script : '', r].filter(Boolean).join('-');
    const land = s.length === 2 && NAMES('region').of(s.toUpperCase()) && new Intl.Locale('und-' + s).maximize().language; if (land && land !== 'en') return land; // jp for ja, cz for cs
  } catch { /* not a code */ }
  const plain = s.replace(/\s*\(.*\)$|\s+language$/g, '').trim(); return (plain.length > 3 || /[^a-z]/.test(plain)) && named(plain) || '';
}
export const isEnglish = (lang) => !lang || /^en(?:-|$)/i.test(lang);
export const scriptOf = (lang) => { try { return new Intl.Locale(lang || 'en').maximize().script || 'Latn'; } catch { return 'Latn'; } };
const RTL = new Set(['Arab', 'Hebr', 'Syrc', 'Thaa', 'Nkoo', 'Adlm', 'Rohg']);
// Dates and numbers keep ordinary digits and the ordinary calendar, so they match the words around them.
export const localeOf = (lang) => (isEnglish(lang) || /^und/.test(lang) || !Intl.NumberFormat.supportedLocalesOf([lang]).length ? 'en' : `${lang}-u-ca-gregory-nu-latn`);
export const nameOf = (lang) => { try { return NAMES('language').of(lang) || lang; } catch { return lang; } };

// The language a text must be in, going by its letters alone. Languages that share a script are only told apart by letters or
// words that the others do not have; otherwise the answer is the script ("und-Cyrl") and the caller has to ask.
export function spot(text) {
  const t = String(text).slice(0, 20000), n = (re) => (t.match(re) || []).length, latin = n(/\p{Script=Latin}/gu);
  const kana = n(/[\p{Script=Hiragana}\p{Script=Katakana}]/gu), han = n(/\p{Script=Han}/gu), S = [['Hang', n(/\p{Script=Hangul}/gu) * 2], ['Jpan', kana ? (kana + han) * 3 : 0], ['Hani', kana ? 0 : han * 3], ['Arab', n(/\p{Script=Arabic}/gu)], ['Hebr', n(/\p{Script=Hebrew}/gu)], ['Cyrl', n(/\p{Script=Cyrillic}/gu)], ['Grek', n(/\p{Script=Greek}/gu)], ['Deva', n(/\p{Script=Devanagari}/gu)], ['Thai', n(/\p{Script=Thai}/gu)]].sort((a, b) => b[1] - a[1]);
  const [s, k] = S[0]; if (k < 3 || k <= latin) return '';
  if (s === 'Hani') { const a = n(/[们这个国为会对时发经开关门车书买卖东见长问间点电话业务产优质专]/gu), b = n(/[們這個國為會對時發經開關門車書買賣東見長問間點電話業務產優質專]/gu); return a > b ? 'zh-Hans' : b > a ? 'zh-Hant' : han > 7 ? 'zh' : ''; }
  if (s === 'Arab') return /[ڕڵێۆښځڅڼ]/.test(t) ? 'und-Arab' : /[ٹڈڑں]/.test(t) ? 'ur' : /[پچژگکی]/.test(t) ? 'fa' : 'ar';
  if (s === 'Cyrl') return /[ђћљњџјѓќў]/i.test(t) ? 'und-Cyrl' : /[їєґ]/i.test(t) ? 'uk' : /[ыэё]/i.test(t) && !/[іәғқңөұүһ]/i.test(t) ? 'ru' : 'und-Cyrl';
  if (s === 'Deva') return /(?:^|\s)(?:है|हैं|और|की|के)(?=[\s।,]|$)/.test(t) ? 'hi' : /(?:^|\s)(?:आहे|आणि)(?=[\s।,]|$)/.test(t) ? 'mr' : 'und-Deva';
  return { Hang: 'ko', Jpan: 'ja', Hebr: 'he', Grek: 'el', Thai: 'th' }[s];
}
const OTHER = new Set('le les des une est pour avec sur dans aux und der das ist für mit nicht eine auf zum zur el los las una para con por que uma não com dos nas il di che sono gli della nel è é het een voor niet och att det som på är og til ikke jest nie dla się bir için ile olarak și pentru este je za při ja sekä és egy hogy'.split(' ')), ENGLISH = new Set('the and of to for with is your our you we are from by it this that at'.split(' '));
// Text that is plainly not English, so English rules and English word lists do not apply to it.
export const foreign = (text) => { if (spot(text)) return true; let a = 0, b = 0; for (const [w] of String(text).slice(0, 20000).toLowerCase().matchAll(/\p{L}+/gu)) if (ENGLISH.has(w)) b++; else if (OTHER.has(w)) a++; return a > 1 && a > b; };

// ---- setting a script ----
// Width in plain letters: a Chinese, Japanese or Korean character takes the room of two.
export const WIDE = /[\u1100-\u115f\u2e80-\u303e\u3041-\ua4cf\uac00-\ud7a3\uf900-\ufaff\ufe30-\ufe6f\uff00-\uff60\uffe0-\uffe6\u{20000}-\u{3fffd}]/u;
export const span = (s) => [...String(s ?? '')].reduce((n, c) => n + (WIDE.test(c) ? 2 : /[\p{Mn}\p{Me}\p{Cf}]/u.test(c) ? 0 : 1), 0);
// System fonts, sans then serif. lead is the tightest line height the script can take, body the one for running text.
const HANS = ["'PingFang SC','Noto Sans SC','Noto Sans CJK SC','Microsoft YaHei'", "'Songti SC','Noto Serif SC','Noto Serif CJK SC',STSong,SimSun"], HANT = ["'PingFang TC','Noto Sans TC','Noto Sans CJK TC','Microsoft JhengHei'", "'Songti TC','Noto Serif TC','Noto Serif CJK TC',PMingLiU"];
const SCRIPT = {
  Arab: { f: ["system-ui,'Segoe UI','Noto Sans Arabic','Geeza Pro',Tahoma", "'Noto Naskh Arabic',Damascus,'Geeza Pro','Sakkal Majalla','Times New Roman'"], lead: 1.35, body: 1.75 },
  Hebr: { f: ["system-ui,'Segoe UI','Noto Sans Hebrew','Arial Hebrew',Arial", "'Noto Serif Hebrew','New Peninim MT',David,'Times New Roman'"], lead: 1.15, body: 1.65 },
  Jpan: { f: ["'Hiragino Sans','Hiragino Kaku Gothic ProN','Noto Sans JP','Noto Sans CJK JP','Yu Gothic',Meiryo", "'Hiragino Mincho ProN','Noto Serif JP','Noto Serif CJK JP','Yu Mincho'"], lead: 1.3, body: 1.8, css: 'body{line-break:strict;overflow-wrap:anywhere}h1,h2,h3,p,li,dt,th,summary{word-break:auto-phrase}' },
  Hans: { f: HANS, lead: 1.3, body: 1.8, css: 'body{line-break:strict;overflow-wrap:anywhere}' }, Hant: { f: HANT, lead: 1.3, body: 1.8, css: 'body{line-break:strict;overflow-wrap:anywhere}' },
  Kore: { f: ["'Apple SD Gothic Neo','Noto Sans KR','Noto Sans CJK KR','Malgun Gothic'", "'Noto Serif KR','Noto Serif CJK KR',AppleMyungjo,Batang"], lead: 1.25, body: 1.7, css: 'body{word-break:keep-all;overflow-wrap:break-word}' },
  Deva: { f: ["'Kohinoor Devanagari','Noto Sans Devanagari','Nirmala UI',Mangal", "'Noto Serif Devanagari','Kohinoor Devanagari','Nirmala UI',Mangal"], lead: 1.4, body: 1.75 },
  Thai: { f: ["'Sukhumvit Set',Thonburi,'Noto Sans Thai','Leelawadee UI'", "'Noto Serif Thai',Thonburi,'Leelawadee UI'"], lead: 1.4, body: 1.75 },
};
const LONG = /^(?:de|nl|fi|sv|da|nb|no|hu|et|is)(?:-|$)/;
// The stack for a script, ending in the family the look would have fallen back to.
export const stackFor = (script, serif) => { const s = SCRIPT[script]; return s ? `${s.f[serif ? 1 : 0]},${serif ? 'serif' : 'sans-serif'}` : serif ? "Georgia,'Times New Roman',serif" : 'system-ui,sans-serif'; };
// A look, ready for a language: fonts for its script behind the look's own, room for its accents, no tightening.
export function tongue(l, lang) {
  if (!lang) return l; const script = scriptOf(lang), s = SCRIPT[script], o = { ...l, lang, script, rtl: RTL.has(script), loc: localeOf(lang), wide: /^(?:Jpan|Han[ist]|Kore)$/.test(script) }; if (isEnglish(lang)) return o;
  if (!s) { o.lead = /^vi\b/.test(lang) ? 1.2 : script === 'Latn' ? 1.06 : /^(?:Cyrl|Grek|Armn|Geor)$/.test(script) ? 1.1 : 1.4; o.lh = Math.max(l.lh, o.lead); if (LONG.test(lang)) o.css = (l.css || '') + '@media(max-width:560px){h1,h2,h3{hyphens:auto;hyphenate-limit-chars:14 5 5}}'; if (script !== 'Latn') o.track = '0'; return o; }
  const put = (f) => { const serif = /Georgia|(?<!sans-)serif$/.test(f.stack), own = f.stack.split(',')[0]; return { ...f, stack: `${own},${stackFor(script, serif)}` }; };
  return { ...o, display: put(l.display), body: put(l.body), lead: s.lead, lh: Math.max(l.lh, s.lead), track: '0', leading: s.body, scale: Math.min(1.08, l.scale), ...(l.id === 'orchard' && { weight: 700 }), css: `${l.css || ''}${s.css || ''}${l.id === 'orchard' ? ':root{font-synthesis-weight:none}' : ''}`, /* its one weight is drawn heavy, the system letters are not */ plain: true };
}

// ---- mixed directions ----
// In a right-to-left page a sign, a phone number or a Latin name must keep its own order, so each run is isolated. Returns escaped HTML.
export function mark(s, rtl) {
  const E = (x) => x.replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';'); s = String(s ?? '');
  if (!rtl) return /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]/.test(s) ? '<bdi>' + E(s) + '</bdi>' : E(s);
  let out = '', at = 0;
  for (const m of s.matchAll(/(?:[+\-\u2212\u00b1]\s?)?[$\u20ac\u00a3\u00a5\u20b9]?[A-Za-z0-9\u00c0-\u024f](?:[A-Za-z0-9_\u00c0-\u024f]|[.,:/@&'\u2019+#-](?=[A-Za-z0-9\u00c0-\u024f+#])|[ \u00a0\u202f](?=[A-Za-z0-9\u00c0-\u024f&]))*[+#]*(?:[\u00a0\u202f ]?[%$\u20ac\u00a3\u00a5\u20b9\u00b0])?/g)) { out += E(s.slice(at, m.index)) + '<bdi dir="ltr">' + E(/[A-Za-z]/.test(m[0]) || m[0].length > 24 ? m[0] : m[0].replace(/ /g, '\u00a0')) + '</bdi>'; at = m.index + m[0].length; }
  return out + E(s.slice(at));
}
// Search text without accents or width forms, so "reparation" finds "Réparation".
export const fold = (s) => String(s).normalize('NFKD').replace(/[\u0300-\u036f\u064b-\u0652\u0591-\u05c7]/g, '').toLowerCase();
// A number the way a language writes it. The unit stays as the author wrote it; the language only decides where it goes.
export const local = (v, u, at, short) => {
  const a = Math.abs(v), small = short && a >= 1e4, o = { maximumFractionDigits: short ? (small ? (/^(?:ja|zh|ko)/.test(at) ? a >= 1e8 && a < 1e9 : a >= 999950 && a < 1e7) ? 2 : 1 : a < 10 ? 2 : a < 100 ? 1 : 0) : 2, minimumFractionDigits: 0, ...(small && { notation: 'compact' }) };
  const code = { $: 'USD', '€': 'EUR', '£': 'GBP', '¥': 'JPY', '₹': 'INR', '₪': 'ILS', '₩': 'KRW', R$: 'BRL', '₽': 'RUB', '₺': 'TRY' }[u] || (/^[A-Z]{3}$/.test(u) && u), make = (x) => new Intl.NumberFormat(at, x), parts = (x) => make(x).formatToParts(u === '%' ? v / 100 : v);
  if (u === '%') Object.assign(o, { style: 'percent' }); else if (code) Object.assign(o, { style: 'currency', currency: code, currencyDisplay: code === u ? 'code' : 'narrowSymbol' });
  let p = parts(o); if (small && !p.some((x) => x.type === 'compact')) p = parts({ ...o, maximumFractionDigits: 0 }); // German does not shorten thousands
  const s = p.map((x) => (x.type === 'currency' ? u : x.value)).join('').replace(/[\u200e\u200f\u061c]/g, '');
  return !u || code || u === '%' ? s : s + (/^[\u2e80-\u9fff]/.test(u) ? '' : '\u00a0') + u;
};
// Month names of a language, long and short, for reading dates.
const KEPT = new Map();
export function months(lang) {
  if (KEPT.has(lang)) return KEPT.get(lang); const M = new Map(), at = localeOf(lang), put = (s, i) => { const k = s.toLowerCase().replace(/\./g, '').trim(); if (k && !/\d/.test(k)) M.set(k, i + 1); };
  if (at !== 'en') for (let i = 0; i < 12; i++) { const d = new Date(Date.UTC(2026, i, 15)); for (const month of ['long', 'short']) for (const o of [{ month }, { month, day: 'numeric' }]) put(new Intl.DateTimeFormat(at, { ...o, timeZone: 'UTC' }).formatToParts(d).find((p) => p.type === 'month')?.value || '', i); }
  KEPT.set(lang, M); return M;
}
// {y, m, d?} from a date written out in words in this language, such as "3 déc. 2026" or "2026年12月3日".
export function wordDate(s, lang) {
  let m = /^(\d{4})\s?[年년]\s?(\d{1,2})\s?[月월](?:\s?(\d{1,2})\s?[日일号號])?$/.exec(s); if (m) return { y: +m[1], m: +m[2], d: m[3] ? +m[3] : undefined };
  if (isEnglish(lang)) return null; m = /^(?:(\d{1,2})(?:\u00ba|\u00aa|er|\.)?\s+(?:de\s+)?)?(\p{L}[\p{L}\p{M}. ]{0,20}?)\.?,?\s+(?:del?\s+)?(\d{4})$/u.exec(s); const k = m && months(lang).get(m[2].toLowerCase().replace(/\./g, '').trim());
  return k ? { y: +m[3], m: k, d: m[1] ? +m[1] : undefined } : null;
}
// A line of a table that sums the others, in the languages below.
export const TOTAL = /^(?:(?:(?:grand|sub|sous|gross)[ -]?)?(?:totals?|totaux|totale[si]?|totais|totales)(?: (?:général|general|geral|generale))?|(?:zwischen)?summe|gesamt(?:summe)?|insgesamt|suma total|somma|المجموع(?: الكلي)?|الإجمالي|إجمالي|סה["\u05f4”]כ|סך הכול|[総总總合小]?[計计]|合[計计]|小[計计]|[総总總][計计]|कुल(?: योग)?|итого|всего)\s?[:：]?$/iu;

// ---- the words a page says itself ----
// Each language is one line for each kind, in the order of its keys. {0} and {1} are filled in when shown. Neutral forms are
// used where a sentence would need gender or case. A native speaker has not checked these yet.
export const KEYS = {
  app: 'search add sort all details back close untitled saves saved revert remove deleted undo call write yes no none total late open attention across sum next noMatch noMatchText showAll empty emptyText badNumber badValue here blocked unread csv wipe wiped count name status opened done notes view table board agenda overdue earlier undated',
  doc: 'summary contents next what who when none',
  dashboard: 'dash period noData none lines keys asTable details searchIn search trend showing showAll source value total avg vs max min top share by totalCol shareCol changeCol isNew na others unset partial rows skipped skTotal skDate skNum undone line pair day week month quarter year',
  readme: 'install use features commands settings command setting def what none needs contributing licence see',
  site: 'about how prices questions visit offer get hours menu main footer sound',
  game: 'how keys start again on paused wait best point points record tower tower1 perfects tip perfect row back miss left left1 left0 soundOn soundOff pause board script title',
};
const SAID = {
  fr: {
    app: 'Rechercher|Ajouter|Trier|Tout|Détails|Retour|Fermer|Sans titre|Enregistrement automatique|Enregistré|Annuler les modifications|Supprimer|Supprimé : {}.|Annuler|Appeler|Envoyer un e-mail|Oui|Non|Aucun|Total|en retard|en cours, sur {}|à traiter|{}, en cours|{}, au total|à venir : {}|Aucun résultat|Essayez un autre mot ou affichez tout.|Tout afficher|Rien pour l’instant|Le premier élément ajouté apparaîtra ici.|Saisissez un nombre, par exemple 120,50.|Cette valeur semble incorrecte.|Enregistré uniquement dans ce navigateur.|Non enregistré : ce navigateur bloque le stockage. Exportez un CSV pour garder votre travail.|Les données enregistrées ici sont illisibles ; voici la liste de départ. Une copie des anciennes données a été conservée.|Exporter en CSV|Réinitialiser|Liste de départ rétablie.|Résultats : {}|Nom|Statut|Ouvert|Terminé|Notes|Affichage|Tableau|Colonnes|Agenda|En retard|Passé|Sans date',
    doc: 'En bref|Sommaire|Prochaines étapes|Action|Responsable|Échéance|aucune donnée',
    dashboard: 'Tableau de bord {}|Période|Aucune donnée|aucune donnée|Courbes affichées|{}. Les flèches gauche et droite parcourent les valeurs. Les chiffres figurent aussi dans le tableau ci-dessous.|Lire le graphique en tableau|Détails|Rechercher dans le tableau|Rechercher|Tendance|{0} lignes affichées sur {1}.|Tout afficher|Source : {}|Valeur|{}, total|Moyenne par {0} : {1}|{0} vs {1}|Maximum : {}|Minimum : {}|En tête : {}|du total|{0} par {1}|Total|Part|Évolution|Nouveau|n. d.|Autres ({})|Non renseigné|{} : données partielles|lignes : {}|ignorées : {}|lignes de total : {}|sans date : {}|sans nombre : {}|Les totaux comprennent aussi : {0} (colonne « {1} »).|{0}, {1} : {2}|{0} : {1}|jour|semaine|mois|trimestre|an',
    readme: 'Installation|Utilisation|Fonctionnalités|Commandes|Réglages|Commande|Réglage|Par défaut|Rôle|aucun|Nécessite {}.|Contribuer|Licence|Voir {}.',
    site: 'À propos|Comment ça marche|Tarifs|Questions|Nous trouver|Notre offre|Ce que vous obtenez|Horaires d’ouverture|Menu|Navigation principale|Pied de page|Son',
    game: 'Posez chaque bloc sur le précédent. Au bout de trois ratés, la tour est finie.|Cliquez, touchez ou appuyez sur espace pour lâcher.|Commencer|Rejouer|Continuer|En pause|La tour attend.|Record {n}|1 point|{n} points|Nouveau record.|Tour de {n} blocs.|Tour de 1 bloc.|En plein centre : {n}.|Lâchez quand la barre s’allume.|Parfait|Parfait, {n} d’affilée|Trois d’affilée, un raté effacé|Raté|Ratés restants : {n}|1 raté restant|Plus aucun raté permis|Son activé|Son coupé|Pause|Lâcher le bloc|Ce jeu nécessite JavaScript.|Empilez {}',
  },
  es: {
    app: 'Buscar|Añadir|Ordenar|Todo|Detalles|Volver|Cerrar|Sin título|Se guarda automáticamente|Guardado|Deshacer cambios|Eliminar|Eliminado: {}.|Deshacer|Llamar|Enviar correo|Sí|No|Ninguno|Total|con retraso|en curso, de {}|por atender|{}, en curso|{}, en total|próximo: {}|Sin resultados|Prueba con otra palabra o muestra todo.|Mostrar todo|Todavía no hay nada|Lo primero que añadas aparecerá aquí.|Escribe un número, por ejemplo 120,50.|Este valor no parece correcto.|Guardado solo en este navegador.|No se está guardando: este navegador bloquea el almacenamiento. Exporta un CSV para conservar tu trabajo.|No se pudieron leer los datos guardados; esta es la lista inicial. Se conservó una copia de los datos anteriores.|Exportar CSV|Restablecer|Lista inicial restablecida.|Resultados: {}|Nombre|Estado|Abierto|Terminado|Notas|Vista|Tabla|Tablero|Agenda|Con retraso|Anteriores|Sin fecha',
    doc: 'En resumen|Índice|Próximos pasos|Qué|Quién|Cuándo|sin datos',
    dashboard: 'Panel de {}|Periodo|Sin datos|sin datos|Líneas visibles|{}. Usa las flechas izquierda y derecha para leer los valores. Las cifras también están en la tabla de abajo.|Leer el gráfico como tabla|Detalles|Buscar en la tabla|Buscar|Tendencia|{0} de {1} filas.|Mostrar todo|Fuente: {}|Valor|{}, total|Media por {0}: {1}|{0} frente a {1}|Máximo: {}|Mínimo: {}|En cabeza: {}|del total|{0} por {1}|Total|Porcentaje|Variación|Nuevo|n. d.|Otros ({})|Sin especificar|{}: datos parciales|filas: {}|omitidas: {}|filas de total: {}|sin fecha: {}|sin número: {}|Los totales también incluyen: {0} (columna «{1}»).|{0}, {1}: {2}|{0}: {1}|día|semana|mes|trimestre|año',
    readme: 'Instalación|Uso|Funciones|Comandos|Ajustes|Comando|Ajuste|Por defecto|Para qué sirve|ninguno|Requiere {}.|Contribuir|Licencia|Consulta {}.',
    site: 'Acerca de|Cómo funciona|Precios|Preguntas|Visítanos|Qué ofrecemos|Qué incluye|Horario|Menú|Navegación principal|Pie de página|Sonido',
    game: 'Suelta cada bloque sobre el anterior. Con tres fallos se acaba la torre.|Haz clic, toca o pulsa espacio para soltar.|Empezar|Jugar otra vez|Continuar|En pausa|La torre espera.|Récord {n}|1 punto|{n} puntos|Tu mejor marca.|Torre de {n} bloques.|Torre de 1 bloque.|En el centro exacto: {n}.|Suelta cuando se ilumine la barra.|Perfecto|Perfecto, {n} seguidos|Tres seguidos, un fallo perdonado|Fallo|Fallos restantes: {n}|Queda 1 fallo|No quedan fallos|Sonido activado|Sonido desactivado|Pausa|Soltar el bloque|Este juego necesita JavaScript.|Apila {}',
  },
  de: {
    app: 'Suchen|Hinzufügen|Sortieren|Alle|Details|Zurück|Schließen|Ohne Titel|Wird automatisch gespeichert|Gespeichert|Änderungen verwerfen|Löschen|Gelöscht: {}.|Rückgängig|Anrufen|E-Mail schreiben|Ja|Nein|Keine Angabe|Gesamt|überfällig|offen, von {}|zu klären|{}, offen|{}, gesamt|als Nächstes: {}|Keine Treffer|Versuchen Sie ein anderes Wort oder zeigen Sie alles an.|Alle anzeigen|Noch nichts vorhanden|Der erste Eintrag erscheint hier.|Bitte eine Zahl eingeben, zum Beispiel 120,50.|Dieser Wert scheint nicht zu stimmen.|Nur in diesem Browser gespeichert.|Wird nicht gespeichert: Dieser Browser blockiert den Speicher. Exportieren Sie eine CSV-Datei, um Ihre Arbeit zu behalten.|Die gespeicherten Daten waren nicht lesbar, daher erscheint die Ausgangsliste. Eine Kopie der alten Daten wurde behalten.|CSV exportieren|Zurücksetzen|Ausgangsliste wiederhergestellt.|Treffer: {}|Name|Status|Offen|Erledigt|Notizen|Ansicht|Tabelle|Board|Termine|Überfällig|Vergangen|Ohne Datum',
    doc: 'Kurz gesagt|Inhalt|Nächste Schritte|Was|Wer|Wann|keine Daten',
    dashboard: 'Dashboard {}|Zeitraum|Keine Daten|keine Daten|Angezeigte Linien|{}. Mit den Pfeiltasten links und rechts lesen Sie die Werte. Die Zahlen stehen auch in der Tabelle darunter.|Diagramm als Tabelle lesen|Details|Tabelle durchsuchen|Suchen|Verlauf|{0} von {1} Zeilen.|Alle anzeigen|Quelle: {}|Wert|{}, gesamt|Durchschnitt pro {0}: {1}|{0} ggü. {1}|Höchstwert: {}|Tiefstwert: {}|An der Spitze: {}|vom Gesamtwert|{0} nach {1}|Gesamt|Anteil|Veränderung|Neu|k. A.|Sonstige ({})|Ohne Angabe|{}: Daten unvollständig|Zeilen: {}|übersprungen: {}|Summenzeilen: {}|ohne Datum: {}|ohne Zahl: {}|In den Summen ebenfalls enthalten: {0} (Spalte „{1}“).|{0}, {1}: {2}|{0}: {1}|Tag|Woche|Monat|Quartal|Jahr',
    readme: 'Installation|Verwendung|Funktionen|Befehle|Einstellungen|Befehl|Einstellung|Standard|Zweck|keiner|Benötigt {}.|Mitwirken|Lizenz|Siehe {}.',
    site: 'Überblick|So funktioniert es|Preise|Fragen|Besuch|Unser Angebot|Das bekommen Sie|Öffnungszeiten|Menü|Hauptnavigation|Fußzeile|Ton',
    game: 'Setzen Sie jeden Block auf den vorigen. Nach drei Fehlern ist Schluss.|Klicken, tippen oder Leertaste drücken.|Spiel starten|Noch einmal|Weiter|Pausiert|Der Turm wartet.|Rekord {n}|1 Punkt|{n} Punkte|Neuer Rekord.|Turm aus {n} Blöcken.|Turm aus 1 Block.|Genau in der Mitte: {n}.|Loslassen, wenn der Balken leuchtet.|Perfekt|Perfekt, {n} in Folge|Drei in Folge, ein Fehler verziehen|Daneben|Verbleibende Fehler: {n}|Noch 1 Fehler erlaubt|Kein Fehler mehr erlaubt|Ton an|Ton aus|Pause|Block fallen lassen|Dieses Spiel benötigt JavaScript.|{} stapeln',
  },
  pt: {
    app: 'Buscar|Adicionar|Ordenar|Tudo|Detalhes|Voltar|Fechar|Sem título|Salvo automaticamente|Salvo|Desfazer alterações|Excluir|Excluído: {}.|Desfazer|Ligar|Enviar e-mail|Sim|Não|Nenhum|Total|em atraso|em aberto, de {}|requer atenção|{}, em aberto|{}, no total|próximo: {}|Nenhum resultado|Tente outra palavra ou mostre tudo.|Mostrar tudo|Nada por aqui ainda|O primeiro item adicionado aparecerá aqui.|Escreva um número, por exemplo 120,50.|Este valor não parece correto.|Salvo apenas neste navegador.|Não está sendo salvo: este navegador bloqueia o armazenamento. Exporte um CSV para guardar seu trabalho.|Não foi possível ler os dados salvos; esta é a lista inicial. Uma cópia dos dados antigos foi mantida.|Exportar CSV|Redefinir|Lista inicial restaurada.|Resultados: {}|Nome|Status|Aberto|Concluído|Notas|Visualização|Tabela|Quadro|Agenda|Em atraso|Anteriores|Sem data',
    doc: 'Em resumo|Sumário|Próximos passos|O quê|Quem|Quando|sem dados',
    dashboard: 'Painel {}|Período|Sem dados|sem dados|Linhas exibidas|{}. Use as setas para a esquerda e para a direita para ler os valores. Os números também estão na tabela abaixo.|Ler o gráfico como tabela|Detalhes|Buscar na tabela|Buscar|Tendência|{0} de {1} linhas.|Mostrar tudo|Fonte: {}|Valor|{}, total|Média por {0}: {1}|{0} vs. {1}|Máximo: {}|Mínimo: {}|Em primeiro lugar: {}|do total|{0} por {1}|Total|Participação|Variação|Novo|n/d|Outros ({})|Não informado|{}: dados parciais|linhas: {}|ignoradas: {}|linhas de total: {}|sem data: {}|sem número: {}|Os totais também incluem: {0} (coluna “{1}”).|{0}, {1}: {2}|{0}: {1}|dia|semana|mês|trimestre|ano',
    readme: 'Instalação|Uso|Recursos|Comandos|Configurações|Comando|Configuração|Padrão|Para que serve|nenhum|Requer {}.|Como contribuir|Licença|Veja {}.',
    site: 'Sobre|Como funciona|Preços|Perguntas|Visite|O que oferecemos|O que você recebe|Horário de funcionamento|Menu|Navegação principal|Rodapé|Som',
    game: 'Solte cada bloco sobre o anterior. Com três erros, a torre acaba.|Clique, toque ou pressione espaço para soltar.|Começar|Jogar de novo|Continuar|Em pausa|A torre está esperando.|Recorde {n}|1 ponto|{n} pontos|Seu melhor resultado.|Torre de {n} blocos.|Torre de 1 bloco.|Bem no centro: {n}.|Solte quando a barra acender.|Perfeito|Perfeito, {n} seguidos|Três seguidos, um erro perdoado|Errou|Erros restantes: {n}|Resta 1 erro|Nenhum erro restante|Som ligado|Som desligado|Pausar|Soltar o bloco|Este jogo precisa de JavaScript.|Empilhe {}',
  },
  it: {
    app: 'Cerca|Aggiungi|Ordina|Tutto|Dettagli|Indietro|Chiudi|Senza titolo|Salvataggio automatico|Salvato|Annulla modifiche|Elimina|Eliminato: {}.|Annulla|Chiama|Invia e-mail|Sì|No|Nessuno|Totale|in ritardo|in corso, su {}|da gestire|{}, in corso|{}, in totale|prossimo: {}|Nessun risultato|Prova un’altra parola o mostra tutto.|Mostra tutto|Ancora niente|Il primo elemento aggiunto apparirà qui.|Scrivi un numero, per esempio 120,50.|Questo valore non sembra corretto.|Salvato solo in questo browser.|Non viene salvato: questo browser blocca l’archiviazione. Esporta un CSV per conservare il lavoro.|Impossibile leggere i dati salvati: questo è l’elenco iniziale. Una copia dei vecchi dati è stata conservata.|Esporta CSV|Ripristina|Elenco iniziale ripristinato.|Risultati: {}|Nome|Stato|Aperto|Completato|Note|Vista|Tabella|Bacheca|Agenda|In ritardo|Precedenti|Senza data',
    doc: 'In breve|Indice|Prossimi passi|Cosa|Chi|Quando|nessun dato',
    dashboard: 'Pannello {}|Periodo|Nessun dato|nessun dato|Linee mostrate|{}. Usa le frecce sinistra e destra per leggere i valori. I numeri sono anche nella tabella qui sotto.|Leggi il grafico come tabella|Dettagli|Cerca nella tabella|Cerca|Andamento|{0} righe su {1}.|Mostra tutto|Fonte: {}|Valore|{}, totale|Media per {0}: {1}|{0} rispetto a {1}|Massimo: {}|Minimo: {}|In testa: {}|del totale|{0} per {1}|Totale|Quota|Variazione|Nuovo|n.d.|Altri ({})|Non specificato|{}: dati parziali|righe: {}|ignorate: {}|righe di totale: {}|senza data: {}|senza numero: {}|I totali comprendono anche: {0} (colonna «{1}»).|{0}, {1}: {2}|{0}: {1}|giorno|settimana|mese|trimestre|anno',
    readme: 'Installazione|Utilizzo|Funzionalità|Comandi|Impostazioni|Comando|Impostazione|Predefinito|A cosa serve|nessuno|Richiede {}.|Contribuire|Licenza|Vedi {}.',
    site: 'Informazioni|Come funziona|Prezzi|Domande|Dove siamo|Cosa offriamo|Cosa include|Orari di apertura|Menu|Navigazione principale|Piè di pagina|Audio',
    game: 'Fai cadere ogni blocco sul precedente. Dopo tre errori la torre è finita.|Clicca, tocca o premi spazio per lasciare.|Inizia|Gioca ancora|Continua|In pausa|La torre aspetta.|Record {n}|1 punto|{n} punti|Il tuo record.|Torre di {n} blocchi.|Torre di 1 blocco.|In pieno centro: {n}.|Lascia quando la barra si illumina.|Perfetto|Perfetto, {n} di fila|Tre di fila, un errore perdonato|Mancato|Errori rimasti: {n}|1 errore rimasto|Nessun errore rimasto|Audio attivo|Audio disattivato|Pausa|Lascia il blocco|Questo gioco richiede JavaScript.|Impila {}',
  },
  ar: {
    app: 'بحث|إضافة|ترتيب|الكل|التفاصيل|رجوع|إغلاق|بدون عنوان|يُحفظ تلقائيًا|تم الحفظ|تراجع عن التغييرات|حذف|تم الحذف: {}.|تراجع|اتصال|إرسال بريد|نعم|لا|بدون|الإجمالي|متأخر|قيد التنفيذ، من أصل {}|بحاجة إلى متابعة|{}، قيد التنفيذ|{}، الإجمالي|التالي: {}|لا توجد نتائج|جرّب كلمة أخرى أو اعرض الكل.|عرض الكل|لا يوجد شيء بعد|سيظهر هنا أول عنصر تضيفه.|اكتب رقمًا، مثل 120.50.|تبدو هذه القيمة غير صحيحة.|محفوظ في هذا المتصفح فقط.|لا يتم الحفظ: هذا المتصفح يمنع التخزين. صدّر ملف CSV للاحتفاظ بعملك.|تعذّرت قراءة البيانات المحفوظة، وهذه هي القائمة الأولية. تم الاحتفاظ بنسخة من البيانات القديمة.|تصدير CSV|إعادة الضبط|تمت استعادة القائمة الأولية.|النتائج: {}|الاسم|الحالة|مفتوح|مكتمل|ملاحظات|العرض|جدول|لوحة|المواعيد|متأخر|سابقًا|بدون تاريخ',
    doc: 'باختصار|المحتويات|الخطوات التالية|المهمة|المسؤول|الموعد|لا توجد بيانات',
    dashboard: 'لوحة بيانات {}|الفترة|لا توجد بيانات|لا توجد بيانات|الخطوط المعروضة|{}. استخدم السهمين الأيسر والأيمن لقراءة القيم. الأرقام موجودة أيضًا في الجدول أدناه.|عرض الرسم كجدول|التفاصيل|بحث في الجدول|بحث|الاتجاه|يُعرض {0} من أصل {1}.|عرض الكل|المصدر: {}|القيمة|{}، الإجمالي|المتوسط لكل {0}: {1}|{0} مقارنةً مع {1}|الأعلى: {}|الأدنى: {}|في الصدارة: {}|من الإجمالي|{0} حسب {1}|الإجمالي|الحصة|التغيّر|جديد|غير متاح|أخرى ({})|غير محدد|{}: بيانات جزئية|الصفوف: {}|المستبعدة: {}|صفوف الإجمالي: {}|بدون تاريخ: {}|بدون رقم: {}|تشمل الإجماليات أيضًا: {0} (عمود «{1}»).|{0}، {1}: {2}|{0}: {1}|يوم/اليوم|أسبوع/الأسبوع|شهر/الشهر|ربع سنة/الربع|سنة/السنة',
    readme: 'التثبيت|الاستخدام|المزايا|الأوامر|الإعدادات|الأمر|الإعداد|الافتراضي|الوظيفة|بدون|المتطلبات: {}.|المساهمة|الترخيص|راجع {}.',
    site: 'نبذة|طريقة العمل|الأسعار|الأسئلة|زورونا|ما نقدّمه|ما ستحصل عليه|ساعات العمل|القائمة|التنقل الرئيسي|تذييل الصفحة|الصوت',
    game: 'أسقط كل قطعة فوق التي تحتها. تنتهي اللعبة بعد ثلاث محاولات خاطئة.|انقر أو المس أو اضغط المسافة للإسقاط.|ابدأ اللعب|العب مجددًا|متابعة|متوقفة مؤقتًا|البرج في انتظارك.|الأفضل {n}|نقطة واحدة|النقاط: {n}|أفضل نتيجة لك.|ارتفاع البرج: {n}.|برج من قطعة واحدة.|في المنتصف تمامًا: {n}.|أسقط القطعة عندما يضيء الشريط.|ممتاز|ممتاز، التتابع: {n}|ثلاث متتالية، سُمح لك بخطأ|خطأ|الأخطاء المتبقية: {n}|بقي خطأ واحد|لا أخطاء متبقية|الصوت يعمل|الصوت متوقف|إيقاف مؤقت|إسقاط القطعة|تحتاج هذه اللعبة إلى JavaScript.|برج {}',
  },
  he: {
    app: 'חיפוש|הוספה|מיון|הכול|פרטים|חזרה|סגירה|ללא שם|נשמר אוטומטית|נשמר|ביטול השינויים|מחיקה|נמחק: {}.|ביטול|חיוג|שליחת מייל|כן|לא|ללא|סה״כ|באיחור|בטיפול, מתוך {}|דורש טיפול|{}, בטיפול|{}, סה״כ|הבא: {}|אין תוצאות|אפשר לנסות מילה אחרת או להציג הכול.|הצגת הכול|עדיין אין כאן כלום|הפריט הראשון שיתווסף יופיע כאן.|יש להזין מספר, למשל 120.50.|נראה שהערך אינו תקין.|נשמר רק בדפדפן הזה.|לא נשמר: הדפדפן חוסם אחסון. אפשר לייצא קובץ CSV כדי לשמור את העבודה.|לא ניתן לקרוא את הנתונים השמורים, ולכן מוצגת הרשימה ההתחלתית. עותק של הנתונים הישנים נשמר.|ייצוא CSV|איפוס|הרשימה ההתחלתית שוחזרה.|תוצאות: {}|שם|סטטוס|פתוח|הושלם|הערות|תצוגה|טבלה|לוח|יומן|באיחור|קודמים|ללא תאריך',
    doc: 'בקצרה|תוכן העניינים|הצעדים הבאים|מה|מי|מתי|אין נתונים',
    dashboard: 'לוח נתונים {}|תקופה|אין נתונים|אין נתונים|קווים מוצגים|{}. חיצי שמאל וימין מציגים את הערכים. המספרים מופיעים גם בטבלה שלמטה.|הצגת התרשים כטבלה|פרטים|חיפוש בטבלה|חיפוש|מגמה|מוצגות {0} מתוך {1}.|הצגת הכול|מקור: {}|ערך|{}, סה״כ|ממוצע ל{0}: {1}|{0} לעומת {1}|שיא: {}|שפל: {}|במקום הראשון: {}|מהסך הכול|{0} לפי {1}|סה״כ|חלק|שינוי|חדש|לא זמין|אחרים ({})|לא צוין|{}: נתונים חלקיים|שורות: {}|הושמטו: {}|שורות סיכום: {}|ללא תאריך: {}|ללא מספר: {}|הסכומים כוללים גם: {0} (עמודה „{1}”).|{0}, {1}: {2}|{0}: {1}|יום|שבוע|חודש|רבעון|שנה',
    readme: 'התקנה|שימוש|יכולות|פקודות|הגדרות|פקודה|הגדרה|ברירת מחדל|מה זה עושה|ללא|דרישות: {}.|תרומה לפרויקט|רישיון|ראו {}.',
    site: 'אודות|איך זה עובד|מחירים|שאלות|ביקור|מה אנחנו מציעים|מה מקבלים|שעות פתיחה|תפריט|ניווט ראשי|תחתית העמוד|צליל',
    game: 'מפילים כל קובייה על זו שמתחתיה. אחרי שלוש החטאות המשחק נגמר.|לחיצה, נגיעה או מקש הרווח מפילים קובייה.|התחלה|משחק נוסף|המשך|בהשהיה|המגדל מחכה.|שיא {n}|נקודה אחת|נקודות: {n}|שיא חדש.|גובה המגדל: {n}.|מגדל של קובייה אחת.|בדיוק במרכז: {n}.|כדאי להפיל כשהפס נדלק.|מושלם|מושלם, {n} ברצף|שלוש ברצף, החטאה אחת נמחקה|החטאה|החטאות שנותרו: {n}|נותרה החטאה אחת|לא נותרו החטאות|הצליל פועל|הצליל כבוי|השהיה|הפלת הקובייה|המשחק דורש JavaScript.|המגדל של {}',
  },
  ja: {
    app: '検索|追加|並べ替え|すべて|詳細|戻る|閉じる|名称未設定|変更は自動で保存されます|保存しました|変更を元に戻す|削除|「{}」を削除しました。|元に戻す|電話する|メールを送る|はい|いいえ|なし|合計|期限超過|件が進行中（全{}件）|要対応|{}（進行中）|{}（合計）|次の予定：{}|見つかりません|別の言葉で探すか、すべて表示してください。|すべて表示|まだ何もありません|追加した項目がここに表示されます。|数字で入力してください（例：120.50）。|入力内容をご確認ください。|このブラウザーにのみ保存されます。|保存できません。ブラウザーが保存をブロックしています。CSVを書き出して保管してください。|保存データを読み込めなかったため、最初の一覧を表示しています。以前のデータの控えは残してあります。|CSVを書き出す|最初の状態に戻す|最初の一覧に戻しました。|{}件|名前|状態|未完了|完了|メモ|表示|表|ボード|予定|期限超過|過去|日付なし',
    doc: '要約|目次|次のステップ|内容|担当|期日|データなし',
    dashboard: '{} ダッシュボード|期間|データなし|データなし|表示する線|{}。左右の矢印キーで値を読めます。数値は下の表にもあります。|グラフを表で見る|詳細|表を検索|検索|推移|{1}件中{0}件を表示。|すべて表示|出典：{}|値|{}の合計|{0}平均：{1}|{1}比 {0}|最高：{}|最低：{}|1位：{}|全体に占める割合|{1}別の{0}|合計|構成比|増減|新規|該当なし|その他（{}）|未設定|{}は途中までのデータ|{}行|除外{}行|合計行{}|日付なし{}|数値なし{}|合計には次も含まれます：{0}（「{1}」列）。|{0} {1}：{2}|{0}：{1}|日/日|週/週|月/月|四半期/四半期|年/年',
    readme: 'インストール|使い方|機能|コマンド|設定|コマンド|設定項目|初期値|説明|なし|必要な環境：{}。|貢献する|ライセンス|詳細は{}をご覧ください。',
    site: '概要|ご利用の流れ|料金|よくある質問|アクセス|ご提供内容|特長|営業時間|メニュー|メインナビゲーション|フッター|サウンド',
    game: 'ブロックを下のブロックの上に落としてください。三回失敗すると終わりです。|クリック、タップ、スペースキーで落とします。|はじめる|もう一度|つづける|一時停止中|タワーが待っています。|ベスト {n}|1点|{n}点|自己ベスト更新です。|{n}段のタワー。|1段のタワー。|ど真ん中：{n}回。|バーが光ったら落としましょう。|完璧|完璧、{n}回連続|3回連続、失敗を1回取り消し|失敗|失敗できるのはあと{n}回|失敗できるのはあと1回|もう失敗できません|音あり|音なし|一時停止|ブロックを落とす|このゲームにはJavaScriptが必要です。|{}タワー',
  },
  zh: {
    app: '搜索|添加|排序|全部|详情|返回|关闭|未命名|更改会自动保存|已保存|撤销更改|删除|已删除：{}。|撤销|拨打电话|发送邮件|是|否|无|合计|已逾期|项进行中，共 {} 项|需要处理|{}（进行中）|{}（合计）|下一项：{}|没有找到结果|换个词试试，或显示全部。|显示全部|还没有内容|添加的第一项会显示在这里。|请输入数字，例如 120.50。|这个值似乎不正确。|仅保存在此浏览器中。|未能保存：此浏览器阻止了存储。请导出 CSV 以保留您的工作。|无法读取已保存的数据，因此显示初始列表。旧数据的副本已保留。|导出 CSV|重置|已恢复初始列表。|共 {} 项|名称|状态|未完成|已完成|备注|视图|表格|看板|日程|已逾期|更早|无日期',
    doc: '摘要|目录|后续步骤|事项|负责人|时间|无数据',
    dashboard: '{} 数据面板|时段|无数据|无数据|显示的线条|{}。使用左右方向键读取数值。下方表格中也有这些数字。|以表格查看图表|详情|搜索表格|搜索|趋势|显示 {0} 行，共 {1} 行。|显示全部|来源：{}|数值|{}（合计）|每{0}平均：{1}|较{1} {0}|最高：{}|最低：{}|第一位：{}|占总数|按{1}划分的{0}|合计|占比|变化|新增|不适用|其他（{}）|未设置|{}数据不完整|{} 行|跳过 {} 行|合计行 {}|无日期 {}|无数字 {}|合计中还包括：{0}（“{1}”列）。|{0}，{1}：{2}|{0}：{1}|日|周|月|季度|年',
    readme: '安装|使用方法|功能|命令|设置|命令|设置项|默认值|说明|无|需要 {}。|参与贡献|许可证|详见 {}。',
    site: '关于|使用流程|价格|常见问题|到访|我们提供|您将获得|营业时间|菜单|主导航|页脚|声音',
    game: '把每个方块落在下面的方块上。失误三次即结束。|点击、轻触或按空格键落下。|开始|再玩一次|继续|已暂停|塔在等你。|最佳 {n}|1 分|{n} 分|新的最佳成绩。|共 {n} 层。|共 1 层。|正中：{n} 次。|横条亮起时落下。|完美|完美，连续 {n} 次|连续三次，抵消一次失误|失误|还可失误 {n} 次|还可失误 1 次|不能再失误|声音开|声音关|暂停|落下方块|此游戏需要 JavaScript。|{}积木塔',
  },
  'zh-Hant': {
    app: '搜尋|新增|排序|全部|詳細資料|返回|關閉|未命名|變更會自動儲存|已儲存|復原變更|刪除|已刪除：{}。|復原|撥打電話|傳送郵件|是|否|無|合計|已逾期|項進行中，共 {} 項|需要處理|{}（進行中）|{}（合計）|下一項：{}|找不到結果|換個詞試試，或顯示全部。|顯示全部|還沒有內容|新增的第一項會顯示在這裡。|請輸入數字，例如 120.50。|這個值似乎不正確。|僅儲存在此瀏覽器中。|無法儲存：此瀏覽器封鎖了儲存空間。請匯出 CSV 以保留您的工作。|無法讀取已儲存的資料，因此顯示初始清單。舊資料的副本已保留。|匯出 CSV|重設|已還原初始清單。|共 {} 項|名稱|狀態|未完成|已完成|備註|檢視|表格|看板|日程|已逾期|更早|無日期',
    doc: '摘要|目錄|後續步驟|事項|負責人|時間|無資料',
    dashboard: '{} 資料面板|期間|無資料|無資料|顯示的線條|{}。使用左右方向鍵讀取數值。下方表格中也有這些數字。|以表格檢視圖表|詳細資料|搜尋表格|搜尋|趨勢|顯示 {0} 列，共 {1} 列。|顯示全部|來源：{}|數值|{}（合計）|每{0}平均：{1}|較{1} {0}|最高：{}|最低：{}|第一位：{}|占總數|依{1}劃分的{0}|合計|占比|變化|新增|不適用|其他（{}）|未設定|{}資料不完整|{} 列|略過 {} 列|合計列 {}|無日期 {}|無數字 {}|合計中也包括：{0}（「{1}」欄）。|{0}，{1}：{2}|{0}：{1}|日|週|月|季|年',
    readme: '安裝|使用方式|功能|指令|設定|指令|設定項目|預設值|說明|無|需要 {}。|參與貢獻|授權條款|詳見 {}。',
    site: '關於|使用流程|價格|常見問題|到訪|我們提供|您將獲得|營業時間|選單|主導覽|頁尾|聲音',
    game: '把每個方塊落在下面的方塊上。失誤三次即結束。|點擊、輕觸或按空白鍵落下。|開始|再玩一次|繼續|已暫停|塔在等你。|最佳 {n}|1 分|{n} 分|新的最佳成績。|共 {n} 層。|共 1 層。|正中：{n} 次。|橫條亮起時落下。|完美|完美，連續 {n} 次|連續三次，抵銷一次失誤|失誤|還可失誤 {n} 次|還可失誤 1 次|不能再失誤|聲音開|聲音關|暫停|落下方塊|此遊戲需要 JavaScript。|{}積木塔',
  },
  hi: {
    app: 'खोजें|जोड़ें|क्रम|सभी|विवरण|वापस|बंद करें|बिना शीर्षक|बदलाव अपने-आप सहेजे जाते हैं|सहेजा गया|बदलाव वापस लें|हटाएँ|हटाया गया: {}.|वापस लाएँ|कॉल करें|ईमेल भेजें|हाँ|नहीं|कोई नहीं|कुल|देरी से|जारी, कुल {} में से|ध्यान देना ज़रूरी|{}, जारी|{}, कुल|अगला: {}|कुछ नहीं मिला|कोई दूसरा शब्द आज़माएँ या सभी दिखाएँ.|सभी दिखाएँ|अभी कुछ नहीं है|आपका जोड़ा पहला आइटम यहाँ दिखेगा.|कोई संख्या लिखें, जैसे 120.50.|यह मान सही नहीं लगता.|केवल इस ब्राउज़र में सहेजा गया.|सहेजा नहीं जा रहा: यह ब्राउज़र स्टोरेज रोक रहा है. अपना काम रखने के लिए CSV निर्यात करें.|सहेजा गया डेटा पढ़ा नहीं जा सका, इसलिए शुरुआती सूची दिख रही है. पुराने डेटा की एक प्रति रखी गई है.|CSV निर्यात करें|रीसेट करें|शुरुआती सूची वापस लाई गई.|परिणाम: {}|नाम|स्थिति|खुला|पूरा|टिप्पणियाँ|दृश्य|तालिका|बोर्ड|कार्यसूची|देरी से|इससे पहले|बिना तारीख',
    doc: 'संक्षेप में|विषय-सूची|आगे के कदम|क्या|कौन|कब|कोई डेटा नहीं',
    dashboard: '{} डैशबोर्ड|अवधि|कोई डेटा नहीं|कोई डेटा नहीं|दिखाई गई रेखाएँ|{}. मान पढ़ने के लिए बाएँ और दाएँ तीर दबाएँ. संख्याएँ नीचे की तालिका में भी हैं.|चार्ट को तालिका में पढ़ें|विवरण|तालिका में खोजें|खोजें|रुझान|{1} में से {0} दिख रहे हैं.|सभी दिखाएँ|स्रोत: {}|मान|{}, कुल|प्रति {0} औसत: {1}|{1} की तुलना में {0}|अधिकतम: {}|न्यूनतम: {}|सबसे आगे: {}|कुल का हिस्सा|{1} के अनुसार {0}|कुल|हिस्सा|बदलाव|नया|उपलब्ध नहीं|अन्य ({})|निर्दिष्ट नहीं|{}: आंशिक डेटा|पंक्तियाँ: {}|छोड़ी गई: {}|कुल वाली पंक्तियाँ: {}|बिना तारीख: {}|बिना संख्या: {}|कुल में यह भी शामिल है: {0} (कॉलम “{1}”).|{0}, {1}: {2}|{0}: {1}|दिन|सप्ताह|माह|तिमाही|वर्ष',
    readme: 'इंस्टॉल करें|उपयोग|सुविधाएँ|कमांड|सेटिंग|कमांड|सेटिंग|डिफ़ॉल्ट|विवरण|कोई नहीं|आवश्यक: {}.|योगदान|लाइसेंस|देखें: {}.',
    site: 'परिचय|यह कैसे काम करता है|कीमतें|सवाल|हमसे मिलें|हम क्या देते हैं|आपको क्या मिलेगा|खुलने का समय|मेन्यू|मुख्य नेविगेशन|फ़ुटर|आवाज़',
    game: 'हर ब्लॉक को नीचे वाले पर गिराएँ. तीन चूक होने पर खेल खत्म.|गिराने के लिए क्लिक करें, छुएँ या स्पेस दबाएँ.|शुरू करें|फिर से खेलें|जारी रखें|रुका हुआ|टावर इंतज़ार में है.|सर्वश्रेष्ठ {n}|1 अंक|{n} अंक|आपका नया रिकॉर्ड.|{n} ब्लॉक का टावर.|1 ब्लॉक का टावर.|ठीक बीच में: {n}.|पट्टी चमकने पर गिराएँ.|बहुत बढ़िया|बहुत बढ़िया, लगातार {n}|लगातार तीन, एक चूक माफ़|चूक|बची हुई चूक: {n}|1 चूक बची है|अब कोई चूक नहीं बची|आवाज़ चालू|आवाज़ बंद|रोकें|ब्लॉक गिराएँ|इस खेल के लिए JavaScript ज़रूरी है.|{} का टावर',
  },
};
export const SPOKEN = Object.keys(SAID);
const table = (kind, lang) => { const l = String(lang).split('-')[0], t = SAID[l === 'zh' && scriptOf(lang) === 'Hant' ? 'zh-Hant' : l]?.[kind]; return t ? Object.fromEntries(KEYS[kind].split(' ').map((k, i) => [k, t.split('|')[i]])) : null; };
export const translated = (kind, lang) => (KEYS[kind] ? table(kind, lang) : null);

const ENG = '\ue010', END = '\ue011';
export const tags = (html) => html.replace(/\ue010([^\ue010\ue011<]*)\ue011/g, '<span lang="en" dir="ltr">$1</span>').replace(/[\ue010\ue011]/g, ''), bare = (s) => String(s ?? '').replace(/[\ue010\ue011]/g, '');
export const fill = (s, ...a) => { let i = 0; return String(s).replace(/\{(\d?)\}/g, (_, n) => a[n === '' ? i++ : +n] ?? ''); };
// The words for one page: the content's own first, then ours, then English. t() gives HTML, with English marked as English
// when the page is in another language; p() gives plain text for attributes and scripts.
export function voice(kind, english, l, own) {
  const lang = l.lang, T = isEnglish(lang) ? null : table(kind, lang), mine = own && typeof own === 'object' ? own : {}, W = {}, miss = [];
  for (const k of Object.keys(english)) { const s = typeof mine[k] === 'string' && mine[k].trim() ? mine[k] : T?.[k]; W[k] = s ?? english[k]; if (s === undefined && !isEnglish(lang) && /\p{L}/u.test(english[k].replace(/\{\d?\}/g, ''))) miss.push(k); }
  // Only our own part of a phrase is marked. ENG and END stand for the tags in text that is still to be escaped; tags() puts them in.
  const s = (k, ...a) => fill(miss.includes(k) ? W[k].replace(/[^{}]+(?![^{]*\})/g, (x) => (/\p{L}/u.test(x) ? `${ENG}${x}${END}` : x)) : W[k], ...a);
  return { W, miss, s, p: (k, ...a) => fill(W[k], ...a), t: (k, ...a) => tags(mark(s(k, ...a), false)) };
}
