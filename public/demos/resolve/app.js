const { toast, select } = window.ProjectUI;
const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];

const newDialog = $('#ticketDialog');
const detailDialog = $('#detailDialog');
const filters = $$('[data-filter]');
const views = $$('[data-resolve-view]');
let activeTicket = null;
let activeFilter = 'all';
let nextId = 1043;

const priorityOf = (card) => ['high', 'medium', 'low'].find((level) => card.classList.contains(level));

const updateBoard = () => {
  const query = $('#ticketSearch').value.trim().toLowerCase();
  const cards = $$('.ticket-card');
  cards.forEach((card) => {
    const inFilter = activeFilter === 'all' || card.dataset.tags.split(' ').includes(activeFilter);
    const text = `${card.textContent} ${card.dataset.description}`.toLowerCase();
    card.hidden = !(inFilter && text.includes(query));
  });
  $$('[data-column]').forEach((list) => {
    const count = list.querySelectorAll('.ticket-card:not([hidden])').length;
    list.parentElement.querySelector('[data-column-count]').textContent = String(count);
    list.parentElement.querySelector('.empty-state').style.display = count ? 'none' : 'block';
  });
  const visible = cards.filter((card) => !card.hidden).length;
  $('#visibleCount').textContent = `${visible} visible ticket${visible === 1 ? '' : 's'}`;

  const open = cards.filter((card) => card.dataset.status !== 'resolved');
  $('#openMetric').textContent = String(open.length);
  $('#unassignedMetric').textContent = String(open.filter((card) => card.dataset.owner === 'Unassigned').length);
  $('#highMetric').textContent = String(open.filter((card) => priorityOf(card) === 'high').length);
  $('#resolvedMetric').textContent = String(cards.length - open.length);
};

const setFilter = (name) => {
  activeFilter = name;
  select(filters, filters.find((button) => button.dataset.filter === name));
  const view = name === 'mine' ? 'My tickets' : 'Queue';
  select(views, views.find((button) => button.dataset.resolveView === view));
  $('#resolveView').textContent = view;
  updateBoard();
};
filters.forEach((button) => button.addEventListener('click', () => setFilter(button.dataset.filter)));
views.forEach((button) => button.addEventListener('click', () => setFilter(button.dataset.resolveView === 'My tickets' ? 'mine' : 'all')));
$('#ticketSearch').addEventListener('input', updateBoard);

$('#openTicketDialog').addEventListener('click', () => newDialog.showModal());
$('#closeTicketDialog').addEventListener('click', () => newDialog.close());
$('#closeDetailDialog').addEventListener('click', () => detailDialog.close());

$('.ticket-board').addEventListener('click', (event) => {
  const card = event.target.closest('.ticket-card');
  if (!card) return;
  activeTicket = card;
  const priority = priorityOf(card);
  $('#detailId').textContent = card.dataset.id;
  $('#detailTitle').textContent = card.dataset.title;
  $('#detailDescription').textContent = card.dataset.description;
  $('#detailOwner').textContent = card.dataset.owner;
  $('#detailPriority').textContent = priority[0].toUpperCase() + priority.slice(1);
  $('#detailStatus').value = card.dataset.status;
  detailDialog.showModal();
});

$('#detailStatus').addEventListener('change', ({ target }) => {
  if (!activeTicket) return;
  activeTicket.dataset.status = target.value;
  $(`[data-column="${target.value}"]`).append(activeTicket);
  activeTicket.querySelector('.priority').textContent = target.value === 'resolved' ? 'Done' : priorityOf(activeTicket);
  detailDialog.close();
  updateBoard();
  toast(`Ticket moved to ${target.options[target.selectedIndex].text}.`);
});

const element = (tag, { className, text } = {}, ...children) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  node.append(...children);
  return node;
};

$('#ticketForm').addEventListener('submit', (event) => {
  event.preventDefault();
  const priority = $('#ticketPriority').value;
  const id = `R-${nextId}`;
  nextId += 1;
  const title = $('#ticketTitle').value.trim();
  const card = element('button', { className: `ticket-card ${priority}` },
    element('header', {}, element('span', { text: id }), element('i', { className: 'priority', text: priority })),
    element('h3', { text: title }),
    element('p', { text: $('#ticketDevice').value.trim() }),
    element('div', { className: 'ticket-footer' }, element('span', { text: 'Just now' }), element('b', { text: '?' })));
  card.type = 'button';
  Object.assign(card.dataset, {
    id, title, description: $('#ticketDescription').value.trim(), owner: 'Unassigned', status: 'new', tags: priority,
  });
  $('[data-column="new"]').prepend(card);
  event.target.reset();
  newDialog.close();
  $('#ticketSearch').value = '';
  setFilter('all');
  toast('Ticket created and added to New.');
});

setFilter('all');
