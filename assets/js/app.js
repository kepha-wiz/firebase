(() => {
  'use strict';

  const FORM_URL = 'assets/forms/employment-form.html';
  const root = document.getElementById('application-root');

  let currentStep = 1;
  const totalSteps = 6;

  let submitting = false;
  const submissionToken = (window.crypto && crypto.randomUUID)
    ? crypto.randomUUID()
    : `tok-${Date.now()}-${Math.random().toString(36).slice(2)}`;

  const DRIVING_PERMIT_POSITIONS = ['OFFICE_MESSENGER'];

  const FILE_LIMITS = {
    maxFileBytes: 5 * 1024 * 1024,
    maxTotalBytes: 15 * 1024 * 1024,
    allowedExtensions: ['pdf', 'jpg', 'jpeg', 'png', 'doc', 'docx']
  };

  const UPLOAD_FIELDS = [
    { input: 'cv', type: 'cv', multiple: false, label: 'Curriculum Vitae' },
    { input: 'coverLetter', type: 'application_letter', multiple: false, label: 'Cover letter' },
    { input: 'academicCertificates', type: 'academic_certificates', multiple: true, label: 'Academic certificates' },
    { input: 'academicTranscripts', type: 'academic_transcripts', multiple: true, label: 'Academic transcripts' },
    { input: 'identityDocument', type: 'national_id', multiple: false, label: 'National ID / Passport' },
    { input: 'otherDocuments', type: 'other_documents', multiple: true, label: 'Other supporting documents' },
    { input: 'drivingPermitFront', type: 'driving_permit_front', multiple: false, label: 'Driving permit (front)' },
    { input: 'drivingPermitBack', type: 'driving_permit_back', multiple: false, label: 'Driving permit (back)' }
  ];

  const ERROR_FIELDS = {
    'personal.firstName': { step: 1, input: 'firstName', label: 'First name' },
    'personal.surname': { step: 1, input: 'surname', label: 'Surname' },
    'personal.gender': { step: 1, input: 'gender', label: 'Gender' },
    'personal.dateOfBirth': { step: 1, input: 'dobDay', label: 'Date of birth' },
    'personal.nationality': { step: 1, input: 'nationality', label: 'Nationality' },
    'personal.primaryTelephone': { step: 1, input: 'primaryPhone', label: 'Primary telephone' },
    'personal.emailAddress': { step: 1, input: 'email', label: 'Email address' },
    'position.id': { step: 2, input: 'positionId', label: 'Position' },
    'experienceRange': { step: 2, input: 'yearsExperience', label: 'Years of experience' },
    'qualifications': { step: 3, input: 'educationLevel[]', label: 'Qualifications' },
    'workExperience': { step: 4, input: 'organisation[]', label: 'Work experience' },
    'uploads.cv': { step: 5, input: 'cv', label: 'Curriculum Vitae' },
    'uploads.application_letter': { step: 5, input: 'coverLetter', label: 'Cover letter' },
    'uploads.academic_certificates': { step: 5, input: 'academicCertificates', label: 'Academic certificates' },
    'uploads.academic_transcripts': { step: 5, input: 'academicTranscripts', label: 'Academic transcripts' },
    'uploads.national_id': { step: 5, input: 'identityDocument', label: 'National ID / Passport' },
    'uploads.other_documents': { step: 5, input: 'otherDocuments', label: 'Other supporting documents' },
    'uploads.driving_permit_front': { step: 5, input: 'drivingPermitFront', label: 'Driving permit (front)' },
    'uploads.driving_permit_back': { step: 5, input: 'drivingPermitBack', label: 'Driving permit (back)' },
    'referees': { step: 5, input: 'referee1Name', label: 'Referees' },
    'declaration.name': { step: 6, input: 'declarationName', label: 'Signature name' },
    'declaration.confirmed': { step: 6, input: 'declaration', label: 'Declaration' }
  };

  [0, 1].forEach(index => {
    const n = index + 1;
    ERROR_FIELDS[`referees.${index}.name`] = { step: 5, input: `referee${n}Name`, label: `Referee ${n} name` };
    ERROR_FIELDS[`referees.${index}.telephone`] = { step: 5, input: `referee${n}Phone`, label: `Referee ${n} telephone` };
    ERROR_FIELDS[`referees.${index}.email`] = { step: 5, input: `referee${n}Email`, label: `Referee ${n} email` };
  });

  // --------------------------------------------------
  // DATE OF BIRTH DROPDOWNS
  // --------------------------------------------------
  function initialiseDateOfBirth() {
    const daySelect = document.getElementById('dobDay');
    const monthSelect = document.getElementById('dobMonth');
    const yearSelect = document.getElementById('dobYear');
    const hiddenInput = document.getElementById('dateOfBirthHidden');

    if (!daySelect || !monthSelect || !yearSelect || !hiddenInput) return;

    // Populate days 1-31
    for (let i = 1; i <= 31; i++) {
      const opt = document.createElement('option');
      opt.value = String(i).padStart(2, '0');
      opt.textContent = i;
      daySelect.appendChild(opt);
    }

    // Populate years (1950 to current year - 18)
    const currentYear = new Date().getFullYear();
    for (let i = currentYear - 18; i >= 1950; i--) {
      const opt = document.createElement('option');
      opt.value = String(i);
      opt.textContent = i;
      yearSelect.appendChild(opt);
    }

    // Sync visible selects to hidden input
    function updateHiddenDate() {
      const d = daySelect.value;
      const m = monthSelect.value;
      const y = yearSelect.value;
      if (d && m && y) {
        hiddenInput.value = y + '-' + m + '-' + d;
      } else {
        hiddenInput.value = '';
      }
    }

    daySelect.addEventListener('change', updateHiddenDate);
    monthSelect.addEventListener('change', updateHiddenDate);
    yearSelect.addEventListener('change', updateHiddenDate);
  }

  // Rejects impossible dates (e.g. 31 Feb) and applicants under 18.
  function validateDateOfBirth() {
    const hidden = document.getElementById('dateOfBirthHidden');
    if (!hidden) return true;

    const [y, m, d] = hidden.value.split('-').map(Number);
    const dob = new Date(y, m - 1, d);

    const real = dob.getFullYear() === y && dob.getMonth() === m - 1 && dob.getDate() === d;
    if (!real) {
      showMessage('Please enter a valid date of birth.', 'error');
      const day = document.getElementById('dobDay');
      if (day) day.focus();
      return false;
    }

    const cutoff = new Date();
    cutoff.setFullYear(cutoff.getFullYear() - 18);
    if (dob > cutoff) {
      showMessage('Applicants must be at least 18 years old.', 'error');
      const year = document.getElementById('dobYear');
      if (year) year.focus();
      return false;
    }

    return true;
  }

  // --------------------------------------------------
  // POSITION CARD APPLY BUTTONS
  // --------------------------------------------------
  function bindPositionCardButtons() {
    document.querySelectorAll('.advert-card-apply').forEach(button => {
      button.addEventListener('click', () => {
        const positionValue = button.dataset.position;

        // Scroll to application form
        const applicationSection = document.getElementById('application');
        if (applicationSection) {
          applicationSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }

        // Pre-select the position without changing the user's current step,
        // so step 1 is never skipped and mid-form progress is not lost.
        const preselect = () => {
          const select = document.getElementById('positionId');
          if (!select) return false;

          select.value = positionValue;
          if (select.value !== positionValue) {
            console.warn('USFC: no position option matches', positionValue);
          }
          select.dispatchEvent(new Event('change', { bubbles: true }));
          return true;
        };

        if (preselect()) return;

        // Form may still be loading
        const timer = setInterval(() => {
          if (preselect()) clearInterval(timer);
        }, 100);
        setTimeout(() => clearInterval(timer), 5000);
      });
    });
  }

  // --------------------------------------------------
  // INITIALISATION
  // --------------------------------------------------
  async function initialise() {
    try {
      if (!root) throw new Error('Application container not found.');

      const response = await fetch(FORM_URL);
      if (!response.ok) {
        throw new Error('Unable to load application form.');
      }

      root.innerHTML = await response.text();

      const form = document.getElementById('employmentForm');
      if (!form) {
        throw new Error('Application form markup is missing.');
      }

      // Initialise DOB dropdowns after form is loaded
      initialiseDateOfBirth();

      bindNavigation(form);
      bindRepeaters();
      bindPositionRules(form);

      // Do not scroll on first load, otherwise the page jumps to the form.
      showStep(1, { scroll: false });

      checkBackend();

    } catch (error) {
      console.error('USFC initialisation:', error);

      root.innerHTML = `
        <div class="loading-state">
          <strong>Application form unavailable.</strong>
          <p>${escapeHtml(error.message)}</p>
          <button type="button" class="secondary-button" onclick="location.reload()">Retry</button>
        </div>`;
    }
  }

  // --------------------------------------------------
  // BACKEND CONNECTION
  // --------------------------------------------------
  async function checkBackend() {
    const status = document.getElementById('backendStatus');

    if (!status) {
      console.warn('Backend status element not found.');
      return;
    }

    if (!window.USFC_API || typeof window.USFC_API.healthCheck !== 'function') {
      setBackendStatus(status, 'offline', 'API connector not loaded');
      return;
    }

    setBackendStatus(status, 'checking', 'Checking application server...');

    try {
      const result = await window.USFC_API.healthCheck();

      if (!result || !result.success) {
        throw new Error(result?.message || 'Backend unavailable.');
      }

      setBackendStatus(status, 'online', 'Application server connected');

    } catch (error) {
      console.error('USFC backend connection:', error);
      setBackendStatus(status, 'offline', 'Unable to connect to application server');
    }
  }

  function setBackendStatus(element, state, message) {
    element.className = `backend-status ${state}`;
    element.replaceChildren();

    const dot = document.createElement('span');
    dot.className = 'status-dot';

    const text = document.createElement('span');
    text.textContent = message;

    element.append(dot, text);
  }

  // --------------------------------------------------
  // FORM NAVIGATION AND SUBMISSION
  // --------------------------------------------------
  function bindNavigation(form) {
    document.getElementById('nextStep').addEventListener('click', () => {
      if (!validateStep(currentStep)) return;

      if (currentStep < totalSteps) {
        currentStep++;

        if (currentStep === 6) {
          buildReview(form);
        }

        showStep(currentStep);
      }
    });

    document.getElementById('previousStep').addEventListener('click', () => {
      if (currentStep > 1) {
        currentStep--;
        showStep(currentStep);
      }
    });

    form.addEventListener('submit', async event => {
      event.preventDefault();

      if (submitting) return;

      // Enter pressed on an earlier step behaves like "Continue".
      if (currentStep < totalSteps) {
        document.getElementById('nextStep').click();
        return;
      }

      // Re-validate every step so nothing can be skipped.
      if (!validateAllSteps(form)) return;

      const button = document.getElementById('submitApplication');
      const originalLabel = button.textContent;

      submitting = true;
      button.disabled = true;
      button.textContent = 'Submitting...';
      showMessage(
        'Submitting your application. Uploading documents can take a minute. Please do not close this page.',
        'info'
      );

      try {
        const payload = await buildPayload(form);
        const result = await window.USFC_API.submitApplication(payload);

        const reference = result.applicationNumber || '';

        showMessage(
          'Your application has been submitted successfully.' +
          (reference ? ` Your application number is ${reference}.` : '') +
          ' A confirmation email will be sent to you.',
          'success'
        );

        button.hidden = true;
        document.getElementById('previousStep').hidden = true;

      } catch (error) {
        console.error('USFC submission:', error);

        button.disabled = false;
        button.textContent = originalLabel;
        submitting = false;

        if (error.fieldErrors && Object.keys(error.fieldErrors).length) {
          showServerErrors(error.fieldErrors);
        } else {
          showMessage(error.message || 'Submission failed. Please try again.', 'error');
        }
      }
    });
  }

  function showStep(step, { scroll = true } = {}) {
    currentStep = step;

    document.querySelectorAll('.form-step').forEach(section => {
      const active = Number(section.dataset.step) === step;
      section.hidden = !active;
      section.classList.toggle('active', active);
    });

    const progress = document.getElementById('progressBar');

    if (progress) {
      progress.style.width = `${(step / totalSteps) * 100}%`;
    }

    document.querySelectorAll('.step-indicators span').forEach((item, index) => {
      item.classList.toggle('active', index + 1 === step);
      item.classList.toggle('completed', index + 1 < step);
    });

    document.getElementById('previousStep').hidden = step === 1;
    document.getElementById('nextStep').hidden = step === totalSteps;
    document.getElementById('submitApplication').hidden = step !== totalSteps;

    const message = document.getElementById('formMessage');
    message.textContent = '';
    message.className = 'form-message';

    if (scroll) {
      root.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  // Validates steps 1..6 in order. Each step is shown before it is checked,
  // because reportValidity() cannot display a bubble on a hidden field.
  function validateAllSteps(form) {
    for (let step = 1; step <= totalSteps; step++) {
      showStep(step, { scroll: false });

      if (!validateStep(step)) {
        root.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return false;
      }
    }

    buildReview(form);
    return true;
  }

  function showServerErrors(fieldErrors) {
    const lines = [];
    let first = null;

    Object.entries(fieldErrors).forEach(([key, message]) => {
      // Exact match first, then prefix (e.g. "qualifications.0.institution")
      const mapped = ERROR_FIELDS[key] || ERROR_FIELDS[key.split('.')[0]];

      if (mapped && !first) first = mapped;

      lines.push(`${mapped ? mapped.label : key}: ${message}`);
    });

    if (first) {
      showStep(first.step);

      const field = document.querySelector(`[name="${first.input}"]`);
      if (field && !field.disabled) field.focus();
    }

    showMessage(
      'Please correct the following and submit again. ' + lines.join(' | '),
      'error'
    );
  }

  // --------------------------------------------------
  // POSITION RULES (driving permit)
  // --------------------------------------------------
  function bindPositionRules(form) {
    const select = form.elements.positionId;
    const group = document.getElementById('drivingPermitGroup');

    if (!select || !group) return;

    const apply = () => {
      const needsPermit = DRIVING_PERMIT_POSITIONS.includes(select.value);

      group.style.display = needsPermit ? '' : 'none';

      group.querySelectorAll('input[type="file"]').forEach(input => {
        input.disabled = !needsPermit;
        input.required = needsPermit;
        if (!needsPermit) input.value = '';
      });
    };

    select.addEventListener('change', apply);
    apply();
  }

  // --------------------------------------------------
  // VALIDATION
  // --------------------------------------------------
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

    if (step === 1 && !validateDateOfBirth()) {
      return false;
    }

    if (step === 3) {
      const rows = document.querySelectorAll('#qualificationRows .repeat-row');

      if (!rows.length) {
        showMessage('Add at least one academic qualification.', 'error');
        return false;
      }
    }

    if (step === 5 && !validateFiles()) {
      return false;
    }

    return true;
  }

  function fileExtension(name) {
    return (String(name).split('.').pop() || '').toLowerCase();
  }

  function formatMegabytes(bytes) {
    return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  }

  function validateFiles() {
    let total = 0;

    for (const spec of UPLOAD_FIELDS) {
      const input = document.querySelector(`input[name="${spec.input}"]`);

      if (!input || input.disabled) continue;

      for (const file of input.files) {
        if (!FILE_LIMITS.allowedExtensions.includes(fileExtension(file.name))) {
          showMessage(
            `${spec.label}: "${file.name}" is not an allowed file type. Use PDF, JPG, PNG, DOC or DOCX.`,
            'error'
          );
          input.focus();
          return false;
        }

        if (file.size === 0) {
          showMessage(`${spec.label}: "${file.name}" is empty.`, 'error');
          input.focus();
          return false;
        }

        if (file.size > FILE_LIMITS.maxFileBytes) {
          showMessage(
            `${spec.label}: "${file.name}" is ${formatMegabytes(file.size)}. The maximum is ${formatMegabytes(FILE_LIMITS.maxFileBytes)} per file.`,
            'error'
          );
          input.focus();
          return false;
        }

        total += file.size;
      }
    }

    if (total > FILE_LIMITS.maxTotalBytes) {
      showMessage(
        `Your files total ${formatMegabytes(total)}. The maximum for all files together is ${formatMegabytes(FILE_LIMITS.maxTotalBytes)}.`,
        'error'
      );
      return false;
    }

    return true;
  }

  // --------------------------------------------------
  // REPEATABLE QUALIFICATIONS AND EXPERIENCE
  // --------------------------------------------------
  function bindRepeaters() {
    document.getElementById('addQualification').addEventListener('click', addQualification);
    document.getElementById('addExperience').addEventListener('click', addExperience);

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
          <input name="completionYear[]" type="number" min="1950" max="2100" required>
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
        <label class="full-width">
          Responsibilities
          <textarea name="responsibilities[]" rows="3"></textarea>
        </label>
      </div>
      <button type="button" class="remove-row">Remove experience</button>
    `;

    row.querySelector('.remove-row').addEventListener('click', () => row.remove());
    container.appendChild(row);
  }

  // --------------------------------------------------
  // APPLICATION REVIEW
  // --------------------------------------------------
  function buildReview(form) {
    const data = new FormData(form);

    const select = form.elements.positionId;
    const positionLabel = select && select.selectedOptions[0] ? select.selectedOptions[0].text : '';

    const fullName = [data.get('firstName'), data.get('middleNames'), data.get('surname')]
      .filter(Boolean).join(' ');

    const referees = [data.get('referee1Name'), data.get('referee2Name')]
      .filter(Boolean).join('; ');

    const qualificationCount = document.querySelectorAll('#qualificationRows .repeat-row').length;
    const experienceCount = document.querySelectorAll('#experienceRows .repeat-row').length;

    const documents = UPLOAD_FIELDS
      .map(spec => {
        const input = document.querySelector(`input[name="${spec.input}"]`);
        if (!input || input.disabled || !input.files.length) return '';
        const names = [...input.files].map(f => f.name).join(', ');
        return `${spec.label}: ${names}`;
      })
      .filter(Boolean)
      .join(' | ');

    const items = [
      ['Full name', fullName],
      ['Email', data.get('email')],
      ['Telephone', data.get('primaryPhone')],
      ['Nationality', data.get('nationality')],
      ['Position', positionLabel],
      ['Years of experience', data.get('yearsExperience')],
      ['Qualifications', `${qualificationCount} entered`],
      ['Work experience', `${experienceCount} entered`],
      ['Referees', referees],
      ['Documents', documents]
    ];

    const html = items.map(([label, value]) => `
      <div class="review-item">
        <span>${escapeHtml(label)}</span>
        <strong>${escapeHtml(value || 'Not provided')}</strong>
      </div>
    `).join('');

    document.getElementById('applicationReview').innerHTML = html;
  }

  // --------------------------------------------------
  // SUBMISSION PAYLOAD
  // --------------------------------------------------
  function fieldValue(form, name) {
    const element = form.elements[name];
    return element ? String(element.value || '').trim() : '';
  }

  function collectRows(containerId) {
    return [...document.querySelectorAll(`#${containerId} .repeat-row`)]
      .map(row => {
        const item = {};
        row.querySelectorAll('input, select, textarea').forEach(field => {
          if (!field.name) return;
          item[field.name.replace(/\[\]$/, '')] = field.value.trim();
        });
        return item;
      });
  }

  function readFileAsBase64(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();

      reader.onload = () => {
        const result = String(reader.result || '');
        const base64 = result.slice(result.indexOf(',') + 1);
        resolve({
          name: file.name,
          mimeType: file.type || 'application/octet-stream',
          bytesBase64: base64
        });
      };

      reader.onerror = () => reject(new Error(`Could not read the file "${file.name}".`));
      reader.readAsDataURL(file);
    });
  }

  async function collectUploads() {
    const uploads = {};

    for (const spec of UPLOAD_FIELDS) {
      const input = document.querySelector(`input[name="${spec.input}"]`);
      if (!input || input.disabled || !input.files.length) continue;

      const files = await Promise.all([...input.files].map(readFileAsBase64));
      uploads[spec.type] = spec.multiple ? files : files[0];
    }

    return uploads;
  }

  async function buildPayload(form) {
    const select = form.elements.positionId;
    const positionTitle = select && select.selectedOptions[0] ? select.selectedOptions[0].text : '';

    const years = Number(fieldValue(form, 'yearsExperience'));

    const referees = [1, 2].map(n => ({
      name: fieldValue(form, `referee${n}Name`),
      relationship: fieldValue(form, `referee${n}Relationship`),
      telephone: fieldValue(form, `referee${n}Phone`),
      email: fieldValue(form, `referee${n}Email`)
    }));

    return {
      submissionToken,
      personal: {
        firstName: fieldValue(form, 'firstName'),
        surname: fieldValue(form, 'surname'),
        middleOtherNames: fieldValue(form, 'middleNames'),
        gender: fieldValue(form, 'gender'),
        dateOfBirth: fieldValue(form, 'dateOfBirth'),
        nationality: fieldValue(form, 'nationality'),
        residentialAddress: fieldValue(form, 'address'),
        primaryTelephone: fieldValue(form, 'primaryPhone'),
        alternativeTelephone: fieldValue(form, 'alternativePhone'),
        emailAddress: fieldValue(form, 'email')
      },
      position: {
        id: fieldValue(form, 'positionId'),
        title: positionTitle
      },
      experienceRange: `${years} year${years === 1 ? '' : 's'}`,
      motivation: fieldValue(form, 'motivation'),
      skills: fieldValue(form, 'skills'),
      qualifications: collectRows('qualificationRows'),
      workExperience: collectRows('experienceRows'),
      referees,
      uploads: await collectUploads(),
      declaration: {
        name: fieldValue(form, 'declarationName'),
        confirmed: Boolean(form.elements.declaration && form.elements.declaration.checked)
      }
    };
  }

  // --------------------------------------------------
  // MESSAGE HANDLING
  // --------------------------------------------------
  function showMessage(message, type) {
    const element = document.getElementById('formMessage');
    element.textContent = message;
    element.className = `form-message ${type}`;
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, character => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;'
    })[character]);
  }

  // --------------------------------------------------
  // START
  // --------------------------------------------------
  initialise();
  bindPositionCardButtons();

})();
