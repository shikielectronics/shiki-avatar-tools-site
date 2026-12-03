(() => {
  const figure = document.querySelector('.export-benchmark');
  if (!figure || !('IntersectionObserver' in window)) return;

  const rows = Array.from(figure.querySelectorAll('.export-benchmark__version ~ .export-benchmark__row'), (row) => {
    const value = row.querySelector('[data-benchmark-value]');
    return { row, value, result: Number(value.textContent) };
  });
  const scale = Number(figure.dataset.benchmarkMax);
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const motionOff = () => reducedMotion.matches || document.documentElement.dataset.motion === 'off';

  const render = (remaining) => {
    for (const { row, value, result } of rows) {
      const seconds = result + (scale - result) * remaining;
      value.textContent = seconds.toFixed(3);
      row.style.setProperty('--export-ratio', seconds / scale);
    }
  };

  const observer = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    observer.disconnect();
    if (motionOff()) return;

    const start = performance.now();
    const duration = 1500;
    render(1);
    const tick = (now) => {
      const progress = Math.min((now - start) / duration, 1);
      if (progress === 1 || motionOff() || document.hidden) {
        render(0);
        return;
      }
      render((1 - progress) ** 3);
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }, { threshold: 0.25 });
  observer.observe(figure);
})();
