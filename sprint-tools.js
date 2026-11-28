(() => {
  'use strict';

  const metresPerYard = 0.9144;
  const metresPerMile = 1609.344;
  const hundredths = (value) => Math.round(Number(value) * 100);
  const seconds = (value) => (value / 100).toFixed(2);
  const kmh = (metres, time) => (metres * 360 / time).toFixed(1);

  function bindTool(selector, update) {
    const form = document.querySelector(selector);
    if (!form) return;
    const render = () => {
      if (!form.checkValidity()) return;
      update(new FormData(form), (target, value) => {
        form.querySelector(target).textContent = value;
      });
    };
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      render();
    });
    render();
  }

  bindTool('[data-dash-tool]', (data, show) => {
    const distance = 40 * metresPerYard;
    const time = hundredths(data.get('time'));
    const difference = time - hundredths(data.get('benchmark'));
    const comparison = difference === 0
      ? 'matches the selected benchmark'
      : `${seconds(Math.abs(difference))} s ${difference < 0 ? 'faster' : 'slower'} than the selected benchmark`;
    const mph = (distance * 360000 / (time * metresPerMile)).toFixed(1);
    show('[data-dash-speed]', `${mph} mph`);
    show('[data-dash-detail]', `${kmh(distance, time)} km/h · ${comparison}`);
  });

  bindTool('[data-race-tool]', (data, show) => {
    const yards = data.get('unit') === 'yd';
    const distance = Number(data.get('distance'));
    const metres = distance * (yards ? metresPerYard : 1);
    const timeA = hundredths(data.get('timeA'));
    const timeB = hundredths(data.get('timeB'));
    const nameA = data.get('nameA').trim() || 'Runner A';
    const nameB = data.get('nameB').trim() || 'Runner B';
    const difference = timeB - timeA;

    if (difference === 0) {
      show('[data-race-winner]', 'Tie');
      show('[data-race-detail]', `Both finish in ${seconds(timeA)} s`);
    } else {
      const gap = distance * Math.abs(difference) / Math.max(timeA, timeB);
      show('[data-race-winner]', `${difference > 0 ? nameA : nameB} wins`);
      show('[data-race-detail]', `By ${seconds(Math.abs(difference))} s · estimated finish gap: ${gap.toFixed(2)} ${yards ? 'yd' : 'm'}`);
    }
    show('[data-race-speeds]', `${nameA}: ${kmh(metres, timeA)} km/h · ${nameB}: ${kmh(metres, timeB)} km/h average`);
  });
})();
