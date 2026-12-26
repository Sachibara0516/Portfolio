/* Runs before first paint so the saved theme never flashes. */
(() => {
  let saved = null;
  try { saved = localStorage.getItem('theme'); } catch { /* storage can be blocked */ }
  const dark = saved ? saved === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
})();
