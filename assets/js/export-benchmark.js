(() => {
  const value = document.querySelector('[data-benchmark-value]');
  const fill = document.querySelector('[data-benchmark-fill]');
  if (!value || !fill || !('IntersectionObserver' in window)) return;

  const result = Number(value.textContent);
  const scale = 100;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const motionOff = () => reducedMotion.matches || document.documentElement.dataset.motion === 'off';

  const render = (seconds) => {
    value.textContent = seconds.toFixed(3);
    fill.style.setProperty('--export-ratio', seconds / scale);
  };

  const observer = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    observer.disconnect();
    if (motionOff()) return;

    const start = performance.now();
    const duration = 1500;
    render(scale);
    const tick = (now) => {
      const progress = Math.min((now - start) / duration, 1);
      if (progress === 1 || motionOff() || document.hidden) {
        render(result);
        return;
      }
      render(result + (scale - result) * (1 - progress) ** 3);
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }, { threshold: 0.3 });
  observer.observe(value.closest('figure'));
})();
