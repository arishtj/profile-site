(() => {
  const stage = document.querySelector('[data-portrait]');
  const motion = matchMedia('(any-hover: hover) and (any-pointer: fine) and (prefers-reduced-motion: no-preference)');
  if (stage) {
    let frame = 0;
    let pointer = null;
    let visible = true;
    const props = ['--rx', '--ry', '--tx', '--ty'];
    const clamp = n => Math.min(1, Math.max(-1, n));
    const aim = (position, origin, extent, minDistance) => {
      const room = position < origin ? origin : extent - origin;
      return clamp((position - origin) / Math.max(room, minDistance, 1));
    };

    function reset() {
      cancelAnimationFrame(frame);
      frame = 0;
      pointer = null;
      stage.removeAttribute('data-active');
      for (const prop of props) stage.style.removeProperty(prop);
    }

    function render() {
      frame = 0;
      const box = stage.getBoundingClientRect();
      const viewportWidth = document.documentElement.clientWidth;
      if (!motion.matches || !pointer || !box.width || !box.height ||
          box.bottom <= 0 || box.top >= window.innerHeight) {
        reset();
        return;
      }
      // Aim from the face, not from the middle of the portrait frame.
      const x = aim(pointer.x, box.left + box.width * .51, viewportWidth, box.width * .38);
      const y = aim(pointer.y, box.top + box.height * .46, window.innerHeight, box.height * .34);
      stage.setAttribute('data-active', '');
      stage.style.setProperty('--ry', (11 * x).toFixed(2) + 'deg');
      stage.style.setProperty('--rx', (-7 * y).toFixed(2) + 'deg');
      stage.style.setProperty('--tx', (7 * x).toFixed(2) + 'px');
      stage.style.setProperty('--ty', (3 * y).toFixed(2) + 'px');
    }

    document.addEventListener('pointermove', event => {
      if (!visible || !motion.matches || event.pointerType === 'touch') return;
      pointer = {x: event.clientX, y: event.clientY};
      if (!frame) frame = requestAnimationFrame(render);
    }, {passive: true});
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(entries => {
        visible = entries[entries.length - 1].isIntersecting;
        if (!visible) reset();
      }).observe(stage);
    }
    document.addEventListener('pointerdown', event => {
      if (event.pointerType === 'touch') reset();
    }, {passive: true});
    document.documentElement.addEventListener('pointerleave', reset);
    document.addEventListener('pointercancel', reset, {passive: true});
    document.addEventListener('visibilitychange', reset);
    window.addEventListener('scroll', reset, {passive: true});
    window.addEventListener('resize', reset);
    window.addEventListener('blur', reset);
    motion.addEventListener('change', reset);
  }
  const form = document.querySelector('[data-lab] form');
  if (form) {
    const output = form.querySelector('output');
    const result = {
      ready: 'Passed: the environment and backup were verified, the restore completed, and the service health check passed.',
      scope: 'Stopped before restore: this environment is outside the approved scope. No changes were made in the simulation.',
      backup: 'Stopped before restore: the requested backup could not be verified. No substitute was selected.',
      health: 'Verification failed: the restore completed, but the service did not pass its checks. Keep the incident open and investigate.'
    };
    form.addEventListener('submit', event => {
      event.preventDefault();
      output.textContent = result[form.elements.scenario.value] || 'Choose one of the available scenarios.';
    });
    form.addEventListener('reset', () => {output.textContent = 'Choose a scenario and run the checks.';});
  }
})();