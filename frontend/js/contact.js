/* ============================================================
   VR Frames — Contact Form Validation & Submission
   ============================================================ */

document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('contact-form');
  const alertBox = document.getElementById('contact-alert');
  const submitBtn = document.getElementById('contact-submit');

  // Pre-fill for logged-in user
  const user = window.VRAPI.getStoredUser();
  if (user) {
    document.getElementById('c-name').value = user.full_name || '';
    document.getElementById('c-email').value = user.email || '';
    document.getElementById('c-phone').value = user.phone || '';
  }

  // FAQ accordion
  document.querySelectorAll('.faq-question').forEach((btn) => {
    btn.addEventListener('click', () => {
      const item = btn.parentElement;
      const isOpen = item.classList.toggle('open');
      btn.querySelector('span').textContent = isOpen ? '−' : '+';
    });
  });

  function setError(id, msg) {
    const el = document.getElementById(`err-${id}`);
    const input = document.getElementById(id);
    if (el) el.textContent = msg;
    if (input) input.classList.toggle('error', Boolean(msg));
  }

  function clearErrors() {
    ['c-name', 'c-email', 'c-phone', 'c-subject', 'c-message'].forEach((id) => setError(id, ''));
    alertBox.innerHTML = '';
  }

  form?.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearErrors();

    const payload = {
      name: document.getElementById('c-name').value.trim(),
      email: document.getElementById('c-email').value.trim(),
      phone: document.getElementById('c-phone').value.trim(),
      subject: document.getElementById('c-subject').value.trim(),
      message: document.getElementById('c-message').value.trim(),
    };

    let valid = true;
    if (payload.name.length < 2) {
      setError('c-name', 'Please enter your full name.');
      valid = false;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email)) {
      setError('c-email', 'Please enter a valid email address.');
      valid = false;
    }
    if (payload.phone && !/^[+]?[\d\s\-()]{7,20}$/.test(payload.phone)) {
      setError('c-phone', 'Please enter a valid phone number.');
      valid = false;
    }
    if (payload.subject.length < 3) {
      setError('c-subject', 'Subject must be at least 3 characters.');
      valid = false;
    }
    if (payload.message.length < 10) {
      setError('c-message', 'Please write at least 10 characters.');
      valid = false;
    }
    if (!valid) return;

    submitBtn.disabled = true;
    submitBtn.textContent = 'Sending...';

    try {
      const res = await window.VRAPI.submitContact(payload);
      alertBox.innerHTML = `<div class="alert alert-success">${window.VRUI.escapeHtml(res.message)}</div>`;
      window.VRUI.showToast('Message sent to our concierge team.', 'success');
      form.reset();
    } catch (err) {
      alertBox.innerHTML = `<div class="alert alert-error">${window.VRUI.escapeHtml(err.message)}</div>`;
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Send Message';
    }
  });
});
