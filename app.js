'use strict';

const recovery = document.querySelector('form[data-recovery]');
if (recovery) {
  const status = recovery.querySelector('output');
  const scenario = recovery.elements.namedItem('scenario');
  const checks = new Map([
    ['ready', ['pass', 'Passed. The target and backup were verified, the restore completed, and the service passed its health check.']],
    ['scope', ['stop', 'Stopped before restore. This environment is outside the approved scope. No changes were made in the simulation.']],
    ['backup', ['stop', 'Stopped before restore. The requested backup could not be verified. No replacement was selected.']],
    ['health', ['stop', 'Verification failed. The restore completed, but the service did not pass its health check. Keep the incident open.']]
  ]);
  const setStatus = (state, message) => {
    status.dataset.state = state;
    status.textContent = message;
  };
  recovery.addEventListener('submit', (event) => {
    event.preventDefault();
    setStatus(...(checks.get(scenario.value) ?? ['', 'Choose an available scenario.']));
  });
  recovery.addEventListener('reset', () => setStatus('', 'Choose a scenario and run the checks.'));
}
