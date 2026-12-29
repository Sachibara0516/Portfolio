/* Runs before first paint so the saved theme never flashes. */
(() => {
  let saved = null;
  try { saved = localStorage.getItem('theme'); } catch { /* storage can be blocked */ }
  const dark = saved ? saved === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  const root = document.documentElement;
  root.dataset.theme = dark ? 'dark' : 'light';
  /* Lets the project strips start folded without a layout jump. */
  root.classList.add('js');
})();
