/* ============================================================
   VR Frames — Login & Register Form Handlers + Validation
   ============================================================ */

document.addEventListener('DOMContentLoaded', () => {
  // Show / Hide password toggles
  document.querySelectorAll('.js-toggle-pw').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = document.getElementById(btn.dataset.target);
      if (!target) return;
      const isHidden = target.type === 'password';
      target.type = isHidden ? 'text' : 'password';
      btn.textContent = isHidden ? 'Hide' : 'Show';
    });
  });

  function setFieldError(id, msg) {
    const el = document.getElementById(`err-${id}`);
    const input = document.getElementById(id);
    if (el) el.textContent = msg;
    if (input) input.classList.toggle('error', Boolean(msg));
  }

  function safeRedirectPath(user) {
    const next = new URLSearchParams(window.location.search).get('next') || '';
    if (
      next &&
      !next.startsWith('http') &&
      !next.startsWith('//') &&
      (next.endsWith('.html') || next.includes('.html?'))
    ) {
      return next;
    }
    return user.role === 'admin' ? 'admin.html' : 'dashboard.html';
  }

  // LOGIN FORM
  const loginForm = document.getElementById('login-form');
  if (loginForm) {
    const alertBox = document.getElementById('login-alert');
    const submitBtn = document.getElementById('login-submit');

    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      alertBox.innerHTML = '';
      setFieldError('login-email', '');
      setFieldError('login-password', '');

      const email = document.getElementById('login-email').value.trim();
      const password = document.getElementById('login-password').value;

      let valid = true;
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        setFieldError('login-email', 'Please enter a valid email address.');
        valid = false;
      }
      if (!password) {
        setFieldError('login-password', 'Please enter your password.');
        valid = false;
      }
      if (!valid) return;

      submitBtn.disabled = true;
      submitBtn.textContent = 'Signing in...';

      try {
        const res = await window.VRAPI.login({ email, password });
        window.VRAPI.setSession(res.data.token, res.data.user);
        window.VRUI.showToast(`Welcome back, ${res.data.user.full_name.split(' ')[0]}!`, 'success');
        setTimeout(() => {
          window.location.href = safeRedirectPath(res.data.user);
        }, 500);
      } catch (err) {
        alertBox.innerHTML = `<div class="alert alert-error">${window.VRUI.escapeHtml(err.message)}</div>`;
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Sign In';
      }
    });
  }

  // REGISTER FORM
  const registerForm = document.getElementById('register-form');
  if (registerForm) {
    const alertBox = document.getElementById('register-alert');
    const submitBtn = document.getElementById('register-submit');

    registerForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      alertBox.innerHTML = '';
      ['reg-name', 'reg-email', 'reg-phone', 'reg-password', 'reg-confirm'].forEach((id) =>
        setFieldError(id, '')
      );

      const fullName = document.getElementById('reg-name').value.trim();
      const email = document.getElementById('reg-email').value.trim();
      const phone = document.getElementById('reg-phone').value.trim();
      const password = document.getElementById('reg-password').value;
      const confirm = document.getElementById('reg-confirm').value;

      let valid = true;
      if (fullName.length < 2) {
        setFieldError('reg-name', 'Full name must be at least 2 characters.');
        valid = false;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        setFieldError('reg-email', 'Please enter a valid email address.');
        valid = false;
      }
      if (phone && !/^[+]?[\d\s\-()]{7,20}$/.test(phone)) {
        setFieldError('reg-phone', 'Please enter a valid phone number.');
        valid = false;
      }
      if (password.length < 6) {
        setFieldError('reg-password', 'Password must be at least 6 characters.');
        valid = false;
      }
      if (password !== confirm) {
        setFieldError('reg-confirm', 'Passwords do not match.');
        valid = false;
      }
      if (!valid) return;

      submitBtn.disabled = true;
      submitBtn.textContent = 'Creating account...';

      try {
        const res = await window.VRAPI.register({ fullName, email, password, phone });
        window.VRAPI.setSession(res.data.token, res.data.user);
        window.VRUI.showToast('Account created successfully!', 'success');
        setTimeout(() => {
          window.location.href = 'dashboard.html';
        }, 550);
      } catch (err) {
        alertBox.innerHTML = `<div class="alert alert-error">${window.VRUI.escapeHtml(err.message)}</div>`;
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Create Account';
      }
    });
  }
});
