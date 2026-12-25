(function() {
  const video = document.getElementById('remote-video');
  const container = document.getElementById('video-container');

  let lastTouchTime = 0;
  let touchStartPos = null;
  let isPanning = false;
  let longPressTimer = null;
  let longPressTriggered = false;
  const TAP_THRESHOLD = 10;
  const DOUBLE_TAP_MS = 300;
  const LONG_PRESS_MS = 500;

  function videoCoords(clientX, clientY) {
    const rect = video.getBoundingClientRect();
    const x = (clientX - rect.left) / rect.width;
    const y = (clientY - rect.top) / rect.height;
    return {
      x: Math.max(0, Math.min(1, x)),
      y: Math.max(0, Math.min(1, y)),
    };
  }

  container.addEventListener('touchstart', (e) => {
    e.preventDefault();
    if (e.touches.length !== 1) return;
    const touch = e.touches[0];
    touchStartPos = { x: touch.clientX, y: touch.clientY };
    isPanning = false;
    longPressTriggered = false;

    const coords = videoCoords(touch.clientX, touch.clientY);
    sendInput({ type: 'mousemove', x: coords.x, y: coords.y });

    clearTimeout(longPressTimer);
    longPressTimer = setTimeout(() => {
      if (!isPanning && touchStartPos) {
        longPressTriggered = true;
        sendInput({ type: 'mousedown', x: coords.x, y: coords.y, button: 'right' });
        sendInput({ type: 'mouseup', x: coords.x, y: coords.y, button: 'right' });
        navigator.vibrate?.(50);
      }
    }, LONG_PRESS_MS);
  }, { passive: false });

  container.addEventListener('touchmove', (e) => {
    e.preventDefault();
    if (e.touches.length === 2) {
      handlePinchScroll(e);
      return;
    }
    if (e.touches.length !== 1) return;

    const touch = e.touches[0];
    if (touchStartPos) {
      const dx = touch.clientX - touchStartPos.x;
      const dy = touch.clientY - touchStartPos.y;
      if (Math.abs(dx) > TAP_THRESHOLD || Math.abs(dy) > TAP_THRESHOLD) {
        isPanning = true;
        clearTimeout(longPressTimer);
      }
    }

    const coords = videoCoords(touch.clientX, touch.clientY);
    sendInput({ type: 'mousemove', x: coords.x, y: coords.y });
  }, { passive: false });

  container.addEventListener('touchend', (e) => {
    e.preventDefault();
    clearTimeout(longPressTimer);
    if (isPanning || !touchStartPos || longPressTriggered) {
      touchStartPos = null;
      isPanning = false;
      longPressTriggered = false;
      return;
    }

    const coords = videoCoords(touchStartPos.x, touchStartPos.y);
    const now = Date.now();

    if (now - lastTouchTime < DOUBLE_TAP_MS) {
      sendInput({ type: 'mousedown', x: coords.x, y: coords.y, button: 'left' });
      sendInput({ type: 'mouseup', x: coords.x, y: coords.y, button: 'left' });
      sendInput({ type: 'mousedown', x: coords.x, y: coords.y, button: 'left' });
      sendInput({ type: 'mouseup', x: coords.x, y: coords.y, button: 'left' });
      lastTouchTime = 0;
    } else {
      sendInput({ type: 'mousedown', x: coords.x, y: coords.y, button: 'left' });
      sendInput({ type: 'mouseup', x: coords.x, y: coords.y, button: 'left' });
      lastTouchTime = now;
    }

    touchStartPos = null;
    isPanning = false;
  }, { passive: false });

  let lastPinchDist = 0;

  function handlePinchScroll(e) {
    if (e.touches.length !== 2) return;
    const t1 = e.touches[0];
    const t2 = e.touches[1];
    const dist = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);

    if (lastPinchDist > 0) {
      const delta = lastPinchDist - dist;
      const midX = (t1.clientX + t2.clientX) / 2;
      const midY = (t1.clientY + t2.clientY) / 2;
      const coords = videoCoords(midX, midY);
      sendInput({ type: 'scroll', deltaX: 0, deltaY: delta * 0.5, x: coords.x, y: coords.y });
    }
    lastPinchDist = dist;
  }

  container.addEventListener('touchend', () => { lastPinchDist = 0; });
  container.addEventListener('touchcancel', () => { lastPinchDist = 0; });

  container.addEventListener('click', (e) => {
    const coords = videoCoords(e.clientX, e.clientY);
    sendInput({ type: 'mousemove', x: coords.x, y: coords.y });
    sendInput({ type: 'mousedown', x: coords.x, y: coords.y, button: 'left' });
    sendInput({ type: 'mouseup', x: coords.x, y: coords.y, button: 'left' });
  });

  container.addEventListener('mousemove', (e) => {
    if (e.buttons === 0) return;
    const coords = videoCoords(e.clientX, e.clientY);
    sendInput({ type: 'mousemove', x: coords.x, y: coords.y });
  });

  container.addEventListener('wheel', (e) => {
    e.preventDefault();
    const coords = videoCoords(e.clientX, e.clientY);
    sendInput({ type: 'scroll', deltaX: 0, deltaY: e.deltaY, x: coords.x, y: coords.y });
  }, { passive: false });
})();
