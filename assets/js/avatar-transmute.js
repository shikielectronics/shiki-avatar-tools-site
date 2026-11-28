(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Keep the product name in the tab title (shared script builds it from the H1).
  const fixTitle = () => { document.title = 'Avatar Transmute — SHIKI™'; };
  document.addEventListener('shiki:languagechange', () => setTimeout(fixTitle, 0));
  setTimeout(fixTitle, 0);
  document.addEventListener('shiki:languagechange', () => {
    const active = document.querySelector('.at-step.is-active');
    if (active && stageTitle) {
      stageTitle.textContent = active.querySelector('h3').textContent;
      stageBody.textContent = active.querySelector('p').textContent;
    }
  });

  // Section 01: compact product navigation on scroll.
  const nav = document.querySelector('.at-nav');
  if (nav) {
    const onScroll = () => nav.classList.toggle('is-compact', scrollY > 48);
    addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  // Section 03: Before / After comparison slider.
  const ba = document.querySelector('.at-ba');
  const range = document.getElementById('at-ba-range');
  if (ba && range) {
    range.addEventListener('input', () => ba.style.setProperty('--pos', `${range.value}%`));
  }

  // Section 05: scroll-linked workflow stage.
  const stageNum = document.getElementById('at-stage-num');
  const stageTitle = document.getElementById('at-stage-title');
  const stageBody = document.getElementById('at-stage-body');
  const stageBar = document.getElementById('at-stage-bar');
  const steps = [...document.querySelectorAll('.at-step')];
  if (steps.length && stageTitle && 'IntersectionObserver' in window) {
    const show = (step) => {
      steps.forEach(s => s.classList.toggle('is-active', s === step));
      const i = steps.indexOf(step);
      stageNum.textContent = step.dataset.num;
      stageTitle.textContent = step.querySelector('h3').textContent;
      stageBody.textContent = step.querySelector('p').textContent;
      stageBar.style.width = `${((i + 1) / steps.length) * 100}%`;
    };
    const io = new IntersectionObserver(entries => {
      entries.forEach(e => { if (e.isIntersecting) show(e.target); });
    }, { rootMargin: '-38% 0px -38% 0px' });
    steps.forEach(s => io.observe(s));
    show(steps[0]);
  }

  // Reveal on scroll (page scope; shared script.js only reveals .card).
  const items = [...document.querySelectorAll('[data-at-reveal]')];
  if (items.length && !reduced && 'IntersectionObserver' in window) {
    document.documentElement.classList.add('at-reveal-ready');
    const io = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (e.isIntersecting) { e.target.classList.add('is-visible'); io.unobserve(e.target); }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px 40px 0px' });
    items.forEach(el => io.observe(el));
  }
})();
