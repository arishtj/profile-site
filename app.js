(() => {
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
