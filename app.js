(() => {
  const stage = document.querySelector('[data-portrait]');
  const motion = matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
  if (stage) {
    let frame = 0;
    const props = ['--rx','--ry','--tx','--ty'];
    function reset() {
      cancelAnimationFrame(frame);
      stage.removeAttribute('data-active');
      for (const prop of props) stage.style.removeProperty(prop);
    }
    stage.addEventListener('pointermove', event => {
      if (!motion.matches || event.pointerType === 'touch') return;
      const box = stage.getBoundingClientRect();
      const x = Math.min(1, Math.max(-1, (event.clientX - box.left) / box.width * 2 - 1));
      const y = Math.min(1, Math.max(-1, (event.clientY - box.top) / box.height * 2 - 1));
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        stage.setAttribute('data-active', '');
        stage.style.setProperty('--rx', (-5 * y).toFixed(2) + 'deg');
        stage.style.setProperty('--ry', (8 * x).toFixed(2) + 'deg');
        stage.style.setProperty('--tx', (10 * x).toFixed(2) + 'px');
        stage.style.setProperty('--ty', (6 * y).toFixed(2) + 'px');
      });
    }, {passive: true});
    stage.addEventListener('pointerleave', reset);
    stage.addEventListener('pointercancel', reset);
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