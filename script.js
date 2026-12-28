(() => {
  'use strict';

  const root = document.documentElement;
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const mix = (a, b, t) => a + (b - a) * t;
  const range = (v, a, b) => clamp((v - a) / (b - a), 0, 1);
  const smoothstep = (t) => t * t * (3 - 2 * t);

  /* ---------- 1. Header scroll state & Mobile navigation ---------- */
  const header = $('.header');
  if (header) {
    const syncHeader = () => header.classList.toggle('is-scrolled', window.scrollY > 28);
    window.addEventListener('scroll', syncHeader, { passive: true });
    syncHeader();
  }

  const menuToggle = $('#menuToggle');
  const nav = $('#nav');
  if (menuToggle && nav) {
    menuToggle.addEventListener('click', () => {
      const isOpen = nav.classList.toggle('is-open');
      menuToggle.setAttribute('aria-expanded', String(isOpen));
    });
    $$('a', nav).forEach((link) => {
      link.addEventListener('click', () => {
        nav.classList.remove('is-open');
        menuToggle.setAttribute('aria-expanded', 'false');
      });
    });
  }

  /* ---------- 2. Títulos letra por letra (data-letras) & Scroll Reveals ---------- */
  if (!prefersReduced) {
    $$('[data-letras]').forEach((el) => {
      el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').trim());
      let idx = 0;
      const splitNode = (node) => {
        [...node.childNodes].forEach((child) => {
          if (child.nodeType === 3) {
            const frag = document.createDocumentFragment();
            child.textContent.split(/(\s+)/).forEach((chunk) => {
              if (!chunk) return;
              if (/^\s+$/.test(chunk)) {
                frag.append(' ');
                return;
              }
              const word = document.createElement('span');
              word.className = 'p';
              word.setAttribute('aria-hidden', 'true');
              [...chunk].forEach((ch) => {
                const letter = document.createElement('span');
                letter.className = 'l';
                letter.style.setProperty('--i', idx++);
                letter.textContent = ch;
                word.append(letter);
              });
              frag.append(word);
            });
            child.replaceWith(frag);
          } else if (child.nodeType === 1) {
            splitNode(child);
          }
        });
      };
      splitNode(el);
    });
  }

  const revealTargets = $$('[data-reveal], [data-letras]');
  if (prefersReduced || !('IntersectionObserver' in window)) {
    revealTargets.forEach((el) => el.classList.add('is-revealed'));
  } else {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-revealed');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.14, rootMargin: '0px 0px -36px 0px' }
    );
    revealTargets.forEach((el) => observer.observe(el));
  }

  /* ---------- 3. Hero: "O Mundo Muda de Cor" (trocador de projetos) ---------- */
  const hero = $('#hero');
  const stagePills = $$('.stage-pill');
  const floatCards = $$('[data-switch-v]');
  const browserUrl = $('#browserUrl');
  const browserStatus = $('#browserStatus');
  let activeVariant = '1';
  let userSelectedVariant = '1';
  let autoTimer = null;

  function applyStageVisual(v, updateUserChoice = true) {
    if (!hero) return;
    if (updateUserChoice) userSelectedVariant = v;
    if (activeVariant === v) return;

    const prev = activeVariant;
    activeVariant = v;
    hero.dataset.variante = v;

    $$(`.stage-img[data-v="${prev}"]`, hero).forEach((img) => {
      img.classList.add('saindo');
      setTimeout(() => img.classList.remove('saindo'), 520);
    });

    $$('.stage-img[data-v], .stage-3d__word[data-v]', hero).forEach((el) => {
      el.classList.toggle('ativo', el.dataset.v === v);
    });

    stagePills.forEach((btn) => {
      const isActive = btn.dataset.v === v;
      btn.classList.toggle('is-active', isActive);
      btn.setAttribute('aria-pressed', String(isActive));
    });

    floatCards.forEach((card) => {
      card.classList.toggle('is-current', card.dataset.switchV === v);
    });

    const activePill = stagePills.find((b) => b.dataset.v === v);
    if (activePill) {
      if (activePill.dataset.cor) root.style.setProperty('--hero-mundo', activePill.dataset.cor);
      if (activePill.dataset.luz) root.style.setProperty('--hero-luz', activePill.dataset.luz);
      if (browserUrl && activePill.dataset.url) browserUrl.textContent = activePill.dataset.url;
      if (browserStatus && activePill.dataset.status) browserStatus.textContent = activePill.dataset.status;
    }
  }

  function stopAutoSwitch() {
    if (autoTimer) {
      clearInterval(autoTimer);
      autoTimer = null;
    }
  }

  stagePills.forEach((btn) => {
    btn.addEventListener('click', () => {
      stopAutoSwitch();
      applyStageVisual(btn.dataset.v, true);
    });
  });

  floatCards.forEach((card) => {
    card.addEventListener('click', () => {
      stopAutoSwitch();
      const target = card.dataset.switchV;
      applyStageVisual(activeVariant === target ? '1' : target, true);
    });
  });

  if (!prefersReduced && stagePills.length > 1) {
    setTimeout(() => {
      autoTimer = setInterval(() => {
        if (window.scrollY > 70 || document.hidden) return;
        const order = stagePills.map((b) => b.dataset.v);
        const next = order[(order.indexOf(activeVariant) + 1) % order.length];
        applyStageVisual(next, true);
      }, 4800);
    }, 3200);
  }

  /* ---------- 4. Paralaxe fluido com lerp + Viagem no Scroll (Passagem de Bastão) ---------- */
  const vaga = $('#vaga');
  const viajante = $('#viajante');
  const viajanteChrome = $('#viajanteChrome');
  const parada1 = $('#parada-1');
  const desktopTravelMQ = window.matchMedia('(min-width: 1025px)');
  const finePointerMQ = window.matchMedia('(pointer: fine)');

  let targetMx = 0;
  let targetMy = 0;
  let currentMx = 0;
  let currentMy = 0;
  let travelProgress = 0;
  let travelPoints = null;
  let parallaxRaf = null;

  function docRect(el) {
    let x = 0;
    let y = 0;
    let node = el;
    while (node) {
      x += node.offsetLeft;
      y += node.offsetTop;
      node = node.offsetParent;
    }
    return {
      cx: x + el.offsetWidth / 2,
      cy: y + el.offsetHeight / 2,
      w: el.offsetWidth,
      h: el.offsetHeight,
    };
  }

  function renderViajante() {
    if (!viajante) return;

    if (!travelPoints) {
      // Sem viagem (mobile / tablet): painel limpo em repouso
      viajante.style.transform = '';
      viajante.style.opacity = '';
      viajante.classList.remove('is-flying');
      if (viajanteChrome) {
        viajanteChrome.style.opacity = '';
        viajanteChrome.style.transform = '';
      }
      viajante.style.setProperty('--screen-r', '0px');
      return;
    }

    const { o, dest, startScroll, endScroll } = travelPoints;
    const y = window.scrollY;
    const t = range(y, startScroll, endScroll);
    travelProgress = t;

    const arrived = t >= 0.998;
    const flying = t > 0.002 && !arrived;

    hero?.classList.toggle('is-traveling', flying || arrived);
    viajante.classList.toggle('is-flying', flying);
    parada1?.classList.toggle('chegou', arrived);

    // Garante que o projeto que pousa no Projeto 01 seja sempre Ideia Glass (sem flash)
    if (t > 0.08 && activeVariant !== '1') {
      applyStageVisual('1', false);
    } else if (t <= 0.02 && activeVariant !== userSelectedVariant) {
      applyStageVisual(userSelectedVariant, false);
    }

    if (arrived) {
      viajante.style.opacity = '0';
      return;
    }

    viajante.style.opacity = '1';

    const s = smoothstep(t);
    const cx = mix(o.cx, dest.cx, s);
    const cy = mix(o.cy, dest.cy, t);
    const scale = mix(1.01, dest.w / o.w, s);

    // Mistura tilt 3D do mouse no repouso (t=0) com voo suave até pousar plano (t=1)
    const restWeight = 1 - range(t, 0, 0.25);
    const rotX = mix(9 - currentMy * 2.4 * restWeight, 0, s);
    const rotY = currentMx * 3 * restWeight;
    const bankZ = Math.sin(t * Math.PI) * -4.5;
    const mouseShiftX = currentMx * -6 * restWeight;
    const mouseShiftY = currentMy * -6 * restWeight;

    const dx = cx - o.cx + mouseShiftX;
    const dy = cy - o.cy + mouseShiftY;

    viajante.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) perspective(1800px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) rotateZ(${bankZ.toFixed(2)}deg) scale(${scale.toFixed(4)})`;

    // Barra do browser desaparece suavemente e os cantos superiores arredondam para encaixar em #parada-1
    const chromeFade = 1 - range(t, 0, 0.42);
    if (viajanteChrome) {
      viajanteChrome.style.opacity = chromeFade.toFixed(3);
      viajanteChrome.style.transform = `translateY(${((1 - chromeFade) * 10).toFixed(1)}px)`;
    }
    const topRadius = mix(0, 12, range(t, 0.22, 0.85));
    viajante.style.setProperty('--screen-r', `${topRadius.toFixed(1)}px`);
  }

  function measureTravel() {
    if (!vaga || !viajante || !parada1 || prefersReduced || !desktopTravelMQ.matches) {
      root.classList.remove('viagem');
      parada1?.classList.remove('chegou');
      hero?.classList.remove('is-traveling');
      travelPoints = null;
      renderViajante();
      return;
    }

    root.classList.add('viagem');
    const o = docRect(vaga);
    const dest = docRect(parada1);
    const startScroll = Math.max(70, Math.round(o.cy - window.innerHeight * 0.56));
    const endScroll = Math.max(startScroll + 260, Math.round(dest.cy - window.innerHeight * 0.5));
    travelPoints = { o, dest, startScroll, endScroll };
    renderViajante();
  }

  // Loop suave de paralaxe do mouse (só roda enquanto há movimento para interpolar)
  function tickParallax() {
    currentMx += (targetMx - currentMx) * 0.12;
    currentMy += (targetMy - currentMy) * 0.12;

    if (hero) {
      hero.style.setProperty('--mx', currentMx.toFixed(3));
      hero.style.setProperty('--my', currentMy.toFixed(3));
    }

    if (travelProgress < 0.25) {
      renderViajante();
    }

    if (Math.abs(targetMx - currentMx) > 0.002 || Math.abs(targetMy - currentMy) > 0.002) {
      parallaxRaf = requestAnimationFrame(tickParallax);
    } else {
      parallaxRaf = null;
    }
  }

  if (hero && !prefersReduced && finePointerMQ.matches) {
    hero.addEventListener(
      'pointermove',
      (e) => {
        if (!desktopTravelMQ.matches) return;
        const r = hero.getBoundingClientRect();
        targetMx = clamp(((e.clientX - r.left) / r.width) * 2 - 1, -1, 1);
        targetMy = clamp(((e.clientY - r.top) / r.height) * 2 - 1, -1, 1);
        if (!parallaxRaf) parallaxRaf = requestAnimationFrame(tickParallax);
      },
      { passive: true }
    );

    hero.addEventListener('pointerleave', () => {
      targetMx = 0;
      targetMy = 0;
      if (!parallaxRaf) parallaxRaf = requestAnimationFrame(tickParallax);
    });
  }

  /* ---------- 5. Cena Presa Curta: Processo construindo o site ao vivo ---------- */
  const processoSecao = $('[data-presa]');
  const processoItens = processoSecao ? $$('.processo-item', processoSecao) : [];
  const stickyMQ = window.matchMedia('(min-width: 961px)');
  let manualStep = null;

  function setProcessStep(etapa) {
    if (!processoSecao) return;
    processoSecao.dataset.etapa = String(etapa);
    processoItens.forEach((li, i) => {
      const idx = i + 1;
      li.classList.toggle('acesa', idx <= etapa);
      li.classList.toggle('atual', idx === etapa);
    });
  }

  function updateStickyProcess() {
    if (!processoSecao || prefersReduced) return;

    if (!stickyMQ.matches) {
      // No mobile/tablet: permite tocar nas etapas sem travar o scroll
      const step = manualStep || 4;
      processoSecao.style.setProperty('--progresso', (step / 4).toFixed(3));
      setProcessStep(step);
      return;
    }

    const r = processoSecao.getBoundingClientRect();
    const travel = processoSecao.offsetHeight - (window.innerHeight - 76);
    const prog = travel > 0 ? clamp((-r.top + 76) / travel, 0, 1) : 1;
    processoSecao.style.setProperty('--progresso', prog.toFixed(4));
    const etapa = clamp(Math.floor(prog * 4) + 1, 1, 4);
    if (processoSecao.dataset.etapa !== String(etapa)) {
      setProcessStep(etapa);
    }
  }

  if (processoSecao && !prefersReduced) {
    processoSecao.style.setProperty('--telas', processoSecao.dataset.telas || '2.6');
    setProcessStep(1);

    processoItens.forEach((li, i) => {
      li.addEventListener('click', () => {
        const step = i + 1;
        if (!stickyMQ.matches) {
          manualStep = step;
          updateStickyProcess();
          return;
        }
        // No desktop, rola suavemente até a altura exata daquela etapa
        const secTop = docRect(processoSecao).cy - processoSecao.offsetHeight / 2;
        const travel = processoSecao.offsetHeight - (window.innerHeight - 76);
        const targetProg = (step - 0.65) / 4;
        window.scrollTo({
          top: Math.max(0, secTop - 76 + travel * clamp(targetProg, 0, 0.98)),
          behavior: 'smooth',
        });
      });
    });
  }

  /* ---------- 6. Rodapé: revelação da marca gigante com clip-path ---------- */
  const footer = $('#rodape');
  function updateFooterReveal() {
    if (!footer || prefersReduced) return;
    const r = footer.getBoundingClientRect();
    const prog = range(window.innerHeight - r.top, 40, Math.min(r.height, 360));
    footer.style.setProperty('--footer-prog', smoothstep(prog).toFixed(4));
  }

  /* ---------- Loop único de scroll (60fps com rAF) ---------- */
  let scrollQueued = false;
  function onScrollFrame() {
    scrollQueued = false;
    renderViajante();
    updateStickyProcess();
    updateFooterReveal();
  }

  window.addEventListener(
    'scroll',
    () => {
      if (scrollQueued) return;
      scrollQueued = true;
      requestAnimationFrame(onScrollFrame);
    },
    { passive: true }
  );

  function remeasureAll() {
    measureTravel();
    updateStickyProcess();
    updateFooterReveal();
  }

  window.addEventListener('resize', remeasureAll);
  window.addEventListener('load', remeasureAll);
  if (document.fonts?.ready) document.fonts.ready.then(remeasureAll);
  $$('img').forEach((img) => {
    if (!img.complete) img.addEventListener('load', remeasureAll, { once: true });
  });
  remeasureAll();

  /* ---------- 7. Orbital tech stack interactive legend highlight ---------- */
  const legendItems = $$('[data-tech-trigger]');
  const orbitItems = $$('.orbit__item[data-tech]');
  legendItems.forEach((item) => {
    const target = item.dataset.techTrigger;
    item.addEventListener('mouseenter', () => {
      orbitItems.forEach((orb) => orb.classList.toggle('is-highlighted', orb.dataset.tech === target));
    });
    item.addEventListener('mouseleave', () => {
      orbitItems.forEach((orb) => orb.classList.remove('is-highlighted'));
    });
  });

  /* ---------- 8. Project screen switcher (com crossfade suave) ---------- */
  $$('[data-project]').forEach((project) => {
    const mainImg = $('[data-main-img]', project);
    const thumbs = $$('.thumb', project);

    thumbs.forEach((btn) => {
      btn.addEventListener('click', () => {
        if (btn.classList.contains('is-active') || !mainImg) return;
        thumbs.forEach((t) => {
          t.classList.remove('is-active');
          t.setAttribute('aria-selected', 'false');
        });
        btn.classList.add('is-active');
        btn.setAttribute('aria-selected', 'true');

        const nextSrc = btn.dataset.src;
        const nextAlt = btn.dataset.alt;
        if (prefersReduced) {
          mainImg.src = nextSrc;
          mainImg.alt = nextAlt;
          return;
        }
        mainImg.classList.add('is-swapping');
        setTimeout(() => {
          mainImg.onload = () => mainImg.classList.remove('is-swapping');
          mainImg.src = nextSrc;
          mainImg.alt = nextAlt;
          if (mainImg.complete) mainImg.classList.remove('is-swapping');
        }, 120);
      });
    });
  });

  /* ---------- 9. FAQ accordion ---------- */
  $$('.faq-item').forEach((item) => {
    const btn = $('.faq-q', item);
    const body = $('.faq-a', item);

    btn?.addEventListener('click', () => {
      const isOpen = item.classList.toggle('is-open');
      btn.setAttribute('aria-expanded', String(isOpen));
      body.style.maxHeight = isOpen ? `${body.scrollHeight}px` : '0px';
    });
  });

  /* ---------- 10. Lightbox modal ---------- */
  const lightbox = $('#lightbox');
  const lightboxImg = $('#lightboxImg');
  const lightboxClose = $('#lightboxClose');

  $$('[data-lightbox-trigger]').forEach((trigger) => {
    trigger.addEventListener('click', () => {
      const img = $('img', trigger);
      if (!img) return;
      lightboxImg.src = img.src;
      lightboxImg.alt = img.alt;
      lightbox.classList.add('is-open');
      lightbox.setAttribute('aria-hidden', 'false');
    });
  });

  function closeLightbox() {
    lightbox?.classList.remove('is-open');
    lightbox?.setAttribute('aria-hidden', 'true');
    lightboxImg?.removeAttribute('src');
  }

  lightboxClose?.addEventListener('click', closeLightbox);
  lightbox?.addEventListener('click', (e) => {
    if (e.target === lightbox) closeLightbox();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && lightbox?.classList.contains('is-open')) {
      closeLightbox();
    }
  });

  /* ---------- 11. Monte seu Projeto + Toast ---------- */
  const recado = $('#recado');
  let recadoTimer;
  function avisar(texto) {
    if (!recado) return;
    recado.textContent = texto;
    recado.classList.add('visivel');
    clearTimeout(recadoTimer);
    recadoTimer = setTimeout(() => recado.classList.remove('visivel'), 2600);
  }

  const monteZona = $('#monteZona');
  const monteVazio = $('#monteVazio');
  const monteBrowser = $('#monteBrowser');
  const monteUrl = $('#monteUrl');
  const montePrazoBadge = $('#montePrazoBadge');
  const monteTipoLabel = $('#monteTipoLabel');
  const monteResumo = $('#monteResumo');
  const montePrazo = $('#montePrazo');
  const monteWhats = $('#monteWhats');
  const monteTipos = $$('.monte-tipo');
  const monteMods = $$('.monte-mod');

  if (monteZona && monteTipos.length) {
    let tipoAtual = monteTipos[0].dataset.tipo || 'Landing Page';
    let prazoAtual = monteTipos[0].dataset.prazo || '3 a 5 dias úteis';
    const selecionados = new Map();

    function tremerMockup() {
      if (!monteBrowser || prefersReduced) return;
      monteBrowser.classList.remove('tremeu');
      void monteBrowser.offsetWidth;
      monteBrowser.classList.add('tremeu');
    }

    function atualizarResumoMonte() {
      const lista = [...selecionados.keys()];
      const escopoTxt = lista.length
        ? `${tipoAtual} + ${lista.join(' + ')}`
        : `${tipoAtual} (estrutura essencial)`;

      if (monteResumo) monteResumo.textContent = escopoTxt;
      if (montePrazo) montePrazo.textContent = prazoAtual;
      if (montePrazoBadge) montePrazoBadge.textContent = prazoAtual;
      if (monteTipoLabel) monteTipoLabel.textContent = tipoAtual.toUpperCase();
      if (monteVazio) monteVazio.style.display = lista.length ? 'none' : '';

      if (monteWhats) {
        const msg = lista.length
          ? `Olá Luiz! Montei meu escopo no site do Luiz Victor Studio:\n• Tipo: ${tipoAtual}\n• Recursos: ${lista.join(', ')}\n• Prazo de referência: ${prazoAtual}\n\nPodemos conversar sobre um orçamento?`
          : `Olá Luiz! Montei meu escopo no site do Luiz Victor Studio: ${tipoAtual}. Podemos conversar sobre um orçamento?`;
        monteWhats.href = `https://wa.me/5511954067339?text=${encodeURIComponent(msg)}`;
      }
    }

    function selecionarTipo(tipoNome) {
      const btn = monteTipos.find((b) => b.dataset.tipo === tipoNome);
      if (!btn) return;
      monteTipos.forEach((b) => {
        const ativo = b === btn;
        b.classList.toggle('is-active', ativo);
        b.setAttribute('aria-pressed', String(ativo));
      });
      tipoAtual = btn.dataset.tipo;
      prazoAtual = btn.dataset.prazo || 'Prazo sob escopo';
      if (monteUrl && btn.dataset.slug) monteUrl.textContent = `escopo://${btn.dataset.slug}`;
      atualizarResumoMonte();
      tremerMockup();
    }

    monteTipos.forEach((btn) => {
      btn.addEventListener('click', () => selecionarTipo(btn.dataset.tipo));
    });

    // Atalhos nos cards da seção Serviços
    $$('[data-pick-tipo]').forEach((pick) => {
      pick.addEventListener('click', () => {
        selecionarTipo(pick.dataset.pickTipo);
        $('#monte')?.scrollIntoView({ behavior: prefersReduced ? 'auto' : 'smooth' });
      });
    });

    monteMods.forEach((btn) => {
      btn.addEventListener('click', () => {
        const nome = btn.dataset.mod;
        const badge = btn.dataset.badge || 'RECURSO';
        if (selecionados.has(nome)) {
          const el = selecionados.get(nome);
          selecionados.delete(nome);
          btn.setAttribute('aria-pressed', 'false');
          el.classList.add('saiu');
          setTimeout(() => el.remove(), 260);
          atualizarResumoMonte();
          return;
        }

        const bloco = document.createElement('div');
        bloco.className = 'monte-bloco';
        bloco.style.setProperty('--r0', `${(Math.random() * 10 - 5).toFixed(1)}deg`);
        bloco.innerHTML = `<span class="monte-bloco__badge">${badge}</span><strong>${nome}</strong>`;
        monteZona.append(bloco);
        selecionados.set(nome, bloco);
        btn.setAttribute('aria-pressed', 'true');
        atualizarResumoMonte();

        if (prefersReduced) {
          bloco.classList.add('pousou');
        } else {
          requestAnimationFrame(() => requestAnimationFrame(() => bloco.classList.add('pousou')));
          setTimeout(tremerMockup, 220);
        }
      });
    });

    $('#monteLimpar')?.addEventListener('click', () => {
      selecionados.forEach((el) => {
        el.classList.add('saiu');
        setTimeout(() => el.remove(), 240);
      });
      selecionados.clear();
      monteMods.forEach((b) => b.setAttribute('aria-pressed', 'false'));
      atualizarResumoMonte();
      avisar('Escopo limpo.');
    });

    $('#monteCopiar')?.addEventListener('click', async () => {
      const lista = [...selecionados.keys()];
      const texto = lista.length
        ? `Escopo Luiz Victor Studio: ${tipoAtual} + ${lista.join(' + ')} (${prazoAtual})`
        : `Escopo Luiz Victor Studio: ${tipoAtual} (${prazoAtual})`;
      try {
        await navigator.clipboard.writeText(texto);
        avisar('Resumo copiado! Só colar no WhatsApp ou nas suas notas.');
      } catch {
        avisar(texto);
      }
    });

    atualizarResumoMonte();
  }
})();
