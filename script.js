const tabs = Array.from(document.querySelectorAll('[role="tab"]'));

function selectTab(tab) {
  tabs.forEach((item) => {
    const selected = item === tab;
    item.setAttribute('aria-selected', String(selected));
    item.tabIndex = selected ? 0 : -1;
    document.getElementById(item.getAttribute('aria-controls')).hidden = !selected;
  });
}

tabs.forEach((tab, index) => {
  tab.addEventListener('click', () => selectTab(tab));
  tab.addEventListener('keydown', (event) => {
    let nextIndex;
    if (event.key === 'ArrowRight') nextIndex = (index + 1) % tabs.length;
    if (event.key === 'ArrowLeft') nextIndex = (index - 1 + tabs.length) % tabs.length;
    if (event.key === 'Home') nextIndex = 0;
    if (event.key === 'End') nextIndex = tabs.length - 1;
    if (nextIndex === undefined) return;
    event.preventDefault();
    selectTab(tabs[nextIndex]);
    tabs[nextIndex].focus();
  });
});

const money = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 });
const wholeNumber = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 });
const decimalYears = new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 4 });
const MS_PER_DAY = 24 * 60 * 60 * 1000;

function readNumber(form, name, label, min, max, integer = false) {
  const raw = form.elements[name].value.trim();
  if (raw === '') return { error: `${label} is required.` };

  const value = Number(raw);
  if (!Number.isFinite(value)) return { error: `Enter a valid ${label.toLowerCase()}.` };
  if (integer && !Number.isInteger(value)) return { error: `${label} must be a whole number.` };
  if (value < min || value > max) return { error: `${label} must be between ${min} and ${max}.` };
  return { value };
}

function readOptionalInteger(form, name, label, min, max) {
  const raw = form.elements[name].value.trim();
  if (raw === '') return { value: 0 };

  const value = Number(raw);
  if (!Number.isFinite(value)) return { error: `Enter a valid ${label.toLowerCase()}.` };
  if (!Number.isInteger(value)) return { error: `${label} must be a whole number.` };
  if (value < min || value > max) return { error: `${label} must be between ${min} and ${max}.` };
  return { value };
}

function readChoice(form, name, label, allowed) {
  const value = form.elements[name].value;
  return allowed.includes(value) ? { value } : { error: `Select ${label.toLowerCase()}.` };
}

function parseInputDate(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;

  const [, yearText, monthText, dayText] = match;
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  const date = new Date(Date.UTC(year, month - 1, day));

  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }

  return date;
}

function readDate(form, name, label) {
  const raw = form.elements[name].value.trim();
  if (raw === '') return { error: `${label} is required.` };

  const value = parseInputDate(raw);
  return value ? { value } : { error: `Enter a valid ${label.toLowerCase()}.` };
}

function todayUtcDate() {
  const now = new Date();
  return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
}

function addDays(date, days) {
  return new Date(date.getTime() + days * MS_PER_DAY);
}

