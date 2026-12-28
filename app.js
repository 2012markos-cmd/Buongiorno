/* Buongiorno! Sveglia e routine del mattino. */
var BRANI = [
  ['carillon-k331', 'Mozart, tema K 331 (carillon)'], ['tema-k331', 'Mozart, tema K 331 (piano dolce)'],
  ['andante-k545', 'Mozart, Andante K 545 (calmo)'], ['allegro-k545', 'Mozart, Allegro K 545 (allegro)'],
  ['allegro-k333', 'Mozart, Allegro K 333 (sereno)'], ['rondo-k545', 'Mozart, Rondò K 545 (saltellante)'],
  ['allegretto-k330', 'Mozart, Allegretto K 330 (brioso)'], ['marcia-turca-k331', 'Mozart, Marcia turca (energico)']
];
var GIORNI = ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato'];
function predefinite() {
  return {
    nome: '', giorni: [1, 2, 3, 4, 5], vacanzaFino: '', mie: [],
    fasi: [
      { id: 'sveglia', ora: '06:45', icona: '🌅', titolo: 'Svegliarsi', cose: ['Aprire gli occhi', 'Stiracchiarsi'],
        testo: 'Buongiorno, tesoro. È ora di svegliarsi. Fai un bel respiro, stiracchiati piano piano, e apri gli occhi.',
        ripeti: 5, testoRipeti: "Su, tesoro, è ora di aprire gli occhi. Metti un piede fuori dal letto, poi l'altro.",
        prima: 0, testoPrima: '', musica: 'carillon-k331', volume: 60, durata: 0, attesa: 30 },
      { id: 'bagno', ora: '07:00', icona: '🛁', titolo: 'In bagno', cose: ['Fare pipì', 'Fare il bidet'],
        testo: 'Adesso è ora di alzarsi e andare in bagno. Ricordati di fare pipì, e poi il bidet.',
        ripeti: 0, testoRipeti: '', prima: 3, testoPrima: 'Tra {min} è ora di alzarsi e andare in bagno.',
        musica: 'allegro-k333', volume: 45, durata: 0, attesa: 2 },
      { id: 'vestirsi', ora: '07:10', icona: '👕', titolo: 'Vestirsi', cose: ['Maglia e pantaloni', 'Calze'],
        testo: 'Ora è il momento di vestirsi. Un pezzo alla volta, senza fermarti.',
        ripeti: 0, testoRipeti: '', prima: 3, testoPrima: 'Tra {min} è ora di vestirsi. Finisci con calma in bagno.',
        musica: 'allegro-k545', volume: 45, durata: 0, attesa: 2 },
      { id: 'colazione', ora: '07:20', icona: '🥣', titolo: 'Colazione', cose: ['Mangiare', 'Bere'],
        testo: 'La colazione ti aspetta! Siediti a tavola e mangia con calma.',
        ripeti: 0, testoRipeti: '', prima: 3, testoPrima: 'Tra {min} si fa colazione. Finisci di vestirti.',
        musica: 'andante-k545', volume: 35, durata: 0, attesa: 2 },
      { id: 'denti', ora: '07:35', icona: '🪥', titolo: 'Denti e ultimi ritocchi', cose: ['Lavare i denti', 'Finire di prepararsi'],
        testo: 'Adesso lava bene i denti, e poi finisci di prepararti.',
        ripeti: 0, testoRipeti: '', prima: 3, testoPrima: 'Tra {min} è ora di lavarsi i denti. Finisci la colazione.',
        musica: 'rondo-k545', volume: 45, durata: 0, attesa: 2 },
      { id: 'uscire', ora: '07:45', icona: '🎒', titolo: 'Si esce!', cose: ['Scarpe', 'Giacca', 'Zaino'],
        testo: 'È ora di uscire! Scarpe, giacca, zaino in spalla, e via. Buona giornata a scuola, tesoro!',
        ripeti: 0, testoRipeti: '', prima: 3, testoPrima: 'Tra {min} si esce di casa. Prepara scarpe, giacca e zaino.',
        musica: 'marcia-turca-k331', volume: 55, durata: 0, attesa: 2 }
    ]
  };
}
var BRAVA = ['Bravissima! Hai finito tutto.', 'Ottimo lavoro! Sei proprio in orario.', 'Che brava! Anche questa è fatta.'];
var CODA_MIN = 10; // minuti dopo l'ultima fase prima di chiudere la routine

