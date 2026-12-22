(() => {
  const FONE = '5513996811279';
  const GRAUS = 40;
  const reduz = matchMedia('(prefers-reduced-motion: reduce)');
  const celular = matchMedia('(max-width: 767px)');
  const fino = matchMedia('(hover: hover) and (pointer: fine)');
  const ORDEM = ['esofago', 'estomago', 'figado', 'delgado', 'grosso'];

  // WhatsApp com mensagem pronta por assunto
  document.querySelectorAll('[data-whats]').forEach((a) => {
    const tema = a.dataset.whats;
    const base = 'Olá, vim pelo site e quero agendar uma consulta com o Dr. Marcello';
    // "em Santos", "por vídeo": o lugar entra direto; o resto é o assunto
    const msg = tema === 'uma consulta' ? `${base}.`
      : /^(em|por) /.test(tema) ? `${base} ${tema}.`
      : `${base} sobre ${tema}.`;
    a.href = `https://wa.me/${FONE}?text=${encodeURIComponent(msg)}`;
    a.target = '_blank';
    a.rel = 'noopener';
  });

  // no celular, o botão fixo só aparece depois que o "Agendar" do topo sai da tela
  const botaoTopo = document.querySelector('.botao-topo');
  if (botaoTopo && 'IntersectionObserver' in window) {
    new IntersectionObserver(([e]) => {
      document.body.classList.toggle('topo-fora', !e.isIntersecting);
    }).observe(botaoTopo);
  } else {
    document.body.classList.add('topo-fora');
  }

  const hero = document.querySelector('.hero');
  const atlas = document.getElementById('atlas');
  const vitrine = atlas.querySelector('.vitrine');
  const img = atlas.querySelector('.atlas-img');
  const canvas = atlas.querySelector('.atlas-giro');
  const ctx = canvas.getContext('2d');
  const pedestal = atlas.querySelector('.pedestal');
  const pontos = [...atlas.querySelectorAll('.ponto')];
  const fichas = document.getElementById('fichas');
  const fechar = fichas.querySelector('.fichas-fechar');
  const passos = fichas.querySelector('.ficha-passos');
  const guia = document.querySelector('.guia');
  const guiaPath = guia.querySelector('path');
  const guiaPonta = guia.querySelector('circle');
  const range = document.getElementById('giro');
  const leitura = document.querySelector('.mostrador-graus');
  const pausa = document.querySelector('.mostrador-pausa');
  const palavra = document.querySelector('.palavra-fundo span');

  ORDEM.forEach((p, i) => atlas.querySelector(`[data-parte="${p}"]`)?.style.setProperty('--ordem', i));

  // ---------- palavra grande ocupando a largura (medida, não vw) ----------
  const ajustaPalavra = () => {
    if (!palavra) return;
    const pai = palavra.parentElement;
    // mede numa cópia escondida e sem transição: na própria palavra, a transição de entrada
    // congela o espaçamento em pixels ao trocar o tamanho, e a medida sai errada
    const sonda = palavra.cloneNode(true);
    sonda.setAttribute('aria-hidden', 'true');
    sonda.style.cssText = 'position:absolute;left:0;top:0;visibility:hidden;transition:none;translate:none;font-size:100px;letter-spacing:-0.045em;';
    pai.appendChild(sonda);
    const natural = sonda.offsetWidth;
    sonda.remove();
    if (natural > 0) palavra.style.fontSize = `${(100 * pai.clientWidth) / natural}px`;
  };
  ajustaPalavra();
  // mede de novo quando a Archivo chegar (sem ela a medida sai da letra reserva, mais estreita)
  document.fonts?.load('800 100px "Archivo"').then(ajustaPalavra, () => {});
  document.fonts?.addEventListener?.('loadingdone', ajustaPalavra);
  document.fonts?.ready.then(ajustaPalavra);
  new ResizeObserver(ajustaPalavra).observe(hero);

  // ---------- pedestal com marcas de grau ----------
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 400 74');
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = `
    <defs>
      <radialGradient id="ped-topo" cx="50%" cy="35%" r="65%">
        <stop offset="0" stop-color="#FBF8F3"/><stop offset="0.7" stop-color="#EAE3D7"/><stop offset="1" stop-color="#D9CFBF"/>
      </radialGradient>
      <linearGradient id="ped-lado" x1="0" x2="1">
        <stop offset="0" stop-color="#C9BEAC"/><stop offset="0.5" stop-color="#E4DCCF"/><stop offset="1" stop-color="#C4B8A5"/>
      </linearGradient>
      <radialGradient id="ped-sombra" cx="50%" cy="50%" r="50%">
        <stop offset="0" stop-color="rgba(60,35,15,0.42)"/><stop offset="1" stop-color="rgba(60,35,15,0)"/>
      </radialGradient>
      <radialGradient id="ped-chao" cx="50%" cy="50%" r="50%">
        <stop offset="0" stop-color="rgba(70,45,20,0.22)"/><stop offset="1" stop-color="rgba(70,45,20,0)"/>
      </radialGradient>
    </defs>
    <ellipse cx="200" cy="50" rx="205" ry="26" fill="url(#ped-chao)"/>
    <path d="M12 30 v12 a188 22 0 0 0 376 0 v-12 a188 22 0 0 1 -376 0z" fill="url(#ped-lado)"/>
    <ellipse cx="200" cy="30" rx="188" ry="22" fill="url(#ped-topo)"/>
    <ellipse cx="200" cy="30" rx="188" ry="22" fill="none" stroke="rgba(255,255,255,0.9)" stroke-width="0.8"/>
    <ellipse cx="200" cy="27" rx="92" ry="9" fill="url(#ped-sombra)"/>
    <g class="ped-marcas" stroke="rgba(20,17,14,0.32)" stroke-width="0.8" stroke-linecap="round"></g>
    <circle class="ped-marcador" r="3.2" fill="#2B44E6"/>`;
  pedestal.appendChild(svg);
  const marcas = svg.querySelector('.ped-marcas');
  const marcador = svg.querySelector('.ped-marcador');
  // ângulo do modelo (0 a 40°) vira um ponto na borda da frente: de -40° a +40° em volta do centro
  const naBorda = (graus, r = 1) => {
    const a = ((90 + (graus - GRAUS / 2) * 2) * Math.PI) / 180;
    return [200 + Math.cos(a) * 188 * r, 30 + Math.sin(a) * 22 * r];
  };
  for (let g = 0; g <= GRAUS; g += 5) {
    const [x1, y1] = naBorda(g, 1);
    const [x2, y2] = naBorda(g, g % 10 === 0 ? 0.9 : 0.95);
    const l = document.createElementNS(NS, 'line');
    l.setAttribute('x1', x1.toFixed(1)); l.setAttribute('y1', y1.toFixed(1));
    l.setAttribute('x2', x2.toFixed(1)); l.setAttribute('y2', y2.toFixed(1));
    marcas.appendChild(l);
  }

  // ---------- estado do giro ----------
  let dados = null;       // giro.json
  let serie = null;       // 'd' ou 'm'
  let quadros = [];       // ImageBitmap
  let n = 1;
  let t = 0;              // posição contínua no filme (0 a n-1)
  let dir = 1;
  let pronto = false;
  let pausado = false;
  let arrastando = false;
  let vel = 0;            // inércia depois de soltar (quadros por ms)
  let retomaEm = 0;
  let ativa = null;
  let ultimoGatilho = null;
  let precisaDesenhar = true;

  const pontosEm = (tt) => {
    if (!dados) return null;
    const pts = dados[serie].pontos;
    const i = Math.min(pts.length - 1, Math.floor(tt));
    const j = Math.min(pts.length - 1, i + 1);
    const f = tt - i;
    return pts[i].map((p, k) => [p[0] + (pts[j][k][0] - p[0]) * f, p[1] + (pts[j][k][1] - p[1]) * f]);
  };

  const posicionaPontos = () => {
    const pts = pontosEm(t);
    if (!pts) return;
    dados.nomes.forEach((nome, k) => {
      const b = atlas.querySelector(`[data-parte="${nome}"]`);
      b.style.setProperty('--x', `${pts[k][0]}%`);
      b.style.setProperty('--y', `${pts[k][1]}%`);
    });
  };

  const graus = () => (n > 1 ? (t / (n - 1)) * GRAUS : 0);

  const atualizaMostrador = () => {
    const g = graus();
    const gi = Math.round(g);
    leitura.textContent = String(gi).padStart(2, '0');
    if (document.activeElement !== range) range.value = String(gi);
    range.style.setProperty('--p', `${(g / GRAUS) * 100}%`);
    range.setAttribute('aria-valuetext', `${gi} graus`);
    const [x, y] = naBorda(g);
    marcador.setAttribute('cx', x.toFixed(1));
    marcador.setAttribute('cy', y.toFixed(1));
  };

  const ajustaCanvas = () => {
    const r = canvas.getBoundingClientRect();
    const dpr = Math.min(devicePixelRatio || 1, 2.5);
    const w = Math.round(r.width * dpr), h = Math.round(r.height * dpr);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    precisaDesenhar = true;
  };

  const desenha = () => {
    if (!pronto) return;
    const i = Math.min(n - 1, Math.floor(t));
    const f = t - i;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.imageSmoothingQuality = 'high';
    ctx.globalAlpha = 1;
    ctx.drawImage(quadros[i], 0, 0, canvas.width, canvas.height);
    if (f > 0.02 && i + 1 < n) {
      ctx.globalAlpha = f;
      ctx.drawImage(quadros[i + 1], 0, 0, canvas.width, canvas.height);
      ctx.globalAlpha = 1;
    }
  };

  // ---------- laço único ----------
  let antes = performance.now();
  const laco = (agora) => {
    const dt = Math.min(120, agora - antes);
    antes = agora;
    const t0 = t;
    if (pronto && !arrastando) {
      if (Math.abs(vel) > 0.0004) {
        t += vel * dt;
        vel *= Math.pow(0.9, dt / 16);
        if (t < 0 || t > n - 1) { t = Math.max(0, Math.min(n - 1, t)); vel = 0; }
      } else if (!pausado && !ativa && !reduz.matches && agora > retomaEm) {
        // vai e volta devagar, mais lento perto das pontas
        const u = t / (n - 1);
        const v = ((n - 1) / 6200) * (0.22 + 0.78 * Math.sin(Math.PI * Math.min(1, Math.max(0, u))));
        t += dir * v * dt;
        if (t >= n - 1) { t = n - 1; dir = -1; }
        if (t <= 0) { t = 0; dir = 1; }
      }
    }
    if (t !== t0 || precisaDesenhar) {
      precisaDesenhar = false;
      desenha();
      posicionaPontos();
      atualizaMostrador();
      if (ativa) desenharGuia(false);
    }
    requestAnimationFrame(laco);
  };

  // ---------- carrega os quadros ----------
  const carrega = async () => {
    try {
      const r = await fetch('assets/giro/giro.json');
      dados = await r.json();
      serie = celular.matches ? 'm' : 'd';
      n = dados[serie].n;
      posicionaPontos();
      const urls = Array.from({ length: n }, (_, i) => `assets/giro/${serie}/${String(i).padStart(2, '0')}.webp`);
      const lotes = [];
      for (let i = 0; i < urls.length; i += 6) lotes.push(urls.slice(i, i + 6));
      const bitmaps = [];
      for (const lote of lotes) {
        const res = await Promise.all(lote.map((u) => fetch(u).then((x) => x.blob()).then((b) => createImageBitmap(b))));
        bitmaps.push(...res);
      }
      quadros = bitmaps;
      pronto = true;
      ajustaCanvas();
      desenha();
      atlas.classList.add('giro-pronto');
      if (!reduz.matches) pausa.hidden = false;
      retomaEm = performance.now() + 1200;
    } catch (e) {
      // sem os quadros, fica a imagem parada e os pontos na posição de frente
      console.warn('giro indisponível', e);
    }
  };

  // ---------- entrada ----------
  const comecar = () => {
    if (reduz.matches) { atlas.classList.add('pronto', 'assentou', 'pontos'); hero.classList.add('entrou'); return; }
    requestAnimationFrame(() => {
      hero.classList.add('entrou');
      atlas.classList.add('pronto');
      setTimeout(() => atlas.classList.add('assentou'), 1300);
      setTimeout(() => atlas.classList.add('pontos'), 850);
    });
  };
  if (img.complete && img.naturalWidth) comecar();
  else { img.addEventListener('load', comecar, { once: true }); img.addEventListener('error', comecar, { once: true }); }

  // pontos na posição de frente antes de os quadros chegarem
  fetch('assets/giro/giro.json').then((r) => r.json()).then((j) => { if (!dados) { dados = j; serie = celular.matches ? 'm' : 'd'; n = j[serie].n; posicionaPontos(); } }).catch(() => {});
  carrega();
  requestAnimationFrame(laco);
  new ResizeObserver(ajustaCanvas).observe(canvas);

  // ---------- arrastar para girar ----------
  let x0 = 0, tIni = 0, moveu = false, ultX = 0, ultT = 0;
  vitrine.addEventListener('pointerdown', (e) => {
    if (!pronto || e.target.closest('.ponto') || (e.pointerType === 'mouse' && e.button !== 0)) return;
    arrastando = true; moveu = false; vel = 0;
    x0 = ultX = e.clientX; tIni = t; ultT = performance.now();
    vitrine.setPointerCapture(e.pointerId);
  });
  vitrine.addEventListener('pointermove', (e) => {
    if (!arrastando) return;
    const dx = e.clientX - x0;
    if (Math.abs(dx) > 4) { moveu = true; vitrine.classList.add('arrastando'); }
    const largura = vitrine.getBoundingClientRect().width;
    t = Math.max(0, Math.min(n - 1, tIni - dx * ((n - 1) / (largura * 1.1))));
    const agora = performance.now();
    const ddt = Math.max(1, agora - ultT);
    vel = (-(e.clientX - ultX) * ((n - 1) / (largura * 1.1))) / ddt;
    ultX = e.clientX; ultT = agora;
  });
  const solta = () => {
    if (!arrastando) return;
    arrastando = false;
    vitrine.classList.remove('arrastando');
    if (!moveu || reduz.matches) vel = 0;
    retomaEm = performance.now() + 3500;
  };
  vitrine.addEventListener('pointerup', solta);
  vitrine.addEventListener('pointercancel', solta);

  range.addEventListener('input', () => {
    if (!pronto) return;
    vel = 0;
    t = (Number(range.value) / GRAUS) * (n - 1);
    retomaEm = performance.now() + 5000;
  });

  pausa.addEventListener('click', () => {
    pausado = !pausado;
    pausa.setAttribute('aria-pressed', String(pausado));
    pausa.textContent = pausado ? 'Retomar o giro' : 'Pausar o giro';
  });

  // ---------- fichas ----------
  const carregaOrgao = (ficha) => {
    const im = ficha.querySelector('.ficha-orgao img[data-src]');
    if (!im) return;
    im.srcset = im.dataset.srcset; im.src = im.dataset.src;
    im.removeAttribute('data-src'); im.removeAttribute('data-srcset');
  };

  const mostrar = (parte, gatilho) => {
    const alvo = parte ? document.getElementById(`ficha-${parte}`) : document.getElementById('ficha-inicio');
    if (parte) carregaOrgao(alvo);
    fichas.querySelectorAll('.ficha').forEach((f) => f.classList.toggle('is-ativa', f === alvo));
    pontos.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.parte === parte)));
    ativa = parte;
    const aberta = Boolean(parte) && celular.matches;
    fichas.classList.toggle('aberta', aberta);
    document.body.classList.toggle('ficha-aberta', aberta);
    if (aberta) alvo.prepend(fechar); else if (fechar.parentElement !== fichas) fichas.prepend(fechar);
    passos.hidden = !parte;
    if (parte) {
      const k = ORDEM.indexOf(parte);
      passos.querySelector('.passo-ant').disabled = k === 0;
      passos.querySelector('.passo-prox').disabled = k === ORDEM.length - 1;
      ultimoGatilho = gatilho || ultimoGatilho;
      if (celular.matches || (gatilho && !gatilho.classList.contains('ponto'))) alvo.focus({ preventScroll: true });
      if (aberta) {
        const p = atlas.querySelector(`[data-parte="${parte}"]`).getBoundingClientRect();
        const topo = scrollY + p.top + p.height / 2 - innerHeight * 0.2;
        scrollTo({ top: Math.max(0, topo), behavior: reduz.matches ? 'auto' : 'smooth' });
      }
    }
    desenharGuia(true);
  };

  pontos.forEach((b) => b.addEventListener('click', () => mostrar(ativa === b.dataset.parte ? null : b.dataset.parte, b)));
  fichas.querySelectorAll('[data-ir]').forEach((b) => b.addEventListener('click', () => mostrar(b.dataset.ir, b)));
  passos.querySelector('.passo-ant').addEventListener('click', (e) => mostrar(ORDEM[Math.max(0, ORDEM.indexOf(ativa) - 1)], e.currentTarget));
  passos.querySelector('.passo-prox').addEventListener('click', (e) => mostrar(ORDEM[Math.min(ORDEM.length - 1, ORDEM.indexOf(ativa) + 1)], e.currentTarget));
  passos.querySelector('.passo-indice').addEventListener('click', () => { mostrar(null); document.getElementById('ficha-inicio').focus({ preventScroll: true }); });

  const fecharFicha = () => {
    const volta = ultimoGatilho;
    mostrar(null);
    if (volta && document.contains(volta)) volta.focus({ preventScroll: true });
  };
  fechar.addEventListener('click', fecharFicha);
  fichas.addEventListener('click', (e) => { if (e.target === fichas && fichas.classList.contains('aberta')) fecharFicha(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && ativa) fecharFicha(); });

  // inclinação 3D do órgão seguindo o mouse
  fichas.addEventListener('pointermove', (e) => {
    if (!fino.matches || reduz.matches || e.pointerType !== 'mouse') return;
    const im = fichas.querySelector('.ficha.is-ativa .ficha-orgao img');
    if (!im) return;
    const r = fichas.getBoundingClientRect();
    const nx = (e.clientX - r.left) / r.width - 0.5;
    const ny = (e.clientY - r.top) / r.height - 0.5;
    im.style.setProperty('--ry', `${(nx * 22).toFixed(2)}deg`);
    im.style.setProperty('--rx', `${(-ny * 14).toFixed(2)}deg`);
  });
  fichas.addEventListener('pointerleave', () => {
    fichas.querySelectorAll('.ficha-orgao img').forEach((im) => { im.style.setProperty('--ry', '0deg'); im.style.setProperty('--rx', '0deg'); });
  });

  // linha fina do número até a ficha (computador e tablet)
  function desenharGuia(animar) {
    if (!ativa || celular.matches) { guia.classList.remove('ver'); guiaPath.setAttribute('d', ''); return; }
    const ponto = atlas.querySelector(`[data-parte="${ativa}"]`);
    const ficha = document.getElementById(`ficha-${ativa}`);
    const h = hero.getBoundingClientRect();
    const p = ponto.getBoundingClientRect();
    const f = ficha.getBoundingClientRect();
    const x1 = p.left + p.width / 2 - h.left + 15;
    const y1 = p.top + p.height / 2 - h.top;
    const x2 = f.left - h.left;
    const y2 = f.top + 46 - h.top;
    const dobra = x2 - Math.min(40, (x2 - x1) * 0.25);
    guiaPath.setAttribute('d', `M ${x1.toFixed(1)} ${y1.toFixed(1)} L ${dobra.toFixed(1)} ${y1.toFixed(1)} L ${x2.toFixed(1)} ${y2.toFixed(1)}`);
    guiaPonta.setAttribute('cx', x2.toFixed(1)); guiaPonta.setAttribute('cy', y2.toFixed(1));
    const comp = guiaPath.getTotalLength();
    guia.style.setProperty('--comp', comp.toFixed(1));
    if (animar && !reduz.matches) {
      guia.classList.remove('ver', 'fixa');
      guiaPath.getBoundingClientRect();
      requestAnimationFrame(() => guia.classList.add('ver'));
      setTimeout(() => { if (ativa) guia.classList.add('fixa'); }, 650);
    } else {
      guia.classList.add('ver', 'fixa');
    }
  }
  addEventListener('resize', () => { if (ativa) desenharGuia(false); });
})();
