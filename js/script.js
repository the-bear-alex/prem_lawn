/* ============================================================
   PREMIUM TIER — SCRIPT.JS
   ============================================================
   HOW TO READ THIS FILE:
   ✏️  EDIT ZONE  — a small number of settings called out below
                    (STORAGE_KEY, BLOCKED_DAYS, and the wording
                    inside success/error messages). Safe to change.
   🔒 DO NOT EDIT — every function body, every getElementById(...)
                    call, and every class name in quotes (like
                    'invalid', 'open', 'scrolled'). These must match
                    the exact id/class names used in index.html and
                    style.css. Changing them breaks the feature they
                    control, not just visually.

   What this file does, top to bottom:
     1. Toggle the mobile nav menu open/closed
     2. Add a background to the header once scrolled past the hero
     3. Show a "back to top" button after scrolling
     4. Validate the consultation form before "submitting"
     5. Auto-fill the copyright year
     6. Handle day-based visit scheduling + auto-recurring visits
   ============================================================ */

document.addEventListener('DOMContentLoaded', () => {

  /* ----------------------------------------------------------
     🔒 1. MOBILE NAV TOGGLE — DO NOT EDIT
  ---------------------------------------------------------- */
  const navToggle = document.getElementById('nav-toggle');
  const mainNav = document.getElementById('main-nav');

  navToggle.addEventListener('click', () => {
    const isOpen = mainNav.classList.toggle('open');
    navToggle.setAttribute('aria-expanded', isOpen);
  });

  mainNav.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', () => {
      mainNav.classList.remove('open');
      navToggle.setAttribute('aria-expanded', 'false');
    });
  });

  /* ----------------------------------------------------------
     🔒 2. SCROLLED HEADER STATE — DO NOT EDIT
     The header starts transparent over the hero image. Once
     scrolled past roughly the hero's height, add .scrolled so CSS
     gives it a solid dark background.
  ---------------------------------------------------------- */
  const header = document.getElementById('header');

  window.addEventListener('scroll', () => {
    if (window.scrollY > 80) { // ✏️ safe to nudge 80 if the header should darken sooner/later
      header.classList.add('scrolled');
    } else {
      header.classList.remove('scrolled');
    }
  });

  /* ----------------------------------------------------------
     🔒 3. BACK-TO-TOP BUTTON — DO NOT EDIT
  ---------------------------------------------------------- */
  const backToTop = document.getElementById('back-to-top');

  window.addEventListener('scroll', () => {
    if (window.scrollY > 500) { // ✏️ safe to nudge this number
      backToTop.classList.add('show');
    } else {
      backToTop.classList.remove('show');
    }
  });

  backToTop.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  /* ----------------------------------------------------------
     🔒 4. CONSULTATION FORM VALIDATION — DO NOT EDIT THE LOGIC
     ✏️ The success message text lives in index.html's #form-success
        element, not here — edit it there.
     Still no backend connected; wire the <form> action to Formspree
     or a server endpoint when ready to receive real leads.
  ---------------------------------------------------------- */
  const form = document.getElementById('contact-form');
  const successMessage = document.getElementById('form-success');

  form.addEventListener('submit', (e) => {
    e.preventDefault();

    let isValid = true;

    const requiredFields = form.querySelectorAll('[required]');
    requiredFields.forEach(field => {
      if (!field.value.trim()) {
        field.classList.add('invalid');
        isValid = false;
      } else {
        field.classList.remove('invalid');
      }
    });

    const emailField = document.getElementById('email');
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (emailField.value && !emailPattern.test(emailField.value)) {
      emailField.classList.add('invalid');
      isValid = false;
    }

    if (isValid) {
      successMessage.classList.add('show');
      form.reset();
      successMessage.setAttribute('tabindex', '-1');
      successMessage.focus();
    }
  });

  /* ----------------------------------------------------------
     🔒 5. AUTO-UPDATE COPYRIGHT YEAR — DO NOT EDIT
  ---------------------------------------------------------- */
  document.getElementById('year').textContent = new Date().getFullYear();


  /* ============================================================
     6. DAY-BASED VISIT SCHEDULING (with auto-recurring visits)
     ============================================================
     ✏️✏️✏️ EDIT ZONE — the two settings right below (STORAGE_KEY
     and BLOCKED_DAYS) are the ONLY two things in this whole section
     you should need to touch. Everything after them (every function)
     is 🔒 DO NOT EDIT — it's the logic that makes scheduling work.
  ============================================================ */

  // ✏️ EDIT ZONE — different from the Standard tier's key on purpose,
  // so the two demo sites' saved appointments never collide if run
  // from the same domain.
  const STORAGE_KEY = 'hollowcreek_appointments';

  // ✏️ EDIT ZONE — which weekdays are closed.
  // 0=Sun, 1=Mon, 2=Tue, 3=Wed, 4=Thu, 5=Fri, 6=Sat.
  // If you change this, also update the "We do not visit properties
  // on Sundays" text in index.html so the wording still matches.
  const BLOCKED_DAYS = [0];

  /* ---------------- 🔒 EVERYTHING BELOW THIS LINE IS LOGIC ----------------
     Don't rename function names, variable names, or any 'quoted string'
     that matches an id/class in the HTML/CSS. -------------------------- */

  function pad(n) { return n.toString().padStart(2, '0'); }

  function toISODateInput(d) {
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }

  function formatDisplayDate(d) {
    return d.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' });
  }

  function isBlockedDay(date) { return BLOCKED_DAYS.includes(date.getDay()); }

  function generateOccurrences(startDateStr, recurrence, count) {
    const dates = [];
    let cursor = new Date(startDateStr + 'T00:00:00');
    const total = recurrence === 'none' ? 1 : Math.max(2, Math.min(52, count || 8));

    for (let i = 0; i < total; i++) {
      let occurrence = new Date(cursor);
      while (isBlockedDay(occurrence)) {
        occurrence.setDate(occurrence.getDate() + 1);
      }
      dates.push(occurrence);

      if (recurrence === 'weekly') cursor.setDate(cursor.getDate() + 7);
      else if (recurrence === 'biweekly') cursor.setDate(cursor.getDate() + 14);
      else if (recurrence === 'monthly') cursor.setMonth(cursor.getMonth() + 1);
      else break;
    }
    return dates;
  }

  // Storage (localStorage = this browser only — see the note above the
  // booking section in index.html, and in README.md).
  function loadAppointments() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
    } catch (err) {
      console.error('Could not read saved visits:', err);
      return [];
    }
  }

  function saveAppointments(list) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    } catch (err) {
      console.error('Could not save visit:', err);
    }
  }

  function renderAppointments() {
    const listEl = document.getElementById('appointment-list');
    const emptyMsg = document.getElementById('no-appointments');
    const appointments = loadAppointments();

    listEl.innerHTML = '';

    if (appointments.length === 0) {
      emptyMsg.style.display = 'block';
      return;
    }
    emptyMsg.style.display = 'none';

    appointments.sort((a, b) => new Date(a.occurrences[0]) - new Date(b.occurrences[0]));

    const recurrenceLabels = { none: 'One-time', weekly: 'Weekly', biweekly: 'Every 2 weeks', monthly: 'Monthly' };

    appointments.forEach(appt => {
      const li = document.createElement('li');
      li.className = 'appointment-item';
      const nextVisit = formatDisplayDate(new Date(appt.occurrences[0]));
      li.innerHTML = `
        <div>
          <strong>${appt.service}</strong> — ${appt.name}<br>
          <span class="appt-meta">${recurrenceLabels[appt.recurrence]} • Next visit: ${nextVisit} • ${appt.occurrences.length} visit(s) scheduled</span>
        </div>
        <button type="button" class="cancel-btn" data-id="${appt.id}">Cancel</button>
      `;
      listEl.appendChild(li);
    });

    listEl.querySelectorAll('.cancel-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const remaining = loadAppointments().filter(a => a.id !== btn.getAttribute('data-id'));
        saveAppointments(remaining);
        renderAppointments();
      });
    });
  }

  const bookingForm = document.getElementById('booking-form');
  const recurrenceSelect = document.getElementById('booking-recurrence');
  const countGroup = document.getElementById('occurrence-count-group');
  const dateInput = document.getElementById('booking-date');
  const closedDayNote = document.getElementById('closed-day-note');

  dateInput.min = toISODateInput(new Date());

  recurrenceSelect.addEventListener('change', () => {
    countGroup.style.display = recurrenceSelect.value === 'none' ? 'none' : 'block';
  });

  // ✏️ The message text below is safe to reword — just keep it inside the quotes.
  dateInput.addEventListener('change', () => {
    const picked = new Date(dateInput.value + 'T00:00:00');
    if (isBlockedDay(picked)) {
      closedDayNote.textContent = "We're closed that day — please choose another.";
      dateInput.classList.add('invalid');
    } else {
      closedDayNote.textContent = '';
      dateInput.classList.remove('invalid');
    }
  });

  bookingForm.addEventListener('submit', (e) => {
    e.preventDefault();

    let isValid = true;
    bookingForm.querySelectorAll('[required]').forEach(field => {
      if (!field.value.trim()) {
        field.classList.add('invalid');
        isValid = false;
      } else {
        field.classList.remove('invalid');
      }
    });

    const pickedDate = new Date(dateInput.value + 'T00:00:00');
    if (dateInput.value && isBlockedDay(pickedDate)) {
      closedDayNote.textContent = "We're closed that day — please choose another.";
      dateInput.classList.add('invalid');
      isValid = false;
    }

    if (!isValid) return;

    const recurrence = recurrenceSelect.value;
    const count = parseInt(document.getElementById('booking-count').value, 10) || 8;
    const occurrenceDates = generateOccurrences(dateInput.value, recurrence, count);

    const appointment = {
      id: Date.now().toString(),
      name: document.getElementById('booking-name').value.trim(),
      phone: document.getElementById('booking-phone').value.trim(),
      service: document.getElementById('booking-service').value,
      recurrence: recurrence,
      occurrences: occurrenceDates.map(d => d.toISOString())
    };

    const appointments = loadAppointments();
    appointments.push(appointment);
    saveAppointments(appointments);
    renderAppointments();

    // ✏️ The two confirmation messages below are safe to reword.
    const successMsg = document.getElementById('booking-success');
    if (recurrence === 'none') {
      successMsg.textContent = `Reserved for ${formatDisplayDate(occurrenceDates[0])}. We'll confirm shortly.`;
    } else {
      const recurrenceText = recurrenceSelect.options[recurrenceSelect.selectedIndex].text.toLowerCase();
      successMsg.textContent = `Reserved ${occurrenceDates.length} visits starting ${formatDisplayDate(occurrenceDates[0])}, repeating ${recurrenceText}.`;
    }
    successMsg.classList.add('show');

    bookingForm.reset();
    countGroup.style.display = 'none';
  });

  renderAppointments();

});