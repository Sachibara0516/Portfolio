/* Helpers shared by the interactive prototypes. */
const toastNode = document.querySelector('.app-toast');
let toastTimer;

window.ProjectUI = {
  toast(message) {
    if (!toastNode) return;
    toastNode.textContent = message;
    toastNode.classList.add('show');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toastNode.classList.remove('show'), 2500);
  },
  /** Mark one control in a group as current, visually and for assistive tech. */
  select(buttons, current, className = 'active') {
    buttons.forEach((button) => {
      const on = button === current;
      button.classList.toggle(className, on);
      button.setAttribute('aria-pressed', String(on));
    });
  },
};
