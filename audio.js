/* Archivio (musiche e registrazioni), motore audio, voce. */
var Archivio = (function () {
  var dbp;
  function db() {
    return dbp || (dbp = new Promise(function (ok, no) {
      var r = indexedDB.open('buongiorno', 1);
      r.onupgradeneeded = function () { r.result.createObjectStore('file'); };
      r.onsuccess = function () { ok(r.result); };
      r.onerror = function () { no(r.error); };
    }));
  }
  function op(mode, fn) {
    return db().then(function (d) {
      return new Promise(function (ok, no) {
        var t = d.transaction('file', mode), q = fn(t.objectStore('file'));
        t.oncomplete = function () { ok(q.result); };
        t.onerror = t.onabort = function () { no(t.error); };
      });
    });
  }
  return {
    leggi: function (k) { return op('readonly', function (s) { return s.get(k); }); },
    scrivi: function (k, v) { return op('readwrite', function (s) { return s.put(v, k); }); },
    togli: function (k) { return op('readwrite', function (s) { return s.delete(k); }); }
  };
})();

var Audio2 = (function () {
  var ctx, musicaG, duckG, voceG, veglia, blocco;
  var suona = null, giro = 0, clip = {}, vocale = null, coda = Promise.resolve(), attive = 0, turno = 0;

  function sessione(tipo) { try { if (navigator.audioSession) navigator.audioSession.type = tipo; } catch (e) {} }

  // Va chiamata dentro un tocco: iPadOS permette il suono solo cosi.
  function sblocca() {
    sessione('playback');
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      var lim = ctx.createDynamicsCompressor(); lim.connect(ctx.destination);
      musicaG = ctx.createGain(); duckG = ctx.createGain(); voceG = ctx.createGain();
      musicaG.connect(duckG); duckG.connect(lim); voceG.connect(lim);
      musicaG.gain.value = 0;
    }
    ctx.resume();
    var s = ctx.createBufferSource(); s.buffer = ctx.createBuffer(1, 1, 22050); s.connect(ctx.destination); s.start(0);
    if (window.speechSynthesis) { try { var u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); } catch (e) {} }
  }

  function restaSveglio() {
    if (!veglia) {
      veglia = document.createElement('video');
      veglia.setAttribute('playsinline', ''); veglia.loop = true; veglia.src = VEGLIA;
      veglia.setAttribute('aria-hidden', 'true');
      veglia.style.cssText = 'position:fixed;left:0;bottom:0;width:2px;height:2px;opacity:.01;pointer-events:none';
      document.body.appendChild(veglia);
    }
    var p = veglia.play(); if (p) p.catch(function () {});
    prendiBlocco();
  }
  function prendiBlocco() {
    if (blocco || !navigator.wakeLock) return;
    navigator.wakeLock.request('screen').then(function (w) {
      blocco = w; w.addEventListener('release', function () { blocco = null; });
    }).catch(function () {});
  }
  function lasciaDormire() {
    if (veglia) veglia.pause();
    if (blocco) { blocco.release(); blocco = null; }
  }

  function decodifica(ab) {
    return new Promise(function (ok, no) { var p = ctx.decodeAudioData(ab, ok, no); if (p && p.catch) p.catch(no); });
  }
  function scarica(url) {
    return fetch(url).then(function (r) { if (!r.ok) throw new Error(url); return r.arrayBuffer(); }).then(decodifica);
  }
  function rampa(g, v, sec) {
    var t = ctx.currentTime;
    g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(v, t + sec);
  }

  function fermaMusica(sec) {
    giro++;
    if (!suona) return;
    var s = suona; suona = null; sec = sec === undefined ? 2 : sec;
    rampa(s.g, 0, sec);
    try { s.n.stop(ctx.currentTime + sec + .05); } catch (e) {}
  }
  // id: file in audio/musica, "mia:..." dall'archivio, "" nessuna
  function musica(id, volume, salita) {
    fermaMusica(2);
    if (!id || !ctx) return Promise.resolve();
    var mio = giro;
    var b = id.indexOf('mia:') === 0
      ? Archivio.leggi(id).then(function (f) { if (!f) throw new Error('assente'); return decodifica(f.dati.slice(0)); })
      : scarica('audio/musica/' + id + '.mp3');
    return b.catch(function () { return scarica('audio/musica/tema-k331.mp3'); }).then(function (buf) {
      if (mio !== giro) return;
      var n = ctx.createBufferSource(), g = ctx.createGain();
      n.buffer = buf; n.loop = true; n.connect(g); g.connect(musicaG); musicaG.gain.value = 1;
      g.gain.setValueAtTime(0.0001, ctx.currentTime); n.start(0);
      g.gain.linearRampToValueAtTime(Math.pow(volume / 100, 1.5), ctx.currentTime + salita);
      suona = { n: n, g: g };
    }).catch(function () {});
  }

  function suonaVoce(buf) {
    return new Promise(function (ok) {
      var n = ctx.createBufferSource(), fine = false;
      function fatto() { if (!fine) { fine = true; vocale = null; ok(); } }
      n.buffer = buf; n.connect(voceG); n.onended = fatto; n.start(0);
      vocale = { stop: function () { try { n.stop(); } catch (e) {} fatto(); } };
      setTimeout(fatto, buf.duration * 1000 + 1500);
    });
  }
  function voceIpad() {
    var it = speechSynthesis.getVoices().filter(function (v) { return /^it/i.test(v.lang); });
    var ordine = [/federica|emma/i, /premium|enhanced|migliorat/i, /alice/i];
    for (var i = 0; i < ordine.length; i++) for (var j = 0; j < it.length; j++)
      if (ordine[i].test(it[j].name + it[j].voiceURI)) return it[j];
    return it[0];
  }
  function sintesi(testo) {
    return new Promise(function (ok) {
      if (!window.speechSynthesis) return ok();
      var u = new SpeechSynthesisUtterance(testo), v = voceIpad(), fine = false;
      function fatto() { if (!fine) { fine = true; vocale = null; ok(); } }
      u.lang = 'it-IT'; if (v) u.voice = v; u.rate = .95; u.pitch = 1.05; u.onend = u.onerror = fatto;
      vocale = { stop: function () { speechSynthesis.cancel(); fatto(); } };
      window._frase = u; speechSynthesis.speak(u);
      setTimeout(fatto, 4000 + testo.length * 120);
    });
  }
  // Ordine: registrazione del genitore, voce naturale inclusa, voce dell'iPad.
  function parla(testo, chiave) {
    var mio = turno; attive++;
    var p = coda.then(function () {
      if (mio !== turno || !ctx) return;
      var reg = chiave ? Archivio.leggi(chiave).catch(function () {}) : Promise.resolve();
      return reg.then(function (f) {
        if (f) return decodifica(f.dati.slice(0));
        if (CLIP[testo]) return clip[testo] || scarica(CLIP[testo]).then(function (b) { return clip[testo] = b; });
      }).catch(function () {}).then(function (buf) {
        if (mio !== turno || (!buf && !testo)) return;
        rampa(duckG, .16, .5);
        return new Promise(function (r) { setTimeout(r, 450); }).then(function () {
          if (mio === turno) return buf ? suonaVoce(buf) : sintesi(testo);
        }).then(function () { rampa(duckG, 1, 1.5); });
      });
    }).catch(function () {}).then(function () { attive--; });
    coda = p; return p;
  }
  function zitta() { turno++; if (vocale) vocale.stop(); }

  function registra() {
    sessione('play-and-record');
    return navigator.mediaDevices.getUserMedia({ audio: true }).then(function (st) {
      var r = new MediaRecorder(st), pezzi = [], fine;
      var dati = new Promise(function (ok) { fine = ok; });
      r.ondataavailable = function (e) { if (e.data.size) pezzi.push(e.data); };
      r.onstop = function () {
        st.getTracks().forEach(function (t) { t.stop(); }); sessione('playback');
        new Response(new Blob(pezzi, { type: r.mimeType })).arrayBuffer().then(fine);
      };
      r.start();
      return { ferma: function () { if (r.state !== 'inactive') r.stop(); return dati; } };
    }).catch(function (e) { sessione('playback'); throw e; });
  }

  return {
    sblocca: sblocca, restaSveglio: restaSveglio, lasciaDormire: lasciaDormire, prendiBlocco: prendiBlocco,
    musica: musica, fermaMusica: fermaMusica, parla: parla, zitta: zitta, registra: registra,
    parlando: function () { return attive > 0; },
    pronto: function () { return !!ctx && ctx.state === 'running'; },
    riprendi: function () { if (ctx && ctx.state !== 'running') ctx.resume(); if (veglia && veglia.paused) { var p = veglia.play(); if (p) p.catch(function () {}); } prendiBlocco(); },
    suonando: function () { return !!suona; }
  };
})();
