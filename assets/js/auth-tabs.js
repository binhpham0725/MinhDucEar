// Shared by the player and the standalone sign-in pages.
document.querySelectorAll('.auth-tabs').forEach(group => {
  const tabs = [...group.querySelectorAll('[role="tab"]')];
  const alert = group.closest('.account-panel').querySelector('.auth-alert');
  const select = selected => {
    tabs.forEach(tab => {
      const active = tab === selected;
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
      document.getElementById(tab.getAttribute('aria-controls')).classList.toggle('hidden', !active);
    });
    alert.classList.add('hidden');
  };
  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => select(tab));
    tab.addEventListener('keydown', event => {
      const targets = {
        ArrowLeft: (index + tabs.length - 1) % tabs.length,
        ArrowRight: (index + 1) % tabs.length,
        Home: 0,
        End: tabs.length - 1
      };
      const next = tabs[targets[event.key]];
      if (!next) return;
      event.preventDefault();
      select(next);
      next.focus();
    });
  });
});
