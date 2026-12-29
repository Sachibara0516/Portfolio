/* Runs before first paint so the saved theme never flashes. */
(() => {
  let saved = null;
  try { saved = localStorage.getItem('theme'); } catch { /* storage can be blocked */ }
  const dark = saved ? saved === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  const root = document.documentElement;
  root.dataset.theme = dark ? 'dark' : 'light';
  /* Set before layout so the 3D scenes never move the page when they load. */
  if (window.WebGLRenderingContext) {
    root.classList.add('scene');
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) root.classList.add('motion');
  }
})();
