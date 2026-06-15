(function () {
  const toggleButton = document.getElementById('toggle-form');
  const formPanel = document.getElementById('form-panel');

  if (!toggleButton || !formPanel) {
    return;
  }

  const isEditing = formPanel.getAttribute('data-editing') === 'true';

  function openPanel() {
    formPanel.classList.remove('panel-hidden');
    toggleButton.setAttribute('aria-expanded', 'true');
    const firstInput = formPanel.querySelector('input');
    if (firstInput) {
      firstInput.focus();
    }
  }

  function closePanel() {
    if (isEditing) {
      return;
    }
    formPanel.classList.add('panel-hidden');
    toggleButton.setAttribute('aria-expanded', 'false');
  }

  toggleButton.addEventListener('click', function () {
    const hidden = formPanel.classList.contains('panel-hidden');
    if (hidden) {
      openPanel();
    } else {
      closePanel();
    }
  });

  toggleButton.setAttribute('aria-expanded', String(!formPanel.classList.contains('panel-hidden')));

  if (isEditing) {
    openPanel();
  }
})();