function formatInputDate(date) {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function daysBetween(startDate, endDate) {
  return Math.round((endDate.getTime() - startDate.getTime()) / MS_PER_DAY);
}

function daysInUtcMonth(year, monthIndex) {
  return new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
}

function addMonthsClamped(date, monthCount) {
  const startMonth = date.getUTCMonth() + monthCount;
  const year = date.getUTCFullYear() + Math.floor(startMonth / 12);
  const month = ((startMonth % 12) + 12) % 12;
  const day = Math.min(date.getUTCDate(), daysInUtcMonth(year, month));
  return new Date(Date.UTC(year, month, day));
}

function calendarDuration(startDate, endDate) {
  let totalMonths = (endDate.getUTCFullYear() - startDate.getUTCFullYear()) * 12;
  totalMonths += endDate.getUTCMonth() - startDate.getUTCMonth();

  while (addMonthsClamped(startDate, totalMonths) > endDate) {
    totalMonths -= 1;
  }

  const cursor = addMonthsClamped(startDate, totalMonths);
  return {
    years: Math.floor(totalMonths / 12),
    months: totalMonths % 12,
    days: daysBetween(cursor, endDate)
  };
}

function plural(value, unit) {
  return `${wholeNumber.format(value)} ${unit}${value === 1 ? '' : 's'}`;
}

function formatDurationParts(duration) {
  const parts = [];
  if (duration.years) parts.push(plural(duration.years, 'year'));
  if (duration.months) parts.push(plural(duration.months, 'month'));
  if (duration.days) parts.push(plural(duration.days, 'day'));
  return parts.length ? parts.join(' ') : '0 days';
}

function calculateInterest(form) {
  const values = {
    principal: readNumber(form, 'principal', 'Principal amount', 0.01, 1000000000000),
    rate: readNumber(form, 'rate', 'Interest rate', 0, 100)
  };
  const amountErrors = getErrors(values);
  if (Object.keys(amountErrors).length) return { errors: amountErrors };

  const annualInterest = values.principal.value * values.rate.value / 100;
  const annualOutput = { annualInterest: money.format(annualInterest) };
  let timeInYears = 0;
  let timeLabel = '';
  let annualizedLabel = '';
  const mode = form.elements.interestMode.value;

  if (mode === 'duration') {
    values.years = readOptionalInteger(form, 'years', 'Years', 0, 100);
    values.months = readOptionalInteger(form, 'months', 'Months', 0, 11);
    values.days = readOptionalInteger(form, 'days', 'Days', 0, 365);

    const errors = getErrors(values);
    if (Object.keys(errors).length) return { errors, output: annualOutput };

    const duration = {
      years: values.years.value,
      months: values.months.value,
      days: values.days.value
    };
    timeInYears = duration.years + duration.months / 12 + duration.days / 365;
    if (timeInYears <= 0) {
      return { errors: { years: 'Enter at least one year, month, or day.' }, output: annualOutput };
    }
    timeLabel = formatDurationParts(duration);
    annualizedLabel = `${decimalYears.format(timeInYears)} years`;
  } else {
    values.startDate = readDate(form, 'startDate', 'Start date');
    values.endDate = readDate(form, 'endDate', 'End date');

    const errors = getErrors(values);
    if (Object.keys(errors).length) return { errors, output: annualOutput };

    const today = todayUtcDate();
    const startDate = values.startDate.value;
    const endDate = values.endDate.value;

    if (endDate <= today) {
      return { errors: { endDate: 'End date must be after today.' }, output: annualOutput };
    }
    if (endDate <= startDate) {
      return { errors: { endDate: 'End date must be after start date.' }, output: annualOutput };
    }

    const totalDays = daysBetween(startDate, endDate);
    timeInYears = totalDays / 365;
    timeLabel = `${formatDurationParts(calendarDuration(startDate, endDate))} (${wholeNumber.format(totalDays)} days)`;
    annualizedLabel = `${decimalYears.format(timeInYears)} years`;
  }

  const interest = annualInterest * timeInYears;
  return {
    errors: {},
    output: {
      ...annualOutput,
      interest: money.format(interest),
      total: money.format(values.principal.value + interest),
      time: timeLabel,
      annualized: annualizedLabel
    }
  };
}

function calculateBmi(form) {
  const values = {
    age: readNumber(form, 'age', 'Age', 18, 120, true),
    height: readNumber(form, 'height', 'Height', 100, 250),
    weight: readNumber(form, 'weight', 'Weight', 10, 500)
  };
  const errors = getErrors(values);
  if (Object.keys(errors).length) return { errors };

  const heightInMetres = values.height.value / 100;
  const bmi = values.weight.value / (heightInMetres * heightInMetres);
  let category = 'Obese';
  if (bmi < 18.5) category = 'Underweight';
  else if (bmi < 25) category = 'Normal';
  else if (bmi < 30) category = 'Overweight';

  return { errors, output: { bmi: bmi.toFixed(1), category } };
}

function calculateCalories(form) {
  const activityOptions = ['1.2', '1.375', '1.55', '1.725', '1.9'];
  const values = {
    age: readNumber(form, 'age', 'Age', 18, 120, true),
    gender: readChoice(form, 'gender', 'gender', ['male', 'female']),
    weight: readNumber(form, 'weight', 'Weight', 10, 500),
    height: readNumber(form, 'height', 'Height', 100, 250),
    activity: readChoice(form, 'activity', 'an activity level', activityOptions)
  };
  const errors = getErrors(values);
  if (Object.keys(errors).length) return { errors };

  const base = 10 * values.weight.value + 6.25 * values.height.value - 5 * values.age.value;
  const bmr = base + (values.gender.value === 'male' ? 5 : -161);
  if (bmr <= 0) {
    return { errors: { age: 'These values cannot produce a valid estimate.' } };
  }
  const dailyCalories = bmr * Number(values.activity.value);
  return { errors, output: { calories: `${wholeNumber.format(dailyCalories)} kcal/day` } };
}

function getErrors(values) {
  return Object.fromEntries(Object.entries(values)
    .filter(([, result]) => result.error)
    .map(([name, result]) => [name, result.error]));
}

function showErrors(form, errors) {
  for (const field of form.elements) {
    if (!field.name) continue;
    const error = errors[field.name] || '';
    field.setAttribute('aria-invalid', String(Boolean(error)));
    const errorElement = field.id ? document.getElementById(`${field.id}-error`) : null;
    if (errorElement) errorElement.textContent = error;
  }
}

function showOutput(form, output = {}) {
  const panel = form.closest('.calculator');
  panel.querySelectorAll('[data-result]').forEach((element) => {
    element.textContent = output[element.dataset.result] || '--';
  });
}

function connectCalculator(formId, calculate) {
  const form = document.getElementById(formId);
  let submitted = false;

  function update() {
    const result = calculate(form);
    const complete = Array.from(form.elements)
      .filter((field) => field.name && !field.disabled && field.type !== 'radio')
      .every((field) => field.value.trim() !== '');
    showErrors(form, submitted || complete ? result.errors : {});
    showOutput(form, result.output);
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    submitted = true;
    update();
    const firstInvalid = form.querySelector('[aria-invalid="true"]');
    if (firstInvalid) firstInvalid.focus();
  });

  form.addEventListener('input', update);
  form.addEventListener('change', update);
  form.querySelector('[data-clear]').addEventListener('click', () => {
    form.reset();
    if (form.id === 'interest-form') {
      setInterestMode(form, form.elements.interestMode.value);
    }
    submitted = false;
    showErrors(form, {});
    showOutput(form);
    form.elements[0].focus();
  });
}

