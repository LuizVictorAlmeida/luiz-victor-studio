// 1. Mobile navigation toggle
const menuToggle = document.getElementById('menuToggle');
const nav = document.getElementById('nav');

if (menuToggle && nav) {
  menuToggle.addEventListener('click', () => {
    const isOpen = nav.classList.toggle('is-open');
    menuToggle.setAttribute('aria-expanded', String(isOpen));
  });

  nav.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      nav.classList.remove('is-open');
      menuToggle.setAttribute('aria-expanded', 'false');
    });
  });
}

// 2. Scroll-triggered reveals (IntersectionObserver)
const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
if (!prefersReduced && 'IntersectionObserver' in window) {
  document.documentElement.classList.add('reveal-ready');
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-revealed');
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
  );

  document.querySelectorAll('[data-reveal]').forEach((el) => observer.observe(el));
}

// 3. 3D Hero mouse parallax
const heroStage = document.querySelector('[data-hero-parallax]');
if (heroStage && !prefersReduced) {
  const layers = heroStage.querySelectorAll('[data-parallax-depth]');
  const panel = heroStage.querySelector('.panel-3d');

  window.addEventListener('mousemove', (e) => {
    if (window.innerWidth <= 1024) return;
    const nx = (e.clientX / window.innerWidth - 0.5) * 2;
    const ny = (e.clientY / window.innerHeight - 0.5) * 2;

    layers.forEach((layer) => {
      const depth = Number(layer.dataset.parallaxDepth || 0);
      const tx = nx * depth;
      const ty = ny * depth;
      if (layer === panel) {
        layer.style.transform = `perspective(1800px) rotateX(${9 - ny * 2.2}deg) rotateY(${nx * 2.5}deg) translate3d(${tx}px, ${ty}px, 0) scale(1.01)`;
      } else {
        layer.style.transform = `translate3d(${tx}px, ${ty}px, 0)`;
      }
    });
  });

  window.addEventListener('mouseleave', () => {
    layers.forEach((layer) => {
      layer.style.transform = layer === panel ? 'perspective(1800px) rotateX(9deg) scale(1.01)' : '';
    });
  });
}

// 4. Orbital tech stack interactive legend highlight
const legendItems = document.querySelectorAll('[data-tech-trigger]');
const orbitItems = document.querySelectorAll('.orbit__item[data-tech]');

legendItems.forEach((item) => {
  const target = item.dataset.techTrigger;
  item.addEventListener('mouseenter', () => {
    orbitItems.forEach((orb) => {
      orb.classList.toggle('is-highlighted', orb.dataset.tech === target);
    });
  });
  item.addEventListener('mouseleave', () => {
    orbitItems.forEach((orb) => orb.classList.remove('is-highlighted'));
  });
});

// 5. Project screen switcher
document.querySelectorAll('[data-project]').forEach((project) => {
  const mainImg = project.querySelector('[data-main-img]');
  const thumbs = project.querySelectorAll('.thumb');

  thumbs.forEach((btn) => {
    btn.addEventListener('click', () => {
      thumbs.forEach((t) => t.classList.remove('is-active'));
      btn.classList.add('is-active');
      mainImg.src = btn.dataset.src;
      mainImg.alt = btn.dataset.alt;
    });
  });
});

// 6. FAQ accordion
document.querySelectorAll('.faq-item').forEach((item) => {
  const btn = item.querySelector('.faq-q');
  const body = item.querySelector('.faq-a');

  btn?.addEventListener('click', () => {
    const isOpen = item.classList.toggle('is-open');
    btn.setAttribute('aria-expanded', String(isOpen));
    body.style.maxHeight = isOpen ? `${body.scrollHeight}px` : '0px';
  });
});

// 7. Lightbox modal
const lightbox = document.getElementById('lightbox');
const lightboxImg = document.getElementById('lightboxImg');
const lightboxClose = document.getElementById('lightboxClose');

document.querySelectorAll('[data-lightbox-trigger]').forEach((trigger) => {
  trigger.addEventListener('click', () => {
    const img = trigger.querySelector('img');
    if (!img) return;
    lightboxImg.src = img.src;
    lightboxImg.alt = img.alt;
    lightbox.classList.add('is-open');
    lightbox.setAttribute('aria-hidden', 'false');
  });
});

function closeLightbox() {
  lightbox.classList.remove('is-open');
  lightbox.setAttribute('aria-hidden', 'true');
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
