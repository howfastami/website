(() => {
  'use strict';

  const form = document.querySelector('[data-sprint-calculator]');
  if (!form) return;

  const output = form.querySelector('[data-calculator-output]');
  const estimateNode = form.querySelector('[data-estimate]');
  const speedNode = form.querySelector('[data-speed]');
  const paceNode = form.querySelector('[data-input-pace]');
  const errorNode = form.querySelector('[data-calculator-error]');

  const profiles = {
    male: {
      elite: [1.77625, 1.025, .90875, .8975, .88125, .86375, .86625, .87625, .87875, .89625],
      recreational: [2.10, 1.32, 1.16, 1.08, 1.03, 1.00, 1.01, 1.03, 1.06, 1.10],
      eliteTime: 10,
      recreationalTime: 17,
      floor: 9.46,
    },
    female: {
      elite: [2.03625, 1.1525, 1.03125, .96, .94875, .94125, .95125, .9725, .98375, 1.0025],
      recreational: [2.32, 1.42, 1.24, 1.15, 1.10, 1.08, 1.09, 1.12, 1.16, 1.21],
      eliteTime: 11,
      recreationalTime: 18.5,
      floor: 10.35,
    },
  };
  const weights = [1.3, 1.2, 1.1, 1, .95, .95, 1, 1.1, 1.2, 1.3];
  const metresPerUnit = { m: 1, yd: .9144, ft: .3048 };

  const clamp = (value, min, max) => Math.min(Math.max(value, min), max);
  const mix = (a, b, weight) => a + (b - a) * weight;

  function cumulativeTime(distance, profile) {
    const clampedDistance = clamp(distance, 0, 100);
    const segments = Math.floor(clampedDistance / 10);
    let total = profile.slice(0, Math.min(segments, profile.length))
      .reduce((sum, segment) => sum + segment, 0);
    const remainder = clampedDistance % 10;
    if (remainder > 0 && segments < profile.length) {
      total += profile[segments] * remainder / 10;
    }
    return Math.max(total, .0001);
  }

  function estimate100m(distance, time, sex, start) {
    const reference = profiles[sex];
    const linear = time / distance * 100;
    if (distance >= 100) return linear;

    const levelLinear = 1 - (
      clamp(linear, reference.eliteTime, reference.recreationalTime) - reference.eliteTime
    ) / (reference.recreationalTime - reference.eliteTime);
    const level = clamp(Math.pow(levelLinear, .6), 0, 1);
    const profile = reference.recreational.map((value, index) =>
      value + Math.pow(level, weights[index]) * (reference.elite[index] - value));
    const fraction = cumulativeTime(distance, profile) /
      profile.reduce((sum, segment) => sum + segment, 0);
    const projection = time / fraction;
    const remaining = clamp((100 - distance) / 10, 0, 1);
    const baseBlend = clamp((100 - distance) / 130, 0, .58);
    const fieldWeight = clamp(1 - Math.abs(distance - 50) / 30, 0, 1);
    const blend = start === 'flying'
      ? 1
      : start === 'blocks'
        ? 0
        : mix(baseBlend, .90, fieldWeight * (1 - level));
    const estimate = mix(projection, linear, blend);
    const floor = mix(Math.min(linear, reference.floor), reference.floor, remaining);
    const startAdjustment = start === 'flying' ? .80 : 0;
    return Math.max(estimate, floor) + startAdjustment;
  }

  function calculate(event) {
    event?.preventDefault();
    errorNode.textContent = '';
    const data = new FormData(form);
    const enteredDistance = Number(data.get('distance'));
    const time = Number(data.get('time'));
    const unit = String(data.get('unit'));
    const sex = String(data.get('sex'));
    const start = String(data.get('start'));
    const distance = enteredDistance * metresPerUnit[unit];

    if (!Number.isFinite(distance) || !Number.isFinite(time) || distance < 10 || distance > 100 || time <= 0) {
      output.hidden = true;
      errorNode.textContent = 'Enter a distance from 10 to 100 metres (or its equivalent) and a time greater than zero.';
      return;
    }

    const estimate = estimate100m(distance, time, sex, start);
    const speed = 360 / estimate;
    const inputSpeed = distance / time * 3.6;
    estimateNode.textContent = `${estimate.toFixed(2)} s`;
    speedNode.textContent = `${speed.toFixed(1)} km/h`;
    paceNode.textContent = `${inputSpeed.toFixed(1)} km/h`;
    output.hidden = false;
    output.focus();
  }

  form.addEventListener('submit', calculate);
  calculate();
})();
