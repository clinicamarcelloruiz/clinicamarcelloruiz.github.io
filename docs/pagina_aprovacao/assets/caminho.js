// O caminho da comida: uma trilha desenhada à mão que se pinta com a rolagem,
// a bolinha de comida descendo por ela e passando por dentro de cada órgão.
(() => {
  const area = document.getElementById('paradas');
  if (!area) return;
  const reduz = matchMedia('(prefers-reduced-motion: reduce)');
  const celular = matchMedia('(max-width: 767px)');
  const NS = 'http://www.w3.org/2000/svg';

  const svg = area.querySelector('.trilha');
  const fantasma = svg.querySelector('.trilha-fantasma');
  const giz = svg.querySelector('.trilha-giz');
  const tinta = svg.querySelector('.trilha-tinta');
  const bolinha = svg.querySelector('.bolinha');
  const notaInicio = area.querySelector('.nota-inicio');
  const notaFim = area.querySelector('.nota-fim');
  const paradas = [...area.querySelectorAll('.parada')];
  const caixas = paradas.map((p) => p.querySelector('.parada-orgao'));
  const imgs = paradas.map((p) => p.querySelector('.orgao-flutua img'));
  const textos = paradas.map((p) => p.querySelector('.parada-texto'));
  const notas = paradas.map((p) => p.querySelector('.nota-orgao'));

  // caminho liso só para medir; o desenhado é uma versão com a mão tremendo um pouco
  const medidor = document.createElementNS(NS, 'path');
  medidor.setAttribute('class', 'trilha-medida');
  svg.prepend(medidor);

  let px = new Float32Array(0);
  let py = new Float32Array(0);
  let pl = new Float32Array(0);
  let total = 1;
  let marcos = [];
  let orgaos = [];
  let lAtual = 0;
  let ativo = false;
  let rodando = false;
  let pronto = false;
  let ultimo = { y: NaN, l: NaN };
  let escala = 1;
  const estado = paradas.map(() => ({ visitada: false, passando: false }));

  const rel = (el, a) => {
    const b = el.getBoundingClientRect();
    return { x: b.left - a.left, y: b.top - a.top, w: b.width, h: b.height };
  };

  function monta() {
    const a = area.getBoundingClientRect();
    const W = area.clientWidth;
    const H = area.clientHeight;
    if (!W || !H) return;
    const cel = celular.matches;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.setAttribute('width', W);
    svg.setAttribute('height', H);

    const cx = caixas.map((c) => rel(c, a));
    const C = cx.map((r) => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 }));
    const T = textos.map((t) => rel(t, a));
    // de que lado está a anotação de cada órgão, para a trilha chegar pelo outro
    const lado = notas.map((n, i) => {
      const r = rel(n, a);
      return { x: r.x + r.w / 2 > C[i].x ? 1 : -1, embaixo: r.y > cx[i].y + cx[i].h - 2 };
    });
    orgaos = cx.map((r) => ({ top: r.y, bottom: r.y + r.h }));

    notaInicio.classList.toggle('no-alto', cel);
    const S = { x: C[0].x, y: cel ? notaInicio.offsetHeight + 26 : 34 };
    const fimY = H - 36;
    let d = `M${S.x} ${S.y}`;
    const juncoes = [];
    let fim;

    if (!cel) {
      const A = Math.min(170, cx[0].w * 0.3);
      const saida = [1, -1, 1, 1, -1];
      const dy0 = C[0].y - S.y;
      const entra0 = lado[0].embaixo ? 1 : -lado[0].x;
      d += ` C${S.x + A * 0.4} ${S.y + dy0 * 0.45} ${C[0].x + entra0 * A} ${C[0].y - dy0 * 0.45} ${C[0].x} ${C[0].y}`;
      juncoes.push(d);
      for (let i = 0; i < C.length - 1; i++) {
        const p = C[i];
        const q = C[i + 1];
        const dy = q.y - p.y;
        const sai = lado[i].embaixo ? -lado[i].x : saida[i];
        const entra = lado[i + 1].embaixo ? sai : -lado[i + 1].x;
        d += ` C${p.x + sai * A} ${p.y + dy * 0.42} ${q.x + entra * A} ${q.y - dy * 0.42} ${q.x} ${q.y}`;
        juncoes.push(d);
      }
      const z = C[C.length - 1];
      const dyf = fimY - z.y;
      const sai = lado[C.length - 1].embaixo ? -lado[C.length - 1].x : saida[C.length - 1];
      d += ` C${z.x + sai * A} ${z.y + dyf * 0.5} ${z.x} ${fimY - dyf * 0.3} ${z.x} ${fimY}`;
      fim = { x: z.x, y: fimY };
    } else {
      // no celular a trilha desce pela margem e entra em cada órgão por cima
      const L = 9;
      d += ` C${S.x} ${S.y + 30} ${C[0].x} ${C[0].y - 50} ${C[0].x} ${C[0].y}`;
      juncoes.push(d);
      for (let i = 0; i < C.length; i++) {
        const p = C[i];
        const y1 = T[i].y - 14;
        d += ` C${p.x} ${p.y + (y1 - p.y) * 0.85} ${L + 34} ${y1 - 4} ${L} ${y1 + 6}`;
        if (i < C.length - 1) {
          const q = C[i + 1];
          const y2 = cx[i + 1].y - 34;
          d += ` L${L} ${y2}`;
          d += ` C${L} ${y2 + 46} ${q.x - 64} ${q.y - 46} ${q.x} ${q.y}`;
          juncoes.push(d);
        } else {
          d += ` L${L} ${fimY}`;
        }
      }
      fim = { x: L, y: fimY };
    }

    // comprimento liso até o centro de cada órgão
    const lj = juncoes.map((dd) => {
      medidor.setAttribute('d', dd);
      return medidor.getTotalLength();
    });
    medidor.setAttribute('d', d);
    const Ls = medidor.getTotalLength();
    const passo = 6;
    const n = Math.ceil(Ls / passo) + 1;
    px = new Float32Array(n);
    py = new Float32Array(n);
    pl = new Float32Array(n);
    let linha = '';
    let linha2 = '';
    let acum = 0;
    let ant = medidor.getPointAtLength(0);
    let antX = 0;
    let antY = 0;
    for (let k = 0; k < n; k++) {
      const s = Math.min(Ls, k * passo);
      const p = k === 0 ? ant : medidor.getPointAtLength(s);
      const prox = k === 0 ? medidor.getPointAtLength(Math.min(Ls, 2)) : p;
      const base = k === 0 ? p : ant;
      let tx = prox.x - base.x;
      let ty = prox.y - base.y;
      const m = Math.hypot(tx, ty) || 1;
      tx /= m;
      ty /= m;
      const w = 1.2 * Math.sin(s / 23) + 0.7 * Math.sin(s / 9.3 + 1.7);
      const x = p.x - ty * w;
      const y = p.y + tx * w;
      if (k) acum += Math.hypot(x - antX, y - antY);
      px[k] = x;
      py[k] = y;
      pl[k] = acum;
      antX = x;
      antY = y;
      ant = p;
      linha += `${k ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`;
      const w2 = w + 1.3 * Math.sin(s / 5.3);
      linha2 += `${k ? 'L' : 'M'}${(p.x - ty * w2).toFixed(1)} ${(p.y + tx * w2).toFixed(1)}`;
    }
    total = acum || 1;
    fantasma.setAttribute('d', linha);
    tinta.setAttribute('d', linha);
    giz.setAttribute('d', linha2);

    // a rolagem é traduzida em comprimento por trechos: de um órgão ao outro
    marcos = [{ y: S.y, l: 0 }];
    lj.forEach((s, i) => marcos.push({ y: C[i].y, l: pl[Math.min(n - 1, Math.round(s / passo))] }));
    marcos.push({ y: fim.y, l: total });

    // anotações de começo e fim, coladas na trilha
    if (cel) {
      notaInicio.style.top = '0px';
    } else {
      notaInicio.style.right = 'auto';
      notaInicio.style.left = `${S.x + 30}px`;
      notaInicio.style.top = `${S.y - 6}px`;
    }
    escala = cel ? 0.85 : 1;
    notaFim.style.left = `${fim.x + 26}px`;
    notaFim.style.top = `${fim.y - 20}px`;

    pronto = true;
    ultimo = { y: NaN, l: NaN };
    if (reduz.matches) {
      lAtual = total;
      desenha(true);
    } else {
      lAtual = comprimento(alvo());
      desenha(true);
    }
  }

  const alvo = () => innerHeight * 0.56 - area.getBoundingClientRect().top;

  function comprimento(y) {
    if (y <= marcos[0].y) return 0;
    for (let k = 0; k < marcos.length - 1; k++) {
      const m0 = marcos[k];
      const m1 = marcos[k + 1];
      if (y < m1.y) return m0.l + (m1.l - m0.l) * ((y - m0.y) / (m1.y - m0.y));
    }
    return total;
  }

  function ponto(l) {
    let lo = 0;
    let hi = pl.length - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (pl[mid] < l) lo = mid; else hi = mid;
    }
    const seg = pl[hi] - pl[lo] || 1;
    const f = Math.max(0, Math.min(1, (l - pl[lo]) / seg));
    return [px[lo] + (px[hi] - px[lo]) * f, py[lo] + (py[hi] - py[lo]) * f];
  }

  function desenha(forca) {
    if (!pronto) return;
    if (!forca && Math.abs(lAtual - ultimo.l) < 0.05) return;
    ultimo.l = lAtual;
    const off = (1 - lAtual / total).toFixed(5);
    tinta.style.strokeDashoffset = off;
    giz.style.strokeDashoffset = off;
    const [x, y] = ponto(lAtual);
    bolinha.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${escala})`);
    paradas.forEach((p, i) => {
      const e = estado[i];
      const visitada = lAtual >= marcos[i + 1].l - 1;
      const o = orgaos[i];
      const h = o.bottom - o.top;
      const passando = !reduz.matches && y > o.top + h * 0.18 && y < o.bottom - h * 0.18;
      if (visitada !== e.visitada) { e.visitada = visitada; p.classList.toggle('visitada', visitada); }
      if (passando !== e.passando) { e.passando = passando; p.classList.toggle('passando', passando); }
    });
  }

  // cada órgão gira um pouco enquanto atravessa a tela
  function giraOrgaos() {
    const vh = innerHeight;
    const rs = caixas.map((c) => c.getBoundingClientRect());
    rs.forEach((r, i) => {
      if (r.bottom < -200 || r.top > vh + 200) return;
      const p = Math.max(-1, Math.min(1, (r.top + r.height / 2 - vh / 2) / (vh * 0.8)));
      imgs[i].style.transform = `perspective(1100px) rotateY(${(-p * 14).toFixed(2)}deg) rotateX(${(p * 5).toFixed(2)}deg) translateY(${(p * 22).toFixed(1)}px)`;
    });
  }

  function laco() {
    if (!ativo || reduz.matches) { rodando = false; return; }
    const y = alvo();
    const meta = comprimento(y);
    const dl = meta - lAtual;
    lAtual += Math.abs(dl) < 0.4 ? dl : dl * 0.14;
    desenha(false);
    if (y !== ultimo.y) { ultimo.y = y; giraOrgaos(); }
    requestAnimationFrame(laco);
  }
  function liga() {
    if (rodando || reduz.matches) return;
    rodando = true;
    requestAnimationFrame(laco);
  }

  new IntersectionObserver(([e]) => {
    ativo = e.isIntersecting;
    if (ativo) liga();
  }, { rootMargin: '300px 0px' }).observe(area);

  // entrada das paradas e das anotações, uma vez só
  const revela = new IntersectionObserver((es) => {
    es.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add('vista');
      revela.unobserve(e.target);
    });
  }, { rootMargin: '0px 0px -18% 0px' });
  const consultaTexto = document.querySelector('.consulta-texto');
  [...paradas, notaInicio, notaFim, consultaTexto, ...document.querySelectorAll('[data-revela], .nota-duvidas')].forEach((el) => el && revela.observe(el));
  const consulta = document.getElementById('consulta');
  if (consulta) {
    new IntersectionObserver(([e]) => {
      document.body.classList.toggle('consulta-visivel', e.isIntersecting);
    }, { rootMargin: '0px 0px -25% 0px' }).observe(consulta);
  }

  let agendado = false;
  const remonta = () => {
    if (agendado) return;
    agendado = true;
    requestAnimationFrame(() => { agendado = false; monta(); });
  };
  new ResizeObserver(remonta).observe(area);
  celular.addEventListener('change', remonta);
  reduz.addEventListener('change', () => { monta(); liga(); });
  document.fonts?.ready.then(remonta);
  monta();
})();
