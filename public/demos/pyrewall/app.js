const { toast, select } = window.ProjectUI;
const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];

const chartPaths = {
  '1H': 'M0 189 C40 182 53 138 93 151 S148 180 180 111 S250 145 286 92 S343 122 386 64 S448 100 493 42 S562 76 604 31 S664 57 700 18',
  '24H': 'M0 151 C48 124 78 171 118 116 S189 143 226 72 S294 119 332 83 S410 143 451 89 S528 51 567 77 S646 31 700 54',
  '7D': 'M0 176 C61 144 93 159 133 126 S210 131 252 104 S323 124 368 75 S448 96 492 66 S579 81 621 40 S672 39 700 24',
};

const ranges = $$('[data-range]');
ranges.forEach((button) => button.addEventListener('click', () => {
  select(ranges, button);
  const path = chartPaths[button.dataset.range];
  $('#trafficLine').setAttribute('d', path);
  $('#trafficArea').setAttribute('d', `${path} L700 220 L0 220Z`);
  $('.point').style.display = button.dataset.range === '1H' ? '' : 'none';
}));

$$('.rule-switch').forEach((button) => button.addEventListener('click', () => {
  const on = button.classList.toggle('on');
  button.setAttribute('aria-pressed', String(on));
  toast(`${button.getAttribute('aria-label')} ${on ? 'enabled' : 'paused'}.`);
}));

const rows = $$('#eventRows tr');
const filterEvents = () => {
  const query = $('#eventSearch').value.trim().toLowerCase();
  rows.forEach((row) => { row.hidden = !row.textContent.toLowerCase().includes(query); });
  $('#eventsEmpty').hidden = rows.some((row) => !row.hidden);
};
$('#eventSearch').addEventListener('input', filterEvents);
$('#clearFilter').addEventListener('click', () => {
  $('#eventSearch').value = '';
  filterEvents();
  $('#eventSearch').focus();
});

const views = $$('[data-pyre-view]');
const showView = (name) => {
  select(views, views.find((button) => button.dataset.pyreView === name));
  $('#viewLabel').textContent = name;
  $('#viewTitle').textContent = name === 'Overview' ? 'Network overview' : name;
  $$('[data-views]').forEach((panel) => { panel.hidden = !panel.dataset.views.split(',').includes(name); });
};
views.forEach((button) => button.addEventListener('click', () => showView(button.dataset.pyreView)));

$('#scanButton').addEventListener('click', ({ currentTarget: button }) => {
  button.disabled = true;
  button.textContent = 'Scanning…';
  window.setTimeout(() => {
    button.disabled = false;
    button.textContent = 'Run quick scan';
    const high = rows.filter((row) => row.querySelector('.severity').textContent === 'High').length;
    showView('Security events');
    toast(`Sample scan finished: ${rows.length} events, ${high} high severity.`);
  }, 900);
});

showView('Overview');
select(ranges, ranges[0]);
