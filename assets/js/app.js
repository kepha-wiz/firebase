
(() => {
  'use strict';

  const FORM_URL = 'assets/forms/employment-form.html';
  const root = document.getElementById('application-root');

  let currentStep = 1;
  const totalSteps = 6;

  async function initialise() {
    try {
      const response = await fetch(FORM_URL);
      if (!response.ok) throw new Error('Unable to load application form.');

      root.innerHTML = await response.text();

      const form = document.getElementById('employmentForm');
      if (!form) throw new Error('Application form markup is missing.');

      bindNavigation(form);
      bindRepeaters();
      showStep(1);
    } catch (error) {
      root.innerHTML = `
        <div class="loading-state">
          <strong>Application form unavailable.</strong>
          <p>${escapeHtml(error.message)}</p>
          <button class="secondary-button" onclick="location.reload()">
            Retry
          </button>
        </div>`;
    }
  }

  function bindNavigation(form) {
    document.getElementById('nextStep').addEventListener('click', () => {
      if (!validateStep(currentStep)) return;

      if (currentStep < totalSteps) {
        currentStep++;
        if (currentStep === 6) buildReview(form);
        showStep(currentStep);
      }
    });

    document.getElementById('previousStep').addEventListener('click', () => {
      if (currentStep > 1) {
        currentStep--;
        showStep(currentStep);
      }
    });

    form.addEventListener('submit', event => {
      event.preventDefault();

      if (!validateStep(6)) return;

      showMessage(
        'The submission service has not yet been connected. No application has been submitted.',
        'error'
      );
    });
  }

  function showStep(step) {
    currentStep = step;

    document.querySelectorAll('.form-step').forEach(section => {
      const active = Number(section.dataset.step) === step;
      section.hidden = !active;
      section.classList.toggle('active', active);
    });

    const progress = document.getElementById('progressBar');
    progress.style.width = `${(step / totalSteps) * 100}%`;

    document.querySelectorAll('.step-indicators span').forEach((item, index) => {
      item.classList.toggle('active', index + 1 === step);
      item.classList.toggle('completed', index + 1 < step);
    });

    document.getElementById('previousStep').hidden = step === 1;
    document.getElementById('nextStep').hidden = step === totalSteps;
    document.getElementById('submitApplication').hidden = step !== totalSteps;

    document.getElementById('formMessage').textContent = '';
    document.getElementById('application-root').scrollIntoView({
      behavior: 'smooth',
      block: 'start'
    });
  }

  function validateStep(step) {
    const section = document.querySelector(`.form-step[data-step="${step}"]`);
    if (!section) return false;

    const fields = [...section.querySelectorAll('input, select, textarea')];

    for (const field of fields) {
      if (field.disabled || field.type === 'hidden') continue;

      if (!field.checkValidity()) {
        field.reportValidity();
        field.focus();
        return false;
      }
    }

    if (step === 3 && !document.querySelector('#qualificationRows .repeat-row')) {
      showMessage('Add at least one academic qualification.', 'error');
      return false;
    }

    return true;
  }

  function bindRepeaters() {
    document.getElementById('addQualification')
      .addEventListener('click', addQualification);

    document.getElementById('addExperience')
      .addEventListener('click', addExperience);

    addQualification();
    addExperience();
  }

  function addQualification() {
    const container = document.getElementById('qualificationRows');

    if (container.children.length >= 15) {
      showMessage('Maximum of 15 qualifications allowed.', 'error');
      return;
    }

    const row = document.createElement('div');
    row.className = 'repeat-row';

    row.innerHTML = `
      <div class="form-grid">
        <label>Education level *
          <select name="educationLevel[]" required>
            <option value="">Select level</option>
            <option>O-Level</option>
            <option>A-Level</option>
            <option>Certificate</option>
            <option>Diploma</option>
            <option>Bachelor's Degree</option>
            <option>Postgraduate Diploma</option>
            <option>Master's Degree</option>
            <option>Doctorate</option>
            <option>Other</option>
          </select>
        </label>
        <label>Institution *
          <input name="institution[]" required>
        </label>
        <label>Award / Qualification *
          <input name="award[]" required>
        </label>
        <label>CGPA
          <input name="cgpa[]" maxlength="30">
        </label>
        <label>Class / Grade
          <input name="grade[]" maxlength="50">
        </label>
        <label>Year completed *
          <input name="completionYear[]" type="number"
                 min="1950" max="2100" required>
        </label>
      </div>
      <button type="button" class="remove-row">Remove qualification</button>
    `;

    row.querySelector('.remove-row').addEventListener('click', () => row.remove());
    container.appendChild(row);
  }

  function addExperience() {
    const container = document.getElementById('experienceRows');

    if (container.children.length >= 10) {
      showMessage('Maximum of 10 employment records allowed.', 'error');
      return;
    }

    const row = document.createElement('div');
    row.className = 'repeat-row';

    row.innerHTML = `
      <div class="form-grid">
        <label>Organisation *
          <input name="organisation[]" required>
        </label>
        <label>Job title *
          <input name="jobTitle[]" required>
        </label>
        <label>Start date *
          <input name="workStart[]" placeholder="e.g. Jan 2022" required>
        </label>
        <label>End date
          <input name="workEnd[]" placeholder="e.g. Dec 2024 or Present">
        </label>
        <label class="full-width">Responsibilities
          <textarea name="responsibilities[]" rows="3"></textarea>
        </label>
      </div>
      <button type="button" class="remove-row">Remove experience</button>
    `;

    row.querySelector('.remove-row').addEventListener('click', () => row.remove());
    container.appendChild(row);
  }

  function buildReview(form) {
    const data = new FormData(form);
    const fields = [
      ['First name', 'firstName'],
      ['Surname', 'surname'],
      ['Email', 'email'],
      ['Telephone', 'primaryPhone'],
      ['Nationality', 'nationality'],
      ['Position', 'positionId']
    ];

    const html = fields.map(([label, name]) => {
      const value = data.get(name) || 'Not provided';
      return `
        <div class="review-item">
          <span>${escapeHtml(label)}</span>
          <strong>${escapeHtml(value)}</strong>
        </div>`;
    }).join('');

    document.getElementById('applicationReview').innerHTML = html;
  }

  function showMessage(message, type) {
    const element = document.getElementById('formMessage');
    element.textContent = message;
    element.className = `form-message ${type}`;
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, character => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#039;'
    })[character]);
  }

  initialise();
})();
