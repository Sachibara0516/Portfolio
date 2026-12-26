const { toast, select } = window.ProjectUI;
const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];

const FIRST_DATE = 'Tue, 22 Sep';
const state = { step: 1, care: '', date: FIRST_DATE, time: '' };
const panels = $$('.booking-panel');
const steps = $$('.progress-step');
const next = $('#nextStep');
const back = $('#backStep');
const cares = $$('[data-care]');
const dates = $$('[data-date]');
const times = $$('[data-time]');

const canContinue = () => (state.step === 1 ? Boolean(state.care) : state.step === 2 ? Boolean(state.time) : true);

const render = ({ moveFocus = false } = {}) => {
  panels.forEach((panel) => panel.classList.toggle('active', Number(panel.dataset.step) === state.step));
  steps.forEach((step, index) => step.classList.toggle('active', index < state.step));
  $('#stepLabel').textContent = `Step ${state.step} of 3`;
  back.hidden = state.step === 1;
  next.textContent = state.step === 3 ? 'Confirm appointment' : 'Continue';
  next.disabled = !canContinue();
  $('#confirmCare').textContent = state.care;
  $('#confirmTime').textContent = `${state.date} · ${state.time}`;
  if (moveFocus) panels[state.step - 1].querySelector('h3').focus();
};

const toggleFlow = (done) => {
  $('#bookingSuccess').classList.toggle('show', done);
  ['#bookingActions', '.booking-progress', '.booking-meta'].forEach((selector) => { $(selector).hidden = done; });
};

cares.forEach((button) => button.addEventListener('click', () => {
  select(cares, button, 'selected');
  state.care = button.dataset.care;
  render();
}));
dates.forEach((button) => button.addEventListener('click', () => {
  select(dates, button);
  state.date = button.dataset.date;
}));
times.forEach((button) => button.addEventListener('click', () => {
  select(times, button, 'selected');
  state.time = button.dataset.time;
  render();
}));

next.addEventListener('click', () => {
  if (state.step < 3) {
    state.step += 1;
    render({ moveFocus: true });
    return;
  }
  panels.forEach((panel) => panel.classList.remove('active'));
  toggleFlow(true);
  $('#restartBooking').focus();
  toast('Appointment reserved in this prototype.');
});
back.addEventListener('click', () => {
  state.step = Math.max(1, state.step - 1);
  render({ moveFocus: true });
});
$('#restartBooking').addEventListener('click', () => {
  Object.assign(state, { step: 1, care: '', date: FIRST_DATE, time: '' });
  select(cares, null, 'selected');
  select(times, null, 'selected');
  select(dates, dates[0]);
  toggleFlow(false);
  render({ moveFocus: true });
});

$('#contrastToggle').addEventListener('click', ({ currentTarget }) => {
  const on = $('.care-app').classList.toggle('high-contrast');
  currentTarget.setAttribute('aria-pressed', String(on));
});
$('#textToggle').addEventListener('click', ({ currentTarget }) => {
  const on = document.documentElement.classList.toggle('demo-large-text');
  currentTarget.setAttribute('aria-pressed', String(on));
});
