(() => {
  const video = document.querySelector("[data-motion-demo]");
  if (!video) return;

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let inView = false;

  const syncPlayback = () => {
    const paused = document.hidden || !inView || reducedMotion.matches || document.documentElement.dataset.motion === "off";
    if (paused) {
      video.pause();
      return;
    }
    const playback = video.play();
    if (playback && typeof playback.catch === "function") playback.catch(() => {});
  };

  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      syncPlayback();
    }, { threshold: 0.12 });
    observer.observe(video);
  } else {
    inView = true;
  }

  document.addEventListener("visibilitychange", syncPlayback);
  new MutationObserver(syncPlayback).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-motion"]
  });

  if (typeof reducedMotion.addEventListener === "function") {
    reducedMotion.addEventListener("change", syncPlayback);
  } else if (typeof reducedMotion.addListener === "function") {
    reducedMotion.addListener(syncPlayback);
  }
  syncPlayback();
})();
