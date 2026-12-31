(function (root) {
  const MP = { A: 'eɪ', I: 'aɪ', W: 'aʊ', Y: 'ɔɪ', Q: 'əʊ', O: 'əʊ', 'ʤ': 'dʒ', 'ʧ': 'tʃ', 'ᵊ': 'ə', 'ᵻ': 'ɪ' };
  const WEAK = { you: 'juː', your: 'jɔː', if: 'ɪf', that: 'ðˈæt', which: 'wˌɪtʃ', a: 'ɐ', the: 'ðə', and: 'ænd', of: 'ɒv', or: 'ɔː', for: 'fə', to: 'tə', in: 'ɪn', is: 'ɪz', was: 'wɒz', at: 'æt', by: 'baɪ', my: 'maɪ', i: 'aɪ', so: 'səʊ', it: 'ɪt', where: 'wˌeə', are: 'ɑː' };
  const LET = Object.fromEntries('ˈeɪ bˈiː sˈiː dˈiː ˈiː ˈɛf dʒˈiː ˈeɪtʃ ˈaɪ dʒˈeɪ kˈeɪ ˈɛl ˈɛm ˈɛn ˈəʊ pˈiː kjˈuː ˈɑː ˈɛs tˈiː jˈuː vˈiː dˈʌbəljuː ˈɛks wˈaɪ zˈɛd'.split(' ').map((v, i) => [String.fromCharCode(97 + i), v]));
  const ONES = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' '), TENS = 'x x twenty thirty forty fifty sixty seventy eighty ninety'.split(' ');
  const num = (n) => n < 20 ? ONES[n] : n < 100 ? TENS[Math.floor(n / 10)] + (n % 10 ? ' ' + ONES[n % 10] : '') : n < 1000 ? ONES[Math.floor(n / 100)] + ' hundred' + (n % 100 ? ' and ' + num(n % 100) : '') : n < 1e6 ? num(Math.floor(n / 1000)) + ' thousand' + (n % 1000 ? (n % 1000 < 100 ? ' and ' : ' ') + num(n % 1000) : '') : String(n).split('').map((d) => ONES[d]).join(' ');
  const ORD = { one: 'first', two: 'second', three: 'third', five: 'fifth', eight: 'eighth', nine: 'ninth', twelve: 'twelfth' };
  const ord = (n) => { const w = num(n).split(' '), l = w.pop(); return [...w, ORD[l] || (l.endsWith('y') ? l.slice(0, -1) + 'ieth' : l + 'th')].join(' '); };
  const digits = (d) => d.length > 1 && d[0] === '0' ? d.split('').map((x) => ONES[x]).join(' ') : num(Number(d));
  const UNIT = { mg: 'milligrams', mgs: 'milligrams', mcg: 'micrograms', ug: 'micrograms', ml: 'millilitres', mls: 'millilitres', kg: 'kilos', kgs: 'kilos', g: 'grams', l: 'litres', cm: 'centimetres', cms: 'centimetres', mm: 'millimetres', hrs: 'hours', hr: 'hours', mins: 'minutes', min: 'minutes', secs: 'seconds', wks: 'weeks', yrs: 'years', kcal: 'calories', kcals: 'calories', cals: 'calories', bpm: 'beats a minute', iu: 'units', mmol: 'millimoles', lbs: 'pounds', lb: 'pounds', oz: 'ounces', st: 'stone', ft: 'feet', tabs: 'tablets', tab: 'tablet', caps: 'capsules' };
  const MON = 'January February March April May June July August September October November December'.split(' '), DAYS = { Mon: 'Monday', Tue: 'Tuesday', Tues: 'Tuesday', Wed: 'Wednesday', Weds: 'Wednesday', Thu: 'Thursday', Thur: 'Thursday', Thurs: 'Thursday', Fri: 'Friday', Sat: 'Saturday', Sun: 'Sunday' };
  const FRAC = { '½': '1/2', '¼': '1/4', '¾': '3/4', '⅓': '1/3', '⅔': '2/3' }, PART = { '1/2': 'half', '1/4': 'a quarter', '3/4': 'three quarters', '1/3': 'a third', '2/3': 'two thirds' };
  const year = (y) => { const n = y.length === 2 ? 2000 + Number(y) : Number(y); return n >= 2010 && n < 2100 ? 'twenty ' + num(n % 100) : num(n); };
  const clock = (h, m) => (+h === 0 ? 'zero' : num(+h)) + ' ' + (m === '00' ? '' : m[0] === '0' ? 'oh ' + num(+m) : num(+m));
  const half = (h) => (/^a/.test(h) ? 'ayem' : 'PM');
  const NT = { cant: "can't", carnt: "can't", dont: "don't", wont: "won't", isnt: "isn't", didnt: "didn't", couldnt: "couldn't", wouldnt: "wouldn't", shouldnt: "shouldn't", doesnt: "doesn't", havent: "haven't", hasnt: "hasn't", hadnt: "hadn't", wasnt: "wasn't", werent: "weren't", arent: "aren't", mustnt: "mustn't", neednt: "needn't" };
  const DOSED = /\b(tablets?|tabs?|doses?|pills?|puffs?|sachets?|capsules?|mg|mcg|ml|units?)\b/i, SCORED = /\b(pain|score|sickness|nausea|mood|fatigue|energy|appetite)\b/i, STEPPED = /\b(up|down|increased?|reduced?|raised?|lowered?|dose|dropped|sugars?|glucose|inr|level)\b/i;
  const dated = (d, o) => +d <= 31 && +o <= 12 && +d && +o;
  function tidy(t) {
    return t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\b(the) Sun\b(?=\s*(?:[.,!?;]|$|and\b|was\b|is\b))/g, '$1 sun').replace(/(^|\s)\?\s?(?=[A-Za-z])/g, '$1query ').replace(/\be-?GFR\b/gi, 'E G F R').replace(/(\d\s?(?:mgs?|mcg|ug|units?|g))\/ml\b/gi, '$1 in each 1 ml').replace(/(^|[^\d\/.])1\/8(?![\d\/])/g, '$1an eighth').replace(/(^|\s)(\d{1,2})\.([0-5]\d)(?= (?:took|had|felt|woke|slept|ate|went)\b)/gi, '$1$2:$3').replace(/\b(250|500)\/50\b(?!\/)/g, '$1 50').replace(/([a-z]n)[`´;](?=t\b)/gi, "$1'")
      .replace(/\b(cant|carnt|dont|wont|isnt|didnt|couldnt|wouldnt|shouldnt|doesnt|havent|hasnt|hadnt|wasnt|werent|arent|mustnt|neednt)\b/gi, (m) => { const x = NT[m.toLowerCase()]; return m === m.toUpperCase() ? x.toUpperCase() : m[0] === m[0].toUpperCase() ? x[0].toUpperCase() + x.slice(1) : x; })
      .replace(/≥\s?/g, ' at least ').replace(/≤\s?/g, ' at most ')
      .replace(/\b(\d{2,3}),(\d{3}(?:,\d{3})*)\b(?!\.\d)(?!\s?(?:steps?|units?|iu|kcal|calories|pounds)\b)/gi, (m, a, b) => (/^(\d{3},)*000$/.test(b) ? m : a + ', ' + b.replace(/,/g, ', ')))
      .replace(/\b(temp(?:erature)?\D{0,12}\d\d),(\d)\b(?!,)/gi, '$1.$2')
      .replace(/\b(\d+)\s?[-–]\s?(1\/2|1\/4|3\/4)(?![\d\/])/g, '$1 $2')
      .replace(/\b(\d{1,2}(?:[:.]\d\d)?\s?(?:[ap]m)?)\s?[-–]\s?(?=\d{1,2}(?:[:.]\d\d)?\s?[ap]m\b)/gi, '$1 to ').replace(/\b(\d{1,2}:\d\d)\s?[-–]\s?(?=\d{1,2}:\d\d\b)/g, '$1 to ')
      .replace(/(\d\s?(?:mgs?|mcg|ug|g|mls?|kg|units?))\s?[-–]\s?(?=\d)/gi, '$1 to ')
      .replace(/(\d\s?(?:mgs?|mcg|ug|g|mls?|units?|tablets?|tabs?)?|\bkg)\/(kg|day|week|month|night|hour|hr|h|min)\b/gi, (m, a, b) => a + ' per ' + ({ hr: 'hour', h: 'hour', min: 'minute', kg: 'kilo' }[b.toLowerCase()] || b)).replace(/\b(per kilo)\/(day|hour|week)\b/gi, '$1 per $2')
      .replace(/\b(on|since|until|till|from|before|after) (\d{1,2})\/(\d{1,2})\b(?!\/)(?: to (\d{1,2})\/(\d{1,2})\b(?!\/))?/gi, (m, p, d, o, d2, o2, at, all) => (!dated(d, o) || DOSED.test(all) || (/^(10|5)$/.test(o) && +d <= +o && SCORED.test(all)) || (o === '10' && !/^since$/i.test(p)) ? m : p + ' the ' + ord(+d) + ' of ' + MON[+o - 1] + (d2 ? (dated(d2, o2) ? ' to the ' + ord(+d2) + ' of ' + MON[+o2 - 1] : ' to ' + d2 + '/' + o2) : '')))
      .replace(/\btsps?\b\.?/gi, 'teaspoon').replace(/\btbsps?\b\.?/gi, 'tablespoon').replace(/\bneb(s?)\b/gi, 'nebuliser$1').replace(/\b(\d+) ?supp(s?)\b\.?/gi, (m, n) => n + (n === '1' ? ' suppository' : ' suppositories')).replace(/\bhrly\b/gi, 'hourly').replace(/(\d\s?(?:mg|mcg|ml|units?)) im\b/gi, '$1 I M');
  }
  function open(raw) {
    const t = tidy(raw);
    return t.replace(/\b[Vv]its?\b\.? ?([A-EK])(?=\d{0,2}\b)/g, 'vitamin $1').replace(/\bHbA1c\b/gi, 'H B ay one C').replace(/\bSp?O2\b/gi, (m) => (m.length > 3 ? 'S P O two' : 'S O two')).replace(/\bnocte\b/gi, 'at night').replace(/\bplts\b/gi, 'platelets')
      .replace(/\b([01]\d|2[0-3])([0-5]\d) ?hrs?\b/gi, (m, h, n) => (h[0] === '0' ? 'oh ' + (h === '00' ? 'oh' : num(+h)) : num(+h)) + ' ' + (n === '00' ? 'hundred' : n[0] === '0' ? 'oh ' + num(+n) : num(+n)) + ' hours')
      .replace(/\b(since) (\d{1,2})\/(\d{1,2})\b(?!\/)/gi, (m, w, d, o, at, all) => (!(+o === 10 && SCORED.test(all)) && +d <= 31 && +o <= 12 && +d && +o ? w + ' the ' + ord(+d) + ' of ' + MON[+o - 1] : m)).replace(/(^|[^\w.])\.(?=\d)/g, '$10.').replace(/(^|\s)([+-])ve\b/gi, (m, x, c) => x + (c === '+' ? 'positive' : 'negative')).replace(/<\s?=?\s?(?=\d)/g, ' less than ').replace(/>\s?=?\s?(?=\d)/g, ' more than ').replace(/(^|\s)\?(?=[a-z])/gi, '$1query ').replace(/\b(1\/2|1\/4|3\/4|\d+)\s?[-–]\s?(\d+(?:\.\d+)?)(?=\s?(?:tablets?|tabs?|capsules?|puffs?|sachets?|mg|mcg|g|ml)\b)/gi, '$1 to $2').replace(/\b(\d{1,2})\/52\b/g, (m, n) => n + (n === '1' ? ' week' : ' weeks')).replace(/\b(rang|rung|ring|ringing|call|called|calling|phone|phoned|phoning|dial|dialled|nhs|via) (111|999|101|119)\b/gi, (m, w, n) => w + ' ' + n.split('').map((x) => ONES[x]).join(' ')).replace(/\bfourty\b/gi, 'forty').replace(/\bthre\b/gi, 'three').replace(/\bninty\b/gi, 'ninety').replace(/\b(ward|bay|bed|room|level|floor|unit|block|gate|zone|clinic|stage|type|grade|seat|row) (\d+)([a-z])\b/gi, (m, w, n, x) => w + ' ' + n + ' ' + x.toUpperCase() + ' ').replace(/[µμ]g\b/g, 'mcg').replace(/\b(\d+),(\d{1,2})(?=\s?(?:mg|mcg|ug|g|kg|ml|l|%|mmol|milligrams?|micrograms?|grams?|millilitres?|tablets?)(?![a-z]))/gi, '$1.$2').replace(/\b0,(?=\d+\b)/g, '0.').replace(/(\d\s?(?:mg|mcg|g|micrograms|milligrams))\s?\/\s?(\d+(?:\.\d+)?\s?ml)/gi, '$1 in $2').replace(/[‘’]/g, "'").replace(/\b(?:https?:\/\/|www\.)\S+/gi, 'a web link').replace(/\S+@\S+\.\S+/g, 'an email address')
      .replace(/[½¼¾⅓⅔]/g, (c) => ' ' + FRAC[c] + ' ').replace(/\b(\d+)\s+(1\/2|1\/4|3\/4|1\/3|2\/3)(?![\d\/])/g, (m, n, f) => num(+n) + ' and ' + (f === '1/2' ? 'a half' : PART[f]))
      .replace(/(^|[^\d\/.])(1\/2|1\/4|3\/4|1\/3|2\/3)(?![\d\/])/g, (m, x, f) => x + PART[f])
      .replace(/\b(\d{1,2})[\/.](\d{1,2})[\/.](\d{4}|\d{2})\b/g, (m, d, o, y) => (+d <= 31 && +o <= 12 && +d && +o ? 'the ' + ord(+d) + ' of ' + MON[+o - 1] + ' ' + year(y) : m))
      .replace(/\b(on|since|until|till|from|by|before|after) (\d{1,2})\/(\d{1,2})\b(?!\/)/gi, (m, w, d, o) => (+d <= 31 && +o <= 12 && +d && +o && +o !== 10 ? w + ' the ' + ord(+d) + ' of ' + MON[+o - 1] : m))
      .replace(/\b(\d{1,2})[:.](\d\d)\s?([ap]\.?m\b\.?)/gi, (m, h, n, x) => (+n < 60 ? clock(h, n) + ' ' + half(x.toLowerCase()) : m)).replace(/\b(\d{1,2})\s?([ap]\.?m\b\.?)(?!\w)/gi, (m, h, x) => num(+h) + ' ' + half(x.toLowerCase()))
      .replace(/(^|\s)@\s*(?=\d)/g, '$1at ').replace(/\b(at|from|until|till|by) (0\d|1\d|2[0-3])([0-5]\d)\b(?!\s?(?:ml|mg|mcg|g|kcal|cal))/gi, (m, w, h, n) => w + ' ' + (h[0] === '0' ? 'oh ' : '') + (h === '00' ? 'oh' : num(+h)) + ' ' + (n === '00' ? 'hundred' : n[0] === '0' ? 'oh ' + num(+n) : num(+n)))
      .replace(/(\S+\s+)?\b(at|around|until|till) (\d{1,2})\.([0-5]\d)\b(?!\s?(?:%|(?:mg|mcg|ug|g|kg|kgs|ml|mls|l|cm|mm|m|mmol|units?|iu|tablets?|tabs?|capsules?|milli\w*|micro\w*|grams?|kilos?|lit\w+|stone|st|lbs?|oz|percent|points?|degrees?|c|f|hours?|hrs?|puffs?|drops?|times)\b|\/\d))/gi, (m, pre = '', w, h, n, at, all) => (!STEPPED.test(all) && +h < 24 && +h > 0 && !/^(inr|ph|hb|crp|tsh|psa|hba1c|potassium|lactate|calcium|magnesium|creatinine|weight|temp|temperature|sugar|sugars|glucose|ketones|score|level|dose)\s/i.test(pre) ? pre + w + ' ' + clock(h, n) : m)).replace(/\b(\d{1,2}):([0-5]\d)\b/g, (m, h, n) => (n === '00' ? num(+h) + " o'clock" : clock(h, n)))
      .replace(/\b(\d{1,2})\/(10|5)\b(?!\/)/g, (m, x, y) => (+x <= +y ? x + ' out of ' + y : m)).replace(/\b(\d{2,3})\/(\d{2,3})\b/g, (m, x, y) => x + (+x > +y && +x >= 60 && +x <= 260 && +y >= 30 && +y <= 160 ? ' over ' : +x === +y ? ' ' : ', ') + y)
      .replace(/(\d)\s?(?:-|–)\s?(?=\d)/g, '$1 to ').replace(/(^|\s)-(?=\d)/g, '$1minus ')
      .replace(/(\b(?:ward|bay|bed|room|level|floor|unit|block|gate|zone|clinic|stage|type|grade|seat|row) )?\b(\d+(?:\.\d+)?)\s?°?\s?c\b/gi, (m, w, n) => (w ? m : n + ' degrees')).replace(/\s*°/g, ' degrees')
      .replace(/(^|\s)[xX]\s?(\d+)\b(?!\s*(?:mg|ml|mcg|g)\b)/g, '$1times $2').replace(/\b(\d+)\s?[x×]\s?(?=\d)/gi, '$1 times ').replace(/\b(\d+)\s?[x×](?=\s|$)/gi, '$1 times')
      .replace(/(\d),(?=\d{3}\b)/g, '$1').replace(/(\d+(?:\.\d+)?)\s?([a-z]+)\b/gi, (m, n, u) => (Object.hasOwn(UNIT, u.toLowerCase()) && !(/^st$/i.test(u) && /(^|[^1])1$/.test(n)) ? n + ' ' + (n === '1' ? UNIT[u.toLowerCase()].replace(/(?<!u)s$/, '') : UNIT[u.toLowerCase()]) : m))
      .replace(/\b(ward|bed|bay|room|phone|tel|telephone|mobile|contact|hospital|nhs|ref|reference|house|flat|batch|lot|order|case|clinic|door|unit|gate|bus|platform|policy|account|serial|prescription) no\.\s?(?=\d)/gi, '$1 number ').replace(/\bno\.(?=\d)/gi, 'no. ').replace(/\bN\/A\b/gi, 'not applicable').replace(/\bw\/o\b/gi, 'without ').replace(/\bw\/\s?/gi, 'with ').replace(/\be\.?g\.?(?=\s|,)/gi, 'for example').replace(/\bi\.e\.?(?=\s|,)/gi, 'that is')
      .replace(/\b(Dr|Mr|Mrs|Ms|Prof)\b\.?(?=\s+[A-Z])/g, (m, w) => ({ Dr: 'Doctor', Mr: 'Mister', Mrs: 'Missis', Ms: 'Miz', Prof: 'Professor' })[w]).replace(/\bdr\b\.?/gi, 'doctor').replace(/\bapprox\b\.?/gi, 'approximately').replace(/\b(appt)\b\.?/gi, 'appointment')
      .replace(/\b(Mon|Tues?|Weds?|Thu|Thurs?|Fri)\b\.?/g, (m, w) => DAYS[w]).replace(/([a-z,] )(Sat|Sun)\b(?=\s*(?:\d|$|[,.]|morning|afternoon|evening|night|and|at))/g, (m, x, w) => x + DAYS[w])
      .replace(/\b(since|in|until|till|by(?! Jan\b)|of|\d(?:st|nd|rd|th)?) (Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sept?|Oct|Nov|Dec)\b(?!')\.?/g, (m, x, w) => x + ' ' + MON.find((k) => k.startsWith(w.slice(0, 3)))).replace(/\b(Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sept?|Oct|Nov|Dec) (?=\d)/g, (m, w) => MON.find((k) => k.startsWith(w.slice(0, 3))) + ' ')
      .replace(/\s=\s/g, ' is ').replace(/\s@\s/g, ' at ');
  }
  function plain(t) {
    return open(t).replace(/[“”"()\[\]*_]/g, ' ').replace(/[–—]/g, ', ').replace(/&/g, ' and ').replace(/\+/g, ' plus ')
      .replace(/£(\d+)\.(\d\d)/g, (m, a, b) => num(+a) + ' pounds ' + num(+b)).replace(/£(\d+)/g, (m, a) => num(+a) + (a === '1' ? ' pound' : ' pounds'))
      .replace(/\b(\d+)(st|nd|rd|th)\b/gi, (m, a) => ord(+a)).replace(/([A-Za-z])(\d)/g, '$1 $2').replace(/(\d)([A-Za-z])/g, '$1 $2')
      .replace(/(\d+)\.(\d+)/g, (m, a, b) => digits(a) + ' point ' + b.split('').map((x) => ONES[x]).join(' ')).replace(/\d+/g, digits).replace(/%/g, ' percent').replace(/[\/-]/g, ' ').replace(/\s+/g, ' ').trim();
  }
  const ACRO = new Set('ibd ibs mri ct pet ecg ekg crp esr uti gp bp iv tv nhs wbc rbc hb fbc lft lfts ufe ed er itu icu hiv tpn ng peg pr bm bmi copd ms me ot pt cns mdt abx otc prn od bd tds qds sos ai uk us usa eu id dvla pip esa dwp'.split(' '));
  const SLIPS = new Set('dont isnt cant wont im ive didnt couldnt wouldnt doesnt havent hasnt wasnt werent arent thats theres abou tere thier teh hte adn nad taht waht'.split(' '));
  const VOW = /[aeiouɪɛɒʌəɑɔʊɜɐæ]/, DET = new Set('a an the my your his her our their this that some any no of'.split(' ')), VRB = new Set("to will can could would should might must may i we you they don't didn't did do can't couldn't won't please and".split(' '));
  function make(dictText, rules, commonText, pairText, keepText, medText) {
    const KEEP = new Set((keepText || '').split('\n'));
    const G = new Map(); for (const l of dictText.split('\n')) { const i = l.indexOf(' '); G.set(l.slice(0, i), l.slice(i + 1)); }
    const C = new Map((commonText || '').split('\n').map((l) => { const i = l.indexOf(' '); return [l.slice(0, i), Number(l.slice(i + 1)) / 10]; })), pairs = new Set((pairText || '').split('\n'));
    const MEDS = (medText || '').split('\n').filter((x) => x.length > 4);
    const ENDS = [['izumab', 'ˈɪzuːmæb'], ['mumab', 'mjuːmæb'], ['umab', 'ˈuːmæb'], ['ximab', 'ˈɪksɪmæb'], ['mab', 'mæb'], ['ciclib', 'sˈaɪklɪb'], ['tinib', 'tɪnɪb'], ['nib', 'nɪb'], ['parib', 'pəɹɪb'], ['statin', 'stˈætɪn'], ['sartan', 'sˈɑːtæn'], ['pril', 'pɹɪl'], ['olol', 'əlɒl'], ['prazole', 'pɹəzəʊl'], ['conazole', 'kˈɒnəzəʊl'], ['azole', 'əzəʊl'], ['cillin', 'sˈɪlɪn'], ['mycin', 'mˈaɪsɪn'], ['floxacin', 'flˈɒksəsɪn'], ['cycline', 'sˈaɪkliːn'], ['platin', 'plˈætɪn'], ['taxel', 'tˈæksəl'], ['tecan', 'tˈiːkən'], ['rubicin', 'ɹˈuːbɪsɪn'], ['gliptin', 'ɡlˈɪptɪn'], ['gliflozin', 'ɡlɪflˈəʊzɪn'], ['glutide', 'ɡlˈuːtaɪd'], ['setron', 'sɪtɹɒn'], ['parin', 'pˈæɹɪn'], ['xaban', 'ksəbæn'], ['zepam', 'zəpæm'], ['azolam', 'ˈæzəlæm'], ['caine', 'keɪn'], ['sone', 'zəʊn'], ['olone', 'ələʊn'], ['prost', 'pɹɒst'], ['triptan', 'tɹˈɪptæn'], ['lukast', 'lˈuːkæst'], ['dipine', 'dɪpiːn'], ['triptyline', 'tɹˈɪptɪliːn'], ['vir', 'vɪə'], ['mide', 'maɪd'], ['tide', 'taɪd'], ['zide', 'zaɪd'], ['terol', 'təɹɒl'], ['dronic', 'dɹˈɒnɪk']];
    const NEAR = {}; ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'].forEach((row, y, all) => [...row].forEach((k, x) => { NEAR[k] = (row[x - 1] || '') + (row[x + 1] || '') + (all[y - 1] ? all[y - 1].slice(x, x + 2) : '') + (all[y + 1] ? (all[y + 1][x - 1] || '') + (all[y + 1][x] || '') : ''); }));
    const mask = (w) => { let m = 0; for (let i = 0; i < w.length; i++) { const c = w.charCodeAt(i) - 97; if (c >= 0) m |= 1 << c; } return m; };
    const bits = (n) => { let k = 0; while (n) { n &= n - 1; k++; } return k; };
    const LIST = []; for (const [w, f] of C) (LIST[w.length] = LIST[w.length] || []).push([w, f, mask(w)]);
    const MEDM = MEDS.map((w) => [w, mask(w)]);
    function* near(l, max) { const m = mask(l), room = Math.floor(max / 0.7) * 2; for (let n = Math.max(1, l.length - 5); n <= l.length + 5; n++) for (const e of LIST[n] || []) if (bits(e[2] ^ m) <= room) yield e; }
    function apart(a, b, max) {
      const n = a.length, m = b.length; if (Math.abs(n - m) > max + 0.5) return 9;
      let p2 = null, p = Array.from({ length: m + 1 }, (_, j) => j * 0.85);
      for (let i = 1; i <= n; i++) {
        const q = [i * 0.9]; let low = q[0];
        for (let j = 1; j <= m; j++) {
          const x = a[i - 1], y = b[j - 1];
          let v = Math.min(p[j - 1] + (x === y ? 0 : (NEAR[x] || '').includes(y) ? 0.75 : /[aeiou]/.test(x) && /[aeiou]/.test(y) ? 0.8 : 1.15), p[j] + (x === a[i - 2] ? 0.5 : 0.9), q[j - 1] + (y === "'" ? 0.2 : y === b[j - 2] ? 0.5 : 0.85));
          if (p2 && x === b[j - 2] && a[i - 2] === y) v = Math.min(v, p2[j - 2] + 0.7);
          q.push(v); low = Math.min(low, v);
        }
        if (low > max) return 9; p2 = p; p = q;
      }
      return p[m];
    }
    const HEALTH = new Set('sputum polyp polyps fistula fistulas phlegm retch retched retching queasy mange bile gout stent stents lesion lesions spleen colon sinus rectal anal lymph node nodes graft drip gauze canker boils scab scabs welt welts itchy achy gassy groggy woozy wheezy phlegmy bloaty stool stools bowel bowels pus stye hives thrush sepsis colic reflux tremor tremors spasm spasms'.split(' '));
    function rareSlip(l, w, before, after) {
      if (!C.size || l.length < 3 || C.has(l) || KEEP.has(l) || HEALTH.has(l) || /[A-Z]/.test(w)) return null;
      let best = null, top = -99;
      for (const [x, f] of near(l, 1)) {
        if (f < 4.7 || x.length < Math.min(l.length, 4)) continue;
        const d = apart(l, x, 1); if (d > 1) continue;
        const fit = (pairs.has(before + ' ' + x) ? 1 : 0) + (pairs.has(x + ' ' + after) ? 1 : 0), s = f - d * 2.6 + fit * 1.6;
        if ((l.length < 4 || x.length < 4 ? fit : f >= 5.3 || fit) && s > top) { top = s; best = x; }
      }
      return best;
    }
    function meant(l, before, after, dose, taken) {
      if (!C.size || l.length < 3 && !/^(im|teh)$/.test(l)) return null;
      if (dose) return null;
      const max = l.length <= 4 ? 1.7 : l.length <= 7 ? 1.9 : 2.6; let best = null, top = -99, far = 9;
      const kept = (w) => { let k = 0; for (const x of w) if (x === l[k]) k++; return k === l.length; };
      for (const [w, f] of near(l, max)) {
        const d = apart(l, w, max); if (d > max) continue;
        if (taken && f < 4.5 && !pairs.has(before + ' ' + w)) continue;
        const s = f - d * 2.6 - (w[0] !== l[0] ? 1 : 0) + (pairs.has(before + ' ' + w) ? 1.6 : 0) + (pairs.has(w + ' ' + after) ? 1.6 : 0) + (kept(w) ? 0.9 : 0) - (w.length < l.length ? 0.8 : 0);
        if (s > top) { top = s; best = w; far = d; }
      }
      const lm = mask(l);
      if (l.length > 4 && MEDM.some(([x, xm]) => { if (bits(xm ^ lm) > 8) return false; const d = apart(l, x, 2.7); return d <= x.length / 3 && d <= far + 0.4; })) return null;
      return best && (l.length >= 7 ? far <= l.length * 0.22 : top > 0.6 || far <= l.length * 0.27) ? best : null;
    }
    const said = (p) => p.replace(/[AIWYQOʤʧᵊᵻ]/g, (c) => MP[c]);
    const W = [[0, 0], [0, 1], [1, 1], [1, 2], [2, 2], [2, 3], [3, 3], [4, 4]];
    function soundOut(w) {
      const e = ENDS.find(([x]) => w.length > x.length + 1 && w.endsWith(x));
      if (e && /[aeiouy]/.test(w.slice(0, -e[0].length))) { const a = soundOut(w.slice(0, -e[0].length)); return (/ˈ/.test(e[1]) ? a.replace('ˈ', 'ˌ') : a) + e[1]; }
      if (!/[aeiouy]/.test(w)) return [...w].map((c) => LET[c] || '').join('');
      const s = '####' + w + '####', bits = [];
      for (let i = 0; i < w.length; i++) {
        let x = ''; for (let k = 7; k >= 0; k--) { const y = rules[k + s.slice(i + 4 - W[k][0], i + 5 + W[k][1])]; if (y !== undefined) { x = y; break; } }
        if (w[i] === 'r' && !x && !/[aeiouy]/.test(w[i - 1] || 'b')) x = 'ɹ';
        bits.push(said(x));
      }
      if (!bits.some((b) => VOW.test(b))) { const i = w.search(/[aeiouy]/); bits[i] = { a: 'æ', e: 'ɛ', i: 'ɪ', o: 'ɒ', u: 'ʌ', y: 'i' }[w[i]]; if (w.length > 3 && i === w.length - 1) bits.splice(i, 0, 'ə'); }
      let p = bits.join('').replace(/([pbtdkɡfs])ɹ(?=[pbtdkɡmnfsz])/g, '$1ɹɪ');
      const v = []; const re = /(?:eɪ|aɪ|aʊ|ɔɪ|əʊ|[iuɑɔɜɛ]ː?|[ɪɒʌʊæa])/g; let m; while ((m = re.exec(p))) v.push(m.index);
      if (!v.length) return p.replace(/ə/, 'ˈə');
      const at = v[v.length >= 4 ? v.length - 3 : 0]; return p.slice(0, at) + 'ˈ' + p.slice(at);
    }
    function find(l, sure) {
      if (OWN[l]) return OWN[l]; if (G.has(l)) return G.get(l);
      const pick = (x) => x && x.split('|')[0], last = (b) => said(b).slice(-1);
      if (l.endsWith('ed') && l.length > 4) for (const r of [l.slice(0, -2), l.slice(0, -1), l.at(-3) === l.at(-4) ? l.slice(0, -3) : '']) { const b = pick(G.get(r)); if (b && (!sure || C.has(r))) return b + (/[td]/.test(last(b)) ? 'ɪd' : /[pkfsʃθ]/.test(last(b)) ? 't' : 'd'); }
      for (const e of ["'s", 's']) if (l.endsWith(e)) { const b = pick(OWN[l.slice(0, -e.length)] || G.get(l.slice(0, -e.length))); if (b) return b + (/[ptkfθ]/.test(last(b)) ? 's' : 'z'); }
      if (l.endsWith('ing') && l.length > 5) for (const r of [l.slice(0, -3), l.slice(0, -3) + 'e', l.at(-4) === l.at(-5) ? l.slice(0, -4) : '']) { const b = pick(G.get(r)); if (b) return b + (/[ɔɑɜ]ː$|ə$/.test(b) ? 'ɹ' : '') + 'ɪŋ'; }
      return null;
    }
    const has = (c, re) => c.some((x) => re.test(x));
    function twoWays(l, all, at) {
      let from = at, to = at; while (from > 0 && at - from < 9 && !/^(and|but|so|then|because)$/.test(all[from - 1])) from--; while (to < all.length - 1 && !/^(and|but|so|then|because)$/.test(all[to + 1])) to++;
      const c = all.slice(from, to + 1), i = at - from;
      const b = c[i - 1] || '', a = c[i + 1] || '', bb = c[i - 2] || '';
      const base = /^(to|will|can|could|would|should|might|must|don't|didn't|did|can't|couldn't|cannot|please)$/;
      if (l === 'read') return base.test(b) || (/^(still|often|usually|always|just)$/.test(b) && !has(c, /^(last|yesterday|ago)$/)) || has(c.slice(i), /^(every|most|tomorrow)$/) || (!b && !has(c, /^(yesterday|last|today|earlier)$/)) || /^(a|the|good|quick)$/.test(b) ? 'ɹˈiːd' : 'ɹˈɛd';
      if (l === 'live') return /^(music|tv|show|game|match|stream|band|event|performance|broadcast|updates?|chat|theatre)$/.test(a) || /^(went|go|going|goes|was|is)$/.test(b) ? 'lˈaɪv' : 'lˈɪv';
      if (l === 'close') return /^(to|by|friends?|family|together|enough|relatives?|call|contact|up)$/.test(a) && !(a === 'up' && base.test(b)) || /^(very|so|too|quite|really|pretty|are|is|were|was|get|got|getting)$/.test(b) ? 'klˈəʊs' : 'klˈəʊz';
      if (l === 'tear') return /^(rolled|ran|fell|gas|duct|ducts|in)$/.test(a) && a !== 'in' || (a === 'in' && /^(my|her|his|your)$/.test(c[i + 2] || '') && /^eyes?$/.test(c[i + 3] || '')) ? 'tˈɪə' : 'tˈeə';
      if (l === 'tears') return /^(it|he|she|skin|which|that)$/.test(b) || /^(easily|open|up)$/.test(a) ? 'tˈeəz' : 'tˈɪəz';
      if (l === 'wound') return /^(up|down|round|around|itself)$/.test(a) && !DET.has(b) ? 'wˈaʊnd' : 'wˈuːnd';
      if (l === 'wind') return b === 'to' || (/^(up|down)$/.test(a) && !DET.has(b)) || b === 'winds' ? 'wˈaɪnd' : 'wˈɪnd';
      if (l === 'lead') return /^(pipes?|paint|weights?|vest|apron|poisoning|pencil)$/.test(a) ? 'lˈɛd' : 'lˈiːd';
      if (l === 'used') return a === 'to' && !/^(was|is|be|been|were|are)$/.test(b) ? 'jˈuːst' : 'jˈuːzd';
      if (l === 'use') return DET.has(b) || /^(in|make|more|less|daily|regular)$/.test(b) ? 'jˈuːs' : 'jˈuːz';
      if (l === 'row') return 'ɹˈəʊ'; if (l === 'bow') return DET.has(b) ? 'bˈəʊ' : 'bˈaʊ';
      if (l === 'minute') return /^(amounts?|traces?|quantity|detail)$/.test(a) ? 'maɪnjˈuːt' : 'mˈɪnɪt';
      return null;
    }
    const UNITS = /^(milligrams|micrograms|millilitres|tablets?|capsules?|puffs?|drops?|patch|patches|sachets?|injections?)$/;
    function byDose(c, i) {
      let k = i + 1; while (k < c.length && k < i + 7 && (NUMS.has(c[k]) || c[k] === 'and') && !UNITS.test(c[k])) k++;
      if (UNITS.test(c[k] || '')) return true;
      return UNITS.test(c[i - 1] || '') || (c[i - 1] === 'of' && UNITS.test(c[i - 2] || ''));
    }
    const SPELT = new Set('prn abx tds qds bd hdu icu itu ivs ivabx nbm nkda dnar dnacpr rbc wbc fbc crp ecg nhs gtn msu sob'.split(' ')), ASIS = new Set('neuts neut resus bloods obs meds sats cannula stoma chemo onc haem haemo titrate titrated titrates titrating titration'.split(' '));
    const spell = (l) => [...l].map((x) => LET[x]).join('');
    function word(w, c, i) {
      const l = w.toLowerCase(), named = /^[A-Z]/.test(w) && !c.shout;
      if (/^[A-Z]{2,4}s$/.test(w) && !find(l)) return { p: spell(w.slice(0, -1).toLowerCase()) + 'z' };
      if (SPELT.has(l) && !find(l, true)) return { p: spell(l) };
      if (OWN[l]) return { p: OWN[l] };
      if (WEAK[l] && !(l === 'a' && w === 'A' && i)) return { p: WEAK[l] };
      if (w.length === 1 && !/[aiAI]/.test(w)) return { p: LET[l] };
      if (w.length > 1 && w.length < 5 && w === w.toUpperCase() && !/'/.test(w) && (ACRO.has(l) || !/[aeiouy]/i.test(w) || (l !== 'picc' && !c.shout && !(C.get(l) >= 4.2)))) return { p: [...l].map((x) => LET[x]).join(''), };
      const two = twoWays(l, c, i); if (two) return { p: two, two: true };
      const next = c[i + 1] || '', dose = byDose(c, i);
      let f = find(l, true); const fix = !f && (KEEP.has(l) || ASIS.has(l)) || (!f && named && !SLIPS.has(l) && (i || w === w.toUpperCase())) ? null : !f || SLIPS.has(l) ? meant(l, c[i - 1] || '', next, dose, [c[i - 1], c[i - 2]].some((x) => /^(took|take|taken|taking|takes|prescribed|started|stopped|on|given|gave|had|dose|swallowed)$/.test(x || ''))) : dose ? null : rareSlip(l, w, c[i - 1] || '', next);
      if (fix && fix !== l && !(named && !SLIPS.has(l) && apart(l, fix, 1.2) > 1.2)) { c[i] = fix; return { ...word(fix, c, i), fix }; }
      f = f || find(l); if (!f) return { p: soundOut(l.replace(/'/g, '')), guess: true };
      const v = f.split('|'), b = c[i - 1] || '', alt = (t) => { const x = v.slice(1).find((y) => y[0] === t); return x && x.slice(1); };
      return { p: said((DET.has(b) ? alt('N') : VRB.has(b) ? alt('V') : null) || v[0]) };
    }
    const NUMS = new Set([...ONES, ...TENS, 'hundred', 'thousand', 'half', 'point', 'percent', ...Object.values(UNIT)]);
    const ACT = /^(took|felt|woke|went|had|slept|managed|ate|got|came|stayed|tried|drank|rang|called|spoke|saw|walked|started|stopped|was|were|is|are|did|made|sat|lay|couldn't|didn't|can't|been|needed|rested|cooked|played|watched)$/;
    const LEAN = new Set("i me him us them you he she it we they who that which what a an the my your his her our their its this these those some any no not never to of in on at by for from with into about than as if and but or so then because when while after before until where how just still also really very too quite bit only had has have is are was were be been am do did does can could will would should might must didn't don't couldn't can't wasn't isn't".split(' '));
    function breath(toks, k, since, rest, prev) {
      const t = toks[k].toLowerCase(), b = prev || (toks[k - 1] || '').toLowerCase(), bb = (toks[k - 2] || '').toLowerCase(), a = (toks[k + 1] || '').toLowerCase();
      if (!since || /^(no|not|never|nor|without)$/.test(b) || NUMS.has(b) || NUMS.has(t) || NUMS.has(a)) return false;
      if (since >= 6 && rest >= 3 && /^(and|but|because|so|then|which|when)$/.test(t)) return !/^(and|but|so|then|just|only|or|even|is|was)$/.test(b);
      if (since < 3 || rest < 2 || LEAN.has(b)) return false;
      const run = toks.slice(k - since, k).map((x) => x.toLowerCase()), last = run.findLastIndex((x) => ACT.test(x)), joins = (x) => /^(and|but|because|that|when|if|after|before|while|until|or|which|who|to|than|as)$/.test(x);
      if (last < 0 || run.slice(last + 1).some(joins)) return false;
      if (/^(i|he|she|we|they)$/.test(t)) return !/^(a|an|the|my|this|that|some|those|these)$/.test(bb) && a !== 'think';
      if (/^(i|we|he|she|they)$/.test(run[last - 1] || '') && !joins(run[last - 2] || 'and') && last === run.length - 1) return false;
      return ACT.test(t) && !/^(was|were|is|are|been|made|did|got|started|stopped)$/.test(t);
    }
    function say(sent) {
      const toks = plain(sent).match(/[A-Za-z]+(?:'[A-Za-z]+)*|[,.:;?!]/g) || [], c = toks.filter((t) => /[A-Za-z]/.test(t)).map((t) => t.toLowerCase()), out = [], guessed = [], chosen = [], fixed = [], breaths = [];
      c.shout = toks.filter((t) => /^[A-Z]{3,}$/.test(t)).length > c.length * 0.6 && c.length > 2;
      let i = 0, since = 0;
      toks.forEach((t, k) => {
        if (!/[A-Za-z]/.test(t)) { if (out.length && !/^[,.:;?!]$/.test(out.at(-1))) out.push(t); since = 0; return; }
        const left = toks.slice(k).findIndex((x) => !/[A-Za-z]/.test(x)), rest = left < 0 ? toks.length - k : left;
        if (breath(toks, k, since, rest, since ? c[i - 1] : '')) { out.push(','); since = 0; breaths.push(t); }
        const r = word(t, c, i); i++; since++; if (r.guess) guessed.push(t); if (r.fix) fixed.push([t, r.fix]); if (r.two) chosen.push(t);
        if (out.length) out.push(' '); out.push(r.p);
      });
      if (!/^[.?!]$/.test(out.at(-1))) { if (/^[,:;]$/.test(out.at(-1))) out.pop(); out.push('.'); }
      let s = out.join('').replace(/ə(?=ː)/g, 'ɜ').replace(/a(?![ɪʊ])/g, 'æ').replace('ˈaʊt ɒv', 'ˌaʊtəv').replace(/ɛə|ɛː/g, 'eə');
      const V2 = "(?= [ˈˌ]?[aeiouɪɛɒʌəɑɔʊɜɐæ])";
      s = s.replace(new RegExp('ɔː' + V2, 'g'), 'ɔːɹ').replace(new RegExp('(^|[^eðt])ə' + V2, 'g'), '$1əɹ').replace(new RegExp('( |^)təɹ?' + V2, 'g'), '$1tʊ').replace(new RegExp('([^ ])tə' + V2, 'g'), '$1təɹ');
      s = s.replace(/([^ e])ə(?=[.,:;?!]| |$)/g, '$1ɐ').replace(/(^| )(ð|f|t)ɐ/g, '$1$2ə').replace(/ðə (?=[ˈˌ]?[aeiouɪɛɒʌəɑɔʊɜæ])/g, 'ðɪ ').replace(/!/g, '.');
      s = s.replace(/^juː(?= )/, 'jˈuː');
      return { s, guessed, chosen, fixed, breaths };
    }
    const split = (t) => (open(t).match(/[^.!?\n]+(?:\.(?=\d)[^.!?\n]+)*[.!?]*/g) || []).map((x) => x.trim()).filter((x) => /[A-Za-z0-9]/.test(x));
    const PART = { a: 'ə', uh: 'ə', ah: 'ɑː', oh: 'əʊ', o: 'əʊ', oo: 'uː', ee: 'iː', e: 'iː', eye: 'aɪ', i: 'ɪ', ay: 'eɪ', ow: 'aʊ', er: 'ə', or: 'ɔː', aw: 'ɔː', ih: 'ɪ', eh: 'ɛ', u: 'uː', y: 'ɪ' };
    const bit = (l, on) => {
      if (/[^e]ee$/.test(l)) { const b = l.slice(0, -2); return (/[aeiouy]/.test(b) ? bit(b) : soundOut(b + 'o').replace(/[ˈˌ]/g, '').replace(/[əæaeiouɪɛɒʌɑɔʊɜɐː]+$/, '')) + 'iː'; }
      const f = find(l), p = f ? said(f.split('|')[0]) : ''; return p && !(on && /ə(?!ʊ)/.test(p)) ? p : soundOut(l);
    };
    function asTyped(t) {
      const bits = String(t || '').split(/[^A-Za-z']+/).filter(Boolean); if (!bits.length) return '';
      if (bits.length === 1) { const l = bits[0].toLowerCase().replace(/'/g, ''); return bit(l); }
      const loud = bits.map((b) => b.length > 1 && b === b.toUpperCase()), some = loud.some(Boolean);
      return bits.map((b, k) => {
        const l = b.toLowerCase().replace(/'/g, ''), on = some ? loud[k] : k === 0, weak = !on && /^[bcdfghjklmnprstvwz]a$/.test(l);
        const f = PART[l] || (weak ? { c: 'k', j: 'dʒ', g: 'ɡ', r: 'ɹ' }[l[0]] || l[0] : null);
        const p = (weak ? f + 'ə' : f || bit(l, on)).replace(/[ˈˌ]/g, '');
        if (on && !/[aeiouɪɛɒʌɑɔʊɜæ]/.test(p)) return p.replace('ə', 'ˈ' + ({ a: 'æ', e: 'ɛ', i: 'ɪ', o: 'ɒ', u: 'ʌ' }[(l.match(/[aeiou]/) || [])[0]] || 'ʌ'));
        return on ? p.replace(/(?=[aeiouɪɛɒʌəɑɔʊɜɐæ])/, 'ˈ') : p;
      }).join('');
    }
    let OWN = {}, STAND = [];
    function own(names) {
      OWN = {}; STAND = [];
      Object.entries(names).slice(0, 80).forEach(([n, t], k) => {
        const tail = /^\D*(\d+)/.exec(n), whole = tail && String(t).toLowerCase().replace(/[^a-z]+/g, ' ').trim().endsWith(digits(tail[1])), nm = (whole ? tail[0] : n.replace(/\s*\d.*$/, '')).trim(), p = asTyped(t); if (nm.length < 2 || !p) return;
        const key = 'zq' + String.fromCharCode(97 + Math.floor(k / 26), 97 + (k % 26));
        OWN[key] = p; STAND.push([new RegExp('(^|[^A-Za-z])' + nm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![A-Za-z])', 'gi'), '$1' + key, nm.length]);
      });
      STAND.sort((a, b) => b[2] - a[2]);
    }
    const named = (t) => STAND.reduce((x, [re, to]) => x.replace(re, to), t);
    return { say, split, own, named, asTyped, soundOut, rareSlip, common: C, hits: (w) => near(w, 1), near: (a, b) => apart(a, b, 1) <= 1 };
  }
  root.makeWords = make;
})(typeof self !== 'undefined' ? self : globalThis);
if (typeof module !== 'undefined') module.exports = globalThis.makeWords || self.makeWords;