function carica(k, d) { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } }
function salva(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
var S = carica('impostazioni', null) || predefinite();
var stelle = carica('stelle', {});       // { "2026-12-28": ["sveglia", ...] }
var fatte = carica('fatte', {});         // { giorno, voci: {faseId:[indici]} }
var attiva = false, vista = 'casa', prova = null, corrente = null, ricordo = {}, conferma = {};
function salvaImp() { ordina(); salva('impostazioni', S); }
function ordina() { S.fasi.sort(function (a, b) { return a.ora < b.ora ? -1 : a.ora > b.ora ? 1 : 0; }); }

/* ---------- tempo ---------- */
function adesso() { return prova ? new Date(Date.now() + prova.scarto) : new Date(); }
function giornoISO(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
function alle(d, ora) { var p = ora.split(':'), r = new Date(d); r.setHours(+p[0], +p[1], 0, 0); return r; }
function oraBella(o) { return o.replace(/^0/, ''); }
function hhmm(d) { return d.getHours() + ':' + ('0' + d.getMinutes()).slice(-2); }
function diScuola(d) { return S.giorni.indexOf(d.getDay()) >= 0 && !(S.vacanzaFino && giornoISO(d) <= S.vacanzaFino); }
function fineRoutine(d) { return new Date(alle(d, S.fasi[S.fasi.length - 1].ora).getTime() + CODA_MIN * 60000); }
function prossimoGiorno() {
  var n = adesso();
  if (!S.fasi.length) return null;
  for (var i = 0; i < 400; i++) {
    var d = new Date(n.getFullYear(), n.getMonth(), n.getDate() + i);
    if (diScuola(d) && fineRoutine(d) > n) return d;
  }
  return null;
}
function diciGiorno(d) {
  var n = adesso(), oggi = new Date(n.getFullYear(), n.getMonth(), n.getDate()), k = Math.round((d - oggi) / 864e5);
  if (k === 0) return 'Oggi';
  if (k === 1) return 'Domani';
  return GIORNI[d.getDay()].replace(/^./, function (c) { return c.toUpperCase(); }) + ' ' + d.getDate() + ' ' + d.toLocaleDateString('it-IT', { month: 'long' });
}
function minuti(n) { return n === 1 ? 'un minuto' : n + ' minuti'; }
function testoPrima(f) { return f.testoPrima.replace(/\{min\}/g, minuti(f.prima)); }

/* ---------- motore ---------- */
function tick() {
  if (attiva || prova) motore();
  aggiorna();
}
function motore() {
  if (prova && prova.finita) return;
  if (!Audio2.pronto()) Audio2.riprendi();
  var n = adesso(), oggi = new Date(n.getFullYear(), n.getMonth(), n.getDate());
  if (!S.fasi.length) return;
  var valido = prova || diScuola(oggi), idx = -1;
  if (valido && n < fineRoutine(oggi)) S.fasi.forEach(function (f, i) { if (alle(oggi, f.ora) <= n) idx = i; });
  if (idx < 0) {
    if (vista === 'mattina') finisci();
    return;
  }
  var f = S.fasi[idx], g = giornoISO(oggi);
  if (fatte.giorno !== g || (prova && !prova.pulita)) { fatte = { giorno: g, voci: {} }; if (prova) prova.pulita = true; else salva('fatte', fatte); }
  if (!corrente || corrente.id !== f.id || corrente.giorno !== g) return entra(f, g, n - alle(oggi, f.ora));

  // preavviso della fase successiva
  var dopo = S.fasi[idx + 1];
  if (dopo && dopo.prima > 0) {
    var t = alle(oggi, dopo.ora).getTime() - dopo.prima * 60000, k = g + dopo.id;
    if (n >= t && !ricordo[k] && t > alle(oggi, f.ora).getTime()) {
      ricordo[k] = 1;
      if (n - t < 60000) { corrente.detto = n.getTime(); Audio2.parla(testoPrima(dopo), 'reg:' + dopo.id + ':prima'); }
    }
  }
  // ripetizione finche non tocca "Fatto"
  if (!prova && f.ripeti > 0 && !tuttoFatto(f) && n.getTime() - corrente.detto >= f.ripeti * 60000 && !Audio2.parlando()) {
    corrente.detto = n.getTime(); Audio2.parla(f.testoRipeti || f.testo, 'reg:' + f.id + ':ripeti');
  }
  // durata della musica
  if (f.durata > 0 && !corrente.zitta && Date.now() - corrente.inizio > f.durata * 60000) { corrente.zitta = true; Audio2.fermaMusica(5); }
  if (prova) saltaAvanti(n, oggi, idx);
}
function entra(f, g, ritardo) {
  var subito = prova || ritardo > 60000, attesa = subito ? Math.min(f.attesa, 6) : f.attesa;
  corrente = { id: f.id, giorno: g, inizio: Date.now(), detto: adesso().getTime() + attesa * 1000, voce: true };
  vista = 'mattina'; disegna();
  Audio2.musica(f.musica, f.volume, Math.max(3, attesa));
  var c = corrente;
  setTimeout(function () {
    if (corrente !== c) return;
    Audio2.parla(f.testo, 'reg:' + f.id + ':testo').then(function () { c.voce = false; c.finita = Date.now(); });
  }, attesa * 1000);
}
function saltaAvanti(n, oggi, idx) {
  if (corrente.voce || Audio2.parlando()) { prova.quiete = Date.now(); return; }
  if (Date.now() - prova.quiete < 5000) return;
  var prossimi = [];
  S.fasi.forEach(function (f, i) {
    if (i <= idx) return;
    var t = alle(oggi, f.ora).getTime(); prossimi.push(t);
    if (i === idx + 1 && f.prima > 0 && !ricordo[giornoISO(oggi) + f.id]) prossimi.push(t - f.prima * 60000);
  });
  prossimi = prossimi.filter(function (t) { return t > n; });
  if (!prossimi.length) return finisci();
  prova.scarto += Math.min.apply(null, prossimi) - n.getTime() - 1500; prova.quiete = Date.now();
}
function finisci() {
  if (prova) prova.finita = true;
  Audio2.fermaMusica(4); corrente = null; vista = 'fine'; disegna();
  setTimeout(function () { if (vista === 'fine') chiudiFine(); }, prova ? 12000 : 120000);
}
function chiudiFine() {
  if (prova) { esciProva(); return; }
  vista = attiva ? 'notte' : 'casa'; disegna();
}
function accendi() {
  Audio2.sblocca(); Audio2.restaSveglio();
  attiva = true; salva('attiva', true); corrente = null; ricordo = {};
  vista = 'notte'; disegna();
  var n = adesso(), g = prossimoGiorno();
  // se la routine e' gia' in corso il motore entra subito nella fase giusta
  if (g && !(giornoISO(g) === giornoISO(n) && alle(g, S.fasi[0].ora) <= n)) {
    if ((n.getHours() >= 17 && diciGiorno(g) === 'Domani') || (n.getHours() < 4 && diciGiorno(g) === 'Oggi')) Audio2.parla('Buonanotte, tesoro. Domani mattina ti sveglio io.');
    else Audio2.parla('Ciao! Sono la voce che ti accompagna la mattina.');
  }
}
function spegni() {
  attiva = false; salva('attiva', false); corrente = null;
  Audio2.zitta(); Audio2.fermaMusica(1); Audio2.lasciaDormire(); vista = 'casa'; disegna();
}
function avviaProva() {
  Audio2.sblocca(); Audio2.restaSveglio(); ricordo = {}; corrente = null;
  prova = { vecchie: fatte, quiete: Date.now(), scarto: 0 };
  prova.scarto = alle(new Date(), S.fasi[0].ora).getTime() - Date.now() + 200;
  vista = 'mattina'; tick();
}
function esciProva() {
  fatte = prova.vecchie; prova = null; corrente = null; ricordo = {};
  Audio2.zitta(); Audio2.fermaMusica(1); if (!attiva) Audio2.lasciaDormire(); vista = 'casa'; disegna();
}
function voci(f) { return (fatte.voci && fatte.voci[f.id]) || []; }
function tuttoFatto(f) { var v = voci(f); return f.cose.length ? f.cose.every(function (_, i) { return v.indexOf(i) >= 0; }) : v.indexOf(-1) >= 0; }
function spunta(f, i) {
  var v = voci(f).slice(), era = tuttoFatto(f), p = v.indexOf(i);
  if (p >= 0) v.splice(p, 1); else v.push(i);
  fatte.voci[f.id] = v; dopoSpunta(f, era);
}
function spuntaTutto(f) {
  var era = tuttoFatto(f);
  fatte.voci[f.id] = f.cose.length ? f.cose.map(function (_, i) { return i; }) : [-1]; dopoSpunta(f, era);
}
function dopoSpunta(f, era) {
  var ora = tuttoFatto(f);
  if (!prova) {
    salva('fatte', fatte);
    var g = fatte.giorno, l = (stelle[g] || []).filter(function (x) { return x !== f.id; });
    if (ora) l.push(f.id); stelle[g] = l; salva('stelle', stelle);
  }
  if (ora && !era) Audio2.parla(BRAVA[Math.floor(Math.random() * BRAVA.length)]);
  disegna();
}

/* ---------- disegno ---------- */
var app = document.getElementById('app');
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
function mescola(a, b, t) {
  function p(h) { return [1, 3, 5].map(function (i) { return parseInt(h.substr(i, 2), 16); }); }
  var x = p(a), y = p(b); return 'rgb(' + x.map(function (v, i) { return Math.round(v + (y[i] - v) * t); }).join(',') + ')';
}
// Il cielo si schiarisce con l'avanzare della mattina
var CIELI = [[0, '#2a2e6e', '#e58a7b'], [.25, '#4c5fb0', '#f7b58a'], [.5, '#6fa3dc', '#fbd9a5'], [1, '#6cc0ee', '#dff3f7']];
function cielo(f) {
  for (var i = 0; i < CIELI.length - 1; i++) if (f <= CIELI[i + 1][0]) {
    var a = CIELI[i], b = CIELI[i + 1], t = (f - a[0]) / (b[0] - a[0]);
    return [mescola(a[1], b[1], t), mescola(a[2], b[2], t)];
  }
  return CIELI[3].slice(1);
}
function punto(f) { return [70 + 860 * f, 262 - 185 * Math.sin(f * Math.PI / 2)]; }
function arco(fr) {
  var a = S.fasi, t0 = alle(new Date(), a[0].ora), t1 = alle(new Date(), a[a.length - 1].ora), sp = Math.max(1, t1 - t0), d = '', i, s = '';
  for (i = 0; i <= 40; i++) { var p = punto(i / 40); d += (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1); }
  s = '<svg class="arco" viewBox="0 0 1000 345" aria-hidden="true"><path d="' + d + '" class="via"/>';
  if (fr >= 0) s += '<g id="sole"><circle r="54" class="alone"/><circle r="43" class="disco"/></g>';
  a.forEach(function (f) {
    var x = (alle(new Date(), f.ora) - t0) / sp, p = punto(x), ok = fr >= 0 && tuttoFatto(f);
    s += '<g transform="translate(' + p[0] + ' ' + p[1] + ')"' + (corrente && corrente.id === f.id ? ' class="qui"' : '') + '><circle r="27" class="tappa' + (ok ? ' ok' : '') + '"/>' +
      '<text class="emo" y="10">' + esc(f.icona) + '</text><text class="ore" y="69">' + oraBella(f.ora) + '</text></g>';
  });
  return s + '</svg>';
}
function frazione(n) {
  var a = S.fasi, t0 = alle(n, a[0].ora), t1 = alle(n, a[a.length - 1].ora);
  return Math.max(0, Math.min(1, (n - t0) / Math.max(1, t1 - t0)));
}
function dipingi(f) {
  var c = cielo(f), r = document.documentElement.style;
  r.setProperty('--alto', c[0]); r.setProperty('--basso', c[1]); r.setProperty('--segno', f > .42 ? '#23244f' : '#ffffff');
}
function bottoneGenitori() { return '<button class="tieni" data-tieni="genitori">Genitori <small>tieni premuto</small></button>'; }

function disegna() {
  document.body.className = vista;
  if (vista === 'genitori') return;
  ({ casa: casa, notte: notte, mattina: mattina, fine: fine })[vista](); aggiorna();
}
function casa() {
  dipingi(.12);
  var g = prossimoGiorno(), sosp = carica('attiva', false) && !attiva, sett = settimana();
  app.innerHTML = '<section class="cielo"><header><h1>Ciao' + (S.nome ? ' ' + esc(S.nome) : '') + '!</h1>' + bottoneGenitori() + '</header>' + arco(-1) + '</section>' +
    '<section class="terra due"><div><p class="sopra">Prossima sveglia</p><p class="grande">' + (g ? diciGiorno(g) + ' alle ' + oraBella(S.fasi[0].ora) : 'Nessuna') + '</p>' +
    '<p class="nota">' + (!g ? 'Scegli almeno un giorno nelle impostazioni dei genitori.' : sosp ? 'La sveglia si è fermata: tocca il bottone per riattivarla.' : 'Quando vai a dormire tocca il bottone e lascia l’iPad acceso, in carica.') + '</p>' + sett + '</div>' +
    '<div class="azioni"><button class="primo" data-az="accendi"' + (g ? '' : ' disabled') + '>' + (sosp ? 'Riattiva la sveglia' : 'Buonanotte, attiva la sveglia') + '</button>' +
    '<button class="secondo" data-az="prova"' + (S.fasi.length ? '' : ' disabled') + '>Prova la mattina (veloce)</button></div></section>';
}
function settimana() {
  var n = adesso(), l = new Date(n.getFullYear(), n.getMonth(), n.getDate() - (n.getDay() + 6) % 7), tot = 0;
  for (var i = 0; i < 7; i++) tot += (stelle[giornoISO(new Date(l.getFullYear(), l.getMonth(), l.getDate() + i))] || []).length;
  return tot ? '<p class="nota">⭐ ' + (tot === 1 ? 'Una stella' : tot + ' stelle') + ' questa settimana</p>' : '';
}
function notte() {
  app.innerHTML = '<div class="buio" id="buio"><p class="orologio" id="ora"></p><p id="quando"></p>' +
    '<p class="spia" id="spia"></p><button class="tieni" data-tieni="spegni">Disattiva <small>tieni premuto</small></button></div>';
}
function faseCorrente() { return S.fasi.filter(function (f) { return corrente && f.id === corrente.id; })[0]; }
function mattina() {
  var f = faseCorrente(); if (!f) { app.innerHTML = ''; return; }
  var i = S.fasi.indexOf(f), dopo = S.fasi[i + 1], v = voci(f), ok = tuttoFatto(f);
  app.innerHTML = '<section class="cielo"><header><p class="orologio" id="ora"></p>' +
    (prova ? '<button class="tieni" data-az="esciprova">Esci dalla prova</button>' : '<button class="tieni" data-tieni="spegni">Ferma <small>tieni premuto</small></button>') + '</header>' + arco(0) + '</section>' +
    '<section class="terra due"><div><h2><span aria-hidden="true">' + esc(f.icona) + '</span> ' + esc(f.titolo) + '</h2>' +
    (dopo ? '<p class="conto" id="conto"></p><p class="poi">poi ' + esc(dopo.icona) + ' ' + esc(dopo.titolo) + ' alle ' + oraBella(dopo.ora) + '</p>' : '<p class="conto">Si parte!</p>') + '</div>' +
    '<div class="azioni">' + f.cose.map(function (c, k) { var s = v.indexOf(k) >= 0; return '<button class="cosa' + (s ? ' si' : '') + '" role="checkbox" aria-checked="' + s + '" data-cosa="' + k + '"><i>' + (s ? '✓' : '') + '</i>' + esc(c) + '</button>'; }).join('') +
    (ok ? '<p class="premio">⭐ Bravissima!</p>' : '<button class="primo" data-az="tutto">' + (i === 0 ? 'Sono sveglia!' : 'Ho fatto tutto!') + '</button>') + '</div></section>';
}
function fine() {
  dipingi(1); var n = S.fasi.filter(tuttoFatto).length;
  app.innerHTML = '<section class="cielo"><header><h1>Buona scuola' + (S.nome ? ', ' + esc(S.nome) : '') + '!</h1></header>' + arco(-1) + '</section><section class="terra due"><div><p class="sopra">Stelle di stamattina</p><p class="stelle" aria-label="' + n + ' su ' + S.fasi.length + '">' +
    S.fasi.map(function (f) { return '<span class="' + (tuttoFatto(f) ? '' : 'no') + '">⭐</span>'; }).join('') + '</p></div><div class="azioni"><button class="primo" data-az="chiudifine">Chiudi</button></div></section>';
}
function aggiorna() {
  var n = adesso(), o = document.getElementById('ora'); if (o) o.textContent = hhmm(n);
  if (vista === 'mattina') {
    var fr = frazione(n), s = document.getElementById('sole'), p = punto(fr); dipingi(fr);
    if (s) s.setAttribute('transform', 'translate(' + p[0] + ' ' + p[1] + ')');
    var c = document.getElementById('conto'), f = faseCorrente(), dopo = S.fasi[S.fasi.indexOf(f) + 1];
    if (c && dopo) {
      var sec = Math.max(0, Math.ceil((alle(n, dopo.ora) - n) / 1000)), m = Math.ceil(sec / 60);
      c.textContent = sec > 60 ? 'Ancora ' + m + ' minuti' : sec > 1 ? 'Ancora ' + sec + ' secondi' : 'Ci siamo!';
      c.classList.toggle('presto', sec <= 180);
    }
  } else if (vista === 'notte') {
    var k = document.getElementById('spia'), pronto = Audio2.pronto();
    var g = prossimoGiorno(); document.getElementById('quando').textContent = g ? diciGiorno(g) + ' ti sveglio alle ' + oraBella(S.fasi[0].ora) : 'Nessuna sveglia impostata';
    if (k) { k.textContent = pronto ? 'Sveglia attiva' : 'Audio in pausa: tocca lo schermo'; k.classList.toggle('male', !pronto); }
    document.getElementById('buio').style.transform = 'translate(' + (n.getMinutes() % 5 - 2) * 6 + 'px,' + (n.getMinutes() % 7 - 3) * 5 + 'px)';
  }
}

/* ---------- genitori ---------- */
var aperta = null, rec = null;
function campo(et, dentro, extra) { return '<label class="campo ' + (extra || '') + '"><span>' + et + '</span>' + dentro + '</label>'; }
function scelte(val, lista) { return lista.map(function (x) { return '<option value="' + esc(x[0]) + '"' + (String(x[0]) === String(val) ? ' selected' : '') + '>' + esc(x[1]) + '</option>'; }).join(''); }
function minScelte(z) { return [[0, z]].concat([1, 2, 3, 4, 5, 10].map(function (m) { return [m, m === 1 ? '1 minuto' : m + ' minuti']; })); }
function testoEffettivo(f, q) { return q === 'prima' ? testoPrima(f) : q === 'ripeti' ? f.testoRipeti : f.testo; }
function chiaveCampo(q) { return q === 'prima' ? 'testoPrima' : q === 'ripeti' ? 'testoRipeti' : 'testo'; }
var registrate = {};
function etichettaVoce(f, q) {
  if (registrate['reg:' + f.id + ':' + q]) return 'La tua registrazione';
  return CLIP[testoEffettivo(f, q)] ? 'Voce naturale' : 'Voce dell’iPad';
}
function frase(f, q, et) {
  var k = f.id + ':' + q, r = registrate['reg:' + k];
  return '<div class="frase"><label class="campo"><span>' + et + '</span><textarea rows="2" data-f="' + f.id + '" data-c="' + chiaveCampo(q) + '" data-q="' + q + '">' + esc(f[chiaveCampo(q)]) + '</textarea></label>' +
    '<div class="riga"><button data-ascolta="' + k + '">Ascolta</button><button data-registra="' + k + '">' + (rec && rec.k === k ? 'Ferma registrazione' : 'Registra la tua voce') + '</button>' +
    (r ? '<button data-cancreg="' + k + '">Togli registrazione</button>' : '') + '<span class="chi" id="chi-' + f.id + '-' + q + '">' + etichettaVoce(f, q) + '</span></div></div>';
}
function fase(f, i) {
  var su = aperta === f.id, brani = [['', 'Nessuna musica']].concat(BRANI, S.mie.map(function (m) { return [m.id, m.nome]; }));
  var h = '<article class="fase"><button class="testa" data-apri="' + f.id + '" aria-expanded="' + su + '"><b>' + oraBella(f.ora) + '</b><span>' + esc(f.icona) + ' ' + esc(f.titolo) + '</span><em>' + (su ? 'Chiudi' : 'Modifica') + '</em></button>';
  if (!su) return h + '</article>';
  function inp(c, t, x) { return '<input type="' + t + '" data-f="' + f.id + '" data-c="' + c + '" value="' + esc(f[c]) + '" ' + (x || '') + '>'; }
  function sel(c, l) { return '<select data-f="' + f.id + '" data-c="' + c + '" data-num="1">' + scelte(f[c], l) + '</select>'; }
  h += '<div class="corpo"><div class="griglia">' + campo('Orario', inp('ora', 'time', 'required')) + campo('Titolo', inp('titolo', 'text', 'maxlength="40"')) + campo('Simbolo (emoji)', inp('icona', 'text', 'maxlength="8"')) + '</div>' +
    campo('Cose da spuntare, una per riga', '<textarea rows="3" data-f="' + f.id + '" data-c="cose">' + esc(f.cose.join('\n')) + '</textarea>') +
    frase(f, 'testo', 'Cosa dice la voce all’inizio');
  if (i > 0) h += campo('Preavviso', sel('prima', minScelte('Nessun preavviso'))) + (f.prima > 0 ? frase(f, 'prima', 'Cosa dice nel preavviso ({min} diventa “' + minuti(f.prima) + '”)') : '');
  h += campo('Se non tocca “fatto”, ripete ogni', sel('ripeti', minScelte('Non ripetere'))) + (f.ripeti > 0 ? frase(f, 'ripeti', 'Cosa dice quando ripete') : '') +
    '<div class="griglia">' + campo('Musica', '<select data-f="' + f.id + '" data-c="musica">' + scelte(f.musica, brani) + '</select>') +
    campo('Durata della musica', sel('durata', [[0, 'Tutta la fase'], [1, '1 minuto'], [2, '2 minuti'], [3, '3 minuti'], [5, '5 minuti']])) +
    campo('Volume della musica', inp('volume', 'range', 'min="5" max="100" step="5" data-num="1"')) +
    campo('La voce parla dopo', sel('attesa', [[2, '2 secondi'], [10, '10 secondi'], [30, '30 secondi'], [60, '1 minuto'], [120, '2 minuti']])) + '</div>' +
    '<div class="riga"><button data-musica="' + f.id + '">Ascolta la musica</button><button data-stop="1">Ferma</button><button class="via-fase" data-elimina="' + f.id + '">' + (conferma[f.id] ? 'Tocca ancora per eliminare' : 'Elimina fase') + '</button></div></div></article>';
  return h;
}
function genitori() {
  vista = 'genitori'; document.body.className = 'genitori';
  var y = window.pageYOffset;
  app.innerHTML = '<div class="imp"><header><h1>Impostazioni</h1><button class="primo" data-az="chiudi">Fine</button></header>' +
    '<h2>Quando suona</h2><div class="giorni">' + [1, 2, 3, 4, 5, 6, 0].map(function (d) { var s = S.giorni.indexOf(d) >= 0; return '<button data-giorno="' + d + '" aria-pressed="' + s + '">' + GIORNI[d].slice(0, 3) + '</button>'; }).join('') + '</div>' +
    '<div class="griglia">' + campo('In vacanza fino al (compreso)', '<input type="date" data-g="vacanzaFino" value="' + esc(S.vacanzaFino) + '">') + campo('Nome della bambina (solo sullo schermo)', '<input type="text" data-g="nome" maxlength="30" value="' + esc(S.nome) + '">') + '</div>' +
    '<h2>Le fasi della mattina</h2>' + S.fasi.map(fase).join('') + '<div class="riga"><button data-az="nuova">Aggiungi una fase</button></div>' +
    '<h2>La tua musica</h2><p class="nota">Aggiungi file MP3 o M4A dall’app File: poi li trovi nell’elenco “Musica” di ogni fase.</p>' +
    S.mie.map(function (m) { return '<div class="riga mia"><span>' + esc(m.nome) + '</span><button data-togli="' + m.id + '">Togli</button></div>'; }).join('') +
    '<div class="riga"><label class="file">Aggiungi un brano<input type="file" id="file" accept="audio/*,.mp3,.m4a"></label></div>' +
    '<h2>Voce</h2><p class="nota">Le frasi già pronte usano una voce naturale. Se cambi un testo, lo legge la voce italiana dell’iPad; oppure registralo tu e la bambina sentirà la tua voce.</p>' +
    '<div class="riga"><button class="via-fase" data-az="azzera">' + (conferma.tutto ? 'Tocca ancora: orari e testi tornano come all’inizio' : 'Ripristina orari e testi iniziali') + '</button></div></div>';
  window.scrollTo(0, y);
}
function trova(id) { return S.fasi.filter(function (f) { return f.id === id; })[0]; }
function avviso(t) { var a = document.getElementById('avviso'); a.textContent = t; a.className = 'su'; clearTimeout(avviso.t); avviso.t = setTimeout(function () { a.className = ''; }, 4500); }
function due(k) { if (conferma[k]) { delete conferma[k]; return true; } conferma[k] = 1; genitori(); setTimeout(function () { if (conferma[k]) { delete conferma[k]; if (vista === 'genitori') genitori(); } }, 4000); return false; }
function apriGenitori() {
  Audio2.sblocca();
  Promise.all([].concat.apply([], S.fasi.map(function (f) { return ['testo', 'prima', 'ripeti'].map(function (q) { var k = 'reg:' + f.id + ':' + q; return Archivio.leggi(k).then(function (r) { registrate[k] = !!r; }).catch(function () {}); }); }))).then(genitori);
}
app.addEventListener('input', function (e) { cambia(e.target, false); });
app.addEventListener('change', function (e) { if (e.target.id === 'file') return aggiungiBrano(e.target.files[0]); cambia(e.target, true); });
function cambia(t, fermo) {
  var d = t.dataset;
  if (d.g) { S[d.g] = t.value.trim(); salvaImp(); return; }
  if (!d.f) return;
  var f = trova(d.f), v = t.value; if (!f) return;
  if (d.c === 'ora') { if (!v || !fermo) return; f.ora = v.slice(0, 5); salvaImp(); if (doppie()) avviso('Due fasi hanno lo stesso orario: ne partirà una sola.'); return; }
  if (d.c === 'cose') v = v.split('\n').map(function (x) { return x.trim(); }).filter(Boolean);
  if (d.num) v = +v;
  f[d.c] = v; salvaImp();
  if (d.q) { var c = document.getElementById('chi-' + f.id + '-' + d.q); if (c) c.textContent = etichettaVoce(f, d.q); }
  if (fermo && (d.c === 'prima' || d.c === 'ripeti')) {
    if (d.c === 'prima' && f.prima && !f.testoPrima) f.testoPrima = 'Tra {min}: ' + f.titolo + '.';
    if (d.c === 'ripeti' && f.ripeti && !f.testoRipeti) f.testoRipeti = f.testo;
    salvaImp(); genitori();
  }
}
function doppie() { return S.fasi.some(function (f, i) { return i && f.ora === S.fasi[i - 1].ora; }); }
function aggiungiBrano(file) {
  if (!file) return;
  if (file.size > 25e6) return avviso('Brano troppo grande: scegline uno sotto i 25 MB.');
  new Response(file).arrayBuffer().then(function (ab) {
    var id = 'mia:' + Date.now();
    return Archivio.scrivi(id, { dati: ab }).then(function () { S.mie.push({ id: id, nome: file.name.replace(/\.[^.]+$/, '') }); salvaImp(); genitori(); avviso('Brano aggiunto.'); });
  }).catch(function () { avviso('Non sono riuscita a salvare il brano. Controlla lo spazio libero sull’iPad.'); });
}

/* ---------- tocchi ---------- */
var AZ = {
  accendi: accendi, prova: avviaProva, esciprova: esciProva, chiudifine: chiudiFine,
  tutto: function () { var f = faseCorrente(); if (f) spuntaTutto(f); },
  chiudi: function () { if (rec) fermaReg(); Audio2.zitta(); Audio2.fermaMusica(1); vista = 'casa'; disegna(); window.scrollTo(0, 0); },
  nuova: function () {
    var id = 'f' + Date.now(), u = S.fasi[S.fasi.length - 1], d = u ? new Date(alle(new Date(), u.ora).getTime() + 3e5) : alle(new Date(), '07:00');
    S.fasi.push({ id: id, ora: ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2), icona: '⭐', titolo: 'Nuova fase', cose: [], testo: 'Adesso è ora di…', ripeti: 0, testoRipeti: '', prima: 0, testoPrima: '', musica: 'allegro-k545', volume: 45, durata: 0, attesa: 2 });
    salvaImp(); aperta = id; genitori();
  },
  azzera: function () { if (!due('tutto')) return; var m = S.mie, n = S.nome; S = predefinite(); S.mie = m; S.nome = n; salvaImp(); aperta = null; genitori(); }
};
function fermaReg() {
  var r = rec; rec = null;
  return r.r.ferma().then(function (ab) { return Archivio.scrivi('reg:' + r.k, { dati: ab }); }).then(function () {
    registrate['reg:' + r.k] = true; if (vista === 'genitori') genitori(); avviso('Registrazione salvata.');
  }).catch(function () { avviso('La registrazione non è stata salvata.'); });
}
app.addEventListener('click', function (e) {
  var b = e.target.closest('button'); if (!b) return; var d = b.dataset, p;
  if (d.az) return AZ[d.az]();
  if (d.cosa) { var c = faseCorrente(); if (c) spunta(c, +d.cosa); return; }
  if (d.giorno) { var g = +d.giorno, i = S.giorni.indexOf(g); if (i >= 0) S.giorni.splice(i, 1); else S.giorni.push(g); salvaImp(); return genitori(); }
  if (d.apri) { aperta = aperta === d.apri ? null : d.apri; return genitori(); }
  if (d.ascolta) { p = d.ascolta.split(':'); var f = trova(p[0]); Audio2.sblocca(); Audio2.zitta(); Audio2.parla(testoEffettivo(f, p[1]), 'reg:' + d.ascolta); return; }
  if (d.registra) {
    if (rec) return fermaReg();
    Audio2.zitta(); Audio2.fermaMusica(0);
    return Audio2.registra().then(function (r) { rec = { k: d.registra, r: r }; genitori(); avviso('Sto registrando: parla ora.'); }).catch(function () { avviso('Microfono non disponibile: consenti l’accesso al microfono e riprova.'); });
  }
  if (d.cancreg) return Archivio.togli('reg:' + d.cancreg).then(function () { registrate['reg:' + d.cancreg] = false; genitori(); });
  if (d.musica) { var m = trova(d.musica); Audio2.sblocca(); Audio2.musica(m.musica, m.volume, 1); return; }
  if (d.stop) { Audio2.zitta(); return Audio2.fermaMusica(1); }
  if (d.elimina) { if (S.fasi.length < 2) return avviso('Serve almeno una fase.'); if (!due(d.elimina)) return; S.fasi = S.fasi.filter(function (x) { return x.id !== d.elimina; }); salvaImp(); return genitori(); }
  if (d.togli) { S.mie = S.mie.filter(function (x) { return x.id !== d.togli; }); S.fasi.forEach(function (x) { if (x.musica === d.togli) x.musica = 'tema-k331'; }); salvaImp(); Archivio.togli(d.togli); return genitori(); }
});
// Bottoni "tieni premuto": evitano che la bambina spenga o cambi tutto per sbaglio
var tieni = null;
function giu(b) { su(); b.classList.add('giu'); tieni = { b: b, t: setTimeout(function () { var a = b.dataset.tieni; su(); if (a === 'spegni') spegni(); else apriGenitori(); }, 1200) }; }
function su() { if (tieni) { clearTimeout(tieni.t); tieni.b.classList.remove('giu'); tieni = null; } }
document.addEventListener('pointerdown', function (e) { if (attiva || prova) Audio2.riprendi(); var b = e.target.closest && e.target.closest('[data-tieni]'); if (b) giu(b); });
['pointerup', 'pointercancel', 'blur'].forEach(function (x) { window.addEventListener(x, su); });
document.addEventListener('keydown', function (e) { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat && document.activeElement.dataset && document.activeElement.dataset.tieni) giu(document.activeElement); });
document.addEventListener('keyup', su);
document.addEventListener('contextmenu', function (e) { if (vista !== 'genitori') e.preventDefault(); });
document.addEventListener('visibilitychange', function () { if (!document.hidden && (attiva || prova)) { Audio2.riprendi(); tick(); } });

ordina(); disegna(); setInterval(tick, 500);
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {});
if ('serviceWorker' in navigator && window.isSecureContext) navigator.serviceWorker.register('sw.js').catch(function () {});
