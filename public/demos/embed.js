/* Runs first, so the demo bar never flashes when a demo is shown inside the home page. */
if (window.self !== window.top) document.documentElement.classList.add('embedded');
