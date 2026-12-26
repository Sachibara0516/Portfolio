const { select } = window.ProjectUI;
const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];

const MONTHLY_INCOME = 48000;
const GOAL_REMAINING = 60000 - 40800;
const PLAN_START = { year: 2026, month: 8 }; // September, zero-based
const peso = (value) => `₱${Math.round(value).toLocaleString('en-PH')}`;

const views = $$('[data-fin-view]');
const showView = (name) => {
  select(views, views.find((button) => button.dataset.finView === name));
  $('#finView').textContent = name;
  $('.fin-dashboard').classList.toggle('single', name !== 'Overview');
  $$('[data-views]').forEach((panel) => { panel.hidden = !panel.dataset.views.split(',').includes(name); });
};
views.forEach((button) => button.addEventListener('click', () => showView(button.dataset.finView)));

$('#privacyToggle').addEventListener('click', ({ currentTarget }) => {
  const hidden = currentTarget.getAttribute('aria-pressed') !== 'true';
  currentTarget.setAttribute('aria-pressed', String(hidden));
  $$('.money').forEach((node) => {
    node.classList.toggle('blurred', hidden);
    node.toggleAttribute('aria-hidden', hidden);
    if (hidden) node.setAttribute('aria-hidden', 'true');
  });
});

const allocations = $$('[data-allocation]');
const updatePlan = () => {
  let total = 0;
  allocations.forEach((input) => {
    const percent = Number(input.value);
    total += percent;
    $(`#${input.dataset.allocation}Value`).textContent = `${percent}% · ${peso((MONTHLY_INCOME * percent) / 100)}`;
  });
  $('#planTotal').textContent = `${total}%`;
  $('#planTotal').style.color = total === 100 ? '' : '#ff9d8c';
  $('#planHint').textContent = total === 100
    ? 'Your plan accounts for the full monthly income.'
    : total > 100
      ? `Reduce categories by ${total - 100}% to balance the plan.`
      : `${100 - total}% is not assigned yet.`;
};
allocations.forEach((input) => input.addEventListener('input', updatePlan));

$('#contributionSlider').addEventListener('input', ({ target }) => {
  const contribution = Number(target.value);
  const months = Math.ceil(GOAL_REMAINING / contribution);
  $('#contributionValue').textContent = peso(contribution);
  $('#goalDate').textContent = new Date(PLAN_START.year, PLAN_START.month + months, 1)
    .toLocaleDateString('en-PH', { month: 'long', year: 'numeric' });
});

showView('Overview');
