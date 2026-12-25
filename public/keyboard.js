(function() {
  const keyboardBtn = document.getElementById('keyboard-btn');
  const keyboardPanel = document.getElementById('virtual-keyboard');
  const keyboardInput = document.getElementById('keyboard-input');
  const keyboardClose = document.getElementById('keyboard-close');

  keyboardBtn.addEventListener('click', () => {
    keyboardPanel.style.display = 'flex';
    keyboardInput.focus();
  });

  keyboardClose.addEventListener('click', () => {
    keyboardPanel.style.display = 'none';
    keyboardInput.blur();
    keyboardInput.value = '';
  });

  keyboardInput.addEventListener('input', (e) => {
    const data = e.data;
    if (data) {
      for (const char of data) {
        sendInput({ type: 'keydown', key: char, modifiers: [] });
      }
    }
    keyboardInput.value = '';
  });

  keyboardInput.addEventListener('keydown', (e) => {
    const specialKeys = ['Enter', 'Backspace', 'Delete', 'Tab', 'Escape',
      'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
      'Home', 'End', 'PageUp', 'PageDown'];

    if (specialKeys.includes(e.key)) {
      e.preventDefault();
      const modifiers = [];
      if (e.ctrlKey) modifiers.push('ctrl');
      if (e.altKey) modifiers.push('alt');
      if (e.shiftKey) modifiers.push('shift');
      if (e.metaKey) modifiers.push('meta');
      sendInput({ type: 'keydown', key: e.key, modifiers });
    }
  });
})();
