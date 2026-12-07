(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const toggle = document.querySelector('.nav-toggle');
  const nav = document.querySelector('.nav');
  toggle?.addEventListener('click', () => {
    const open = nav?.dataset.open !== 'true';
    if (nav) nav.dataset.open = String(open);
    toggle.setAttribute('aria-expanded', String(open));
  });

  const walkthrough = document.querySelector('[data-walkthrough]');
  if (walkthrough) {
    const status = walkthrough.querySelector('[data-walk-status]');
    const button = walkthrough.querySelector('[data-walk-next]');
    const labels = [...walkthrough.querySelectorAll('[data-walk-label]')];
    const steps = [
      ['Simulate an outage','The demo outage is simulated. Next, reroute traffic.'],
      ['Reroute traffic','Traffic is rerouted in the walkthrough. Next, confirm recovery.'],
      ['Confirm recovery','Recovery is confirmed in this demo. Reset it when ready.']
    ];
    let step = 0;
    button?.addEventListener('click', () => {
      if (step === 3) {
        status.textContent = 'Ready. This text-only walkthrough is illustrative and is not connected to a cluster.';
        button.textContent = steps[0][0]; step = 0;
      } else if (step === 0) {
        status.textContent = steps[0][1]; button.textContent = steps[1][0]; step = 1;
      } else if (step === 1) {
        status.textContent = steps[1][1]; button.textContent = steps[2][0]; step = 2;
      } else if (step === 2) {
        status.textContent = steps[2][1]; button.textContent = 'Reset demo'; step = 3;
      } else {
        status.textContent = 'Ready. This text-only walkthrough is illustrative and is not connected to a cluster.';
        button.textContent = steps[0][0]; step = 0;
      }
      walkthrough.dataset.step = String(step);
      labels.forEach((label,i) => i === Math.min(step,3) ? label.setAttribute('aria-current','step') : label.removeAttribute('aria-current'));
    });
  }

  const portrait = document.querySelector('.portrait-wrap');
  const portraitDepth = portrait?.querySelector('.portrait-depth');
  const eyeLayers = portrait?.querySelectorAll('.eye-gaze');
  if (portrait && portraitDepth && eyeLayers?.length && !reduced && matchMedia('(pointer:fine)').matches) {
    let frame = 0;
    portrait.addEventListener('pointermove', e => {
      const r = portrait.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - .5;
      const y = (e.clientY - r.top) / r.height - .5;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        portrait.style.setProperty('--gaze-x', `${x * 5.6}px`);
        portrait.style.setProperty('--gaze-y', `${y * 2.4}px`);
        portraitDepth.style.setProperty('--head-x', `${x * 3.2}px`);
        portraitDepth.style.setProperty('--head-y', `${y * 1.3}px`);
        portraitDepth.style.setProperty('--head-turn', `${x * 2.4}deg`);
        portraitDepth.style.setProperty('--shadow-x', `${x * 3}px`);
        portraitDepth.style.setProperty('--rim-alpha', `${0.07 + Math.abs(x) * 0.035}`);
      });
    }, {passive:true});
    portrait.addEventListener('pointerleave', () => {
      portrait.style.setProperty('--gaze-x','0px');
      portrait.style.setProperty('--gaze-y','0px');
      portraitDepth.style.setProperty('--head-x','0px');
      portraitDepth.style.setProperty('--head-y','0px');
      portraitDepth.style.setProperty('--head-turn','0deg');
      portraitDepth.style.setProperty('--shadow-x','0px');
      portraitDepth.style.setProperty('--rim-alpha','0.07');
    });
  }

  const firstProject = document.querySelector('.outcome-card:first-child');
  if (firstProject && !reduced && 'IntersectionObserver' in window) {
    const reveal = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        firstProject.classList.add('is-entering');
        reveal.disconnect();
      }
    }, {threshold:0.12});
    reveal.observe(firstProject);
  }
})();