function setInterestDateLimits(form) {
  const today = todayUtcDate();
  const tomorrow = addDays(today, 1);
  const startDate = parseInputDate(form.elements.startDate.value) || today;
  const minimumEndDate = startDate >= tomorrow ? addDays(startDate, 1) : tomorrow;

  form.elements.startDate.value ||= formatInputDate(today);
  form.elements.endDate.min = formatInputDate(minimumEndDate);
}

function setInterestMode(form, mode) {
  form.querySelectorAll('[data-time-fields]').forEach((group) => {
    const active = group.dataset.timeFields === mode;
    group.hidden = !active;
    group.querySelectorAll('input').forEach((input) => {
      input.disabled = !active;
    });
  });
  setInterestDateLimits(form);
}

function initializeInterestForm() {
  const form = document.getElementById('interest-form');
  const selectedMode = () => form.elements.interestMode.value;

  setInterestMode(form, selectedMode());
  form.elements.startDate.addEventListener('change', () => setInterestDateLimits(form));
  form.querySelectorAll('input[name="interestMode"]').forEach((input) => {
    input.addEventListener('change', () => {
      setInterestMode(form, selectedMode());
      form.dispatchEvent(new Event('input', { bubbles: true }));
    });
  });
}

initializeInterestForm();
connectCalculator('interest-form', calculateInterest);
connectCalculator('bmi-form', calculateBmi);
connectCalculator('calorie-form', calculateCalories);
