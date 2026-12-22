// Janela de fotos de cada unidade e os posts do Instagram que tocam sozinhos
(() => {
  const reduz = matchMedia('(prefers-reduced-motion: reduce)');

  // ---------- unidades ----------
  let gatilho = null;

  const abrir = (id, origem) => {
    const d = document.getElementById(id);
    if (!d || d.open) return;
    gatilho = origem || null;
    const lista = d.querySelector('.unidade-fotos');
    if (lista) lista.scrollLeft = 0;
    d.showModal();
    d.querySelector('.unidade-fechar').focus({ preventScroll: true });
  };

  const fecharTour = (d) => {
    const tour = d.querySelector('.unidade-tour');
    const bt = d.querySelector('.unidade-360');
    if (!tour || tour.hidden) return;
    tour.hidden = true;
    tour.replaceChildren();
    d.querySelector('.unidade-galeria').hidden = false;
    bt.setAttribute('aria-pressed', 'false');
    bt.querySelector('[data-rotulo]').textContent = 'Passear em 360°';
  };

  document.querySelectorAll('[data-unidade]').forEach((b) => {
    b.addEventListener('click', () => abrir(b.dataset.unidade, b));
  });

  // clicar em qualquer parte do postal (fora dos links) também abre
  document.querySelectorAll('.postal').forEach((p) => {
    const b = p.querySelector('[data-unidade]');
    if (!b) return;
    p.classList.add('tem-fotos');
    p.addEventListener('click', (e) => {
      if (e.target.closest('a, button')) return;
      if (getSelection && String(getSelection()).length) return;
      abrir(b.dataset.unidade, b);
    });
  });

  document.querySelectorAll('dialog.unidade').forEach((d) => {
    const lista = d.querySelector('.unidade-fotos');
    const itens = [...lista.children];
    const atual = d.querySelector('[data-atual]');
    const ant = d.querySelector('.unidade-ant');
    const prox = d.querySelector('.unidade-prox');

    const indice = () => Math.round(lista.scrollLeft / Math.max(1, lista.clientWidth));
    const marcar = () => {
      const i = Math.min(itens.length - 1, Math.max(0, indice()));
      atual.textContent = String(i + 1);
      ant.disabled = i === 0;
      prox.disabled = i === itens.length - 1;
    };
    const ir = (passo) => {
      const i = Math.min(itens.length - 1, Math.max(0, indice() + passo));
      lista.scrollTo({ left: i * lista.clientWidth, behavior: reduz.matches ? 'auto' : 'smooth' });
    };
    let espera;
    lista.addEventListener('scroll', () => { cancelAnimationFrame(espera); espera = requestAnimationFrame(marcar); }, { passive: true });
    d.querySelectorAll('[data-passo]').forEach((b) => b.addEventListener('click', () => ir(Number(b.dataset.passo))));
    lista.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') { e.preventDefault(); ir(1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); ir(-1); }
    });
    d.addEventListener('toggle', () => { if (d.open) marcar(); });

    d.querySelector('[data-fechar]').addEventListener('click', () => d.close());
    // clique no fundo escuro fecha
    d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
    d.addEventListener('close', () => {
      fecharTour(d);
      if (gatilho && document.contains(gatilho)) gatilho.focus({ preventScroll: true });
      gatilho = null;
    });

    // tour 360: só carrega quando a pessoa pede
    const bt = d.querySelector('.unidade-360');
    if (bt) {
      bt.addEventListener('click', () => {
        const tour = d.querySelector('.unidade-tour');
        if (!tour.hidden) { fecharTour(d); return; }
        const f = document.createElement('iframe');
        f.src = bt.dataset.tour;
        f.title = 'Tour 360° da unidade';
        f.allow = 'fullscreen; xr-spatial-tracking';
        f.allowFullscreen = true;
        f.loading = 'eager';
        tour.replaceChildren(f);
        tour.hidden = false;
        d.querySelector('.unidade-galeria').hidden = true;
        bt.setAttribute('aria-pressed', 'true');
        bt.querySelector('[data-rotulo]').textContent = 'Voltar às fotos';
      });
    }
  });

  // ---------- Instagram ----------
  const videos = [...document.querySelectorAll('.insta-video')];
  const carrosseis = [...document.querySelectorAll('.insta-carrossel')];
  const poupa = navigator.connection && navigator.connection.saveData;

  const tocar = (v) => {
    if (!v.src) { v.src = v.dataset.src; }
    const p = v.play();
    if (p && p.catch) p.catch(() => {});
  };

  // o carrossel passa os slides sozinho, devagar
  const giros = new Map();
  const girar = (c, ligar) => {
    clearInterval(giros.get(c));
    if (!ligar) return;
    const slides = [...c.querySelectorAll('.insta-slide')];
    let i = 0;
    giros.set(c, setInterval(() => {
      i = (i + 1) % (slides.length + 1);
      slides.forEach((s, k) => s.classList.toggle('on', k < i));
    }, 2600));
  };

  if ('IntersectionObserver' in window) {
    const obs = new IntersectionObserver((es) => {
      es.forEach((e) => {
        const alvo = e.target;
        const anima = !reduz.matches && !poupa;
        if (alvo.tagName === 'VIDEO') {
          if (e.isIntersecting && anima) tocar(alvo); else if (alvo.src) alvo.pause();
        } else {
          girar(alvo, e.isIntersecting && anima);
        }
      });
    }, { rootMargin: '120px 0px', threshold: 0.25 });
    videos.forEach((v) => obs.observe(v));
    carrosseis.forEach((c) => obs.observe(c));
  }

  reduz.addEventListener('change', () => {
    if (reduz.matches) {
      videos.forEach((v) => { if (v.src) v.pause(); });
      carrosseis.forEach((c) => girar(c, false));
    }
  });
})();
