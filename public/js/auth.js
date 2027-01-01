/**
 * Waxtaan — Interactions des formulaires de connexion et de profil
 * @file public/js/auth.js
 */
(() => {
  'use strict';

  document.querySelectorAll('.js-toggle-password').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = document.getElementById(btn.dataset.target);
      if (!target) return;
      const isHidden = target.type === 'password';
      target.type = isHidden ? 'text' : 'password';
      btn.textContent = isHidden ? 'Masquer' : 'Afficher';
      btn.setAttribute('aria-pressed', String(isHidden));
    });
  });

  const loginForm = document.querySelector('.js-login-form');
  if (loginForm) {
    loginForm.addEventListener('submit', (event) => {
      const usernameInput = loginForm.querySelector('#username');
      const passwordInput = loginForm.querySelector('#password');
      const usernameError = loginForm.querySelector('[data-for="username"]');
      const passwordError = loginForm.querySelector('[data-for="password"]');

      let isValid = true;
      if (usernameError) usernameError.classList.add('is-hidden');
      if (passwordError) passwordError.classList.add('is-hidden');

      if (!usernameInput || !usernameInput.value.trim()) {
        if (usernameError) {
          usernameError.textContent = "Veuillez saisir votre identifiant.";
          usernameError.classList.remove('is-hidden');
        }
        isValid = false;
      }

      if (!passwordInput || !passwordInput.value.trim()) {
        if (passwordError) {
          passwordError.textContent = 'Veuillez saisir votre mot de passe.';
          passwordError.classList.remove('is-hidden');
        }
        isValid = false;
      }

      if (!isValid) {
        event.preventDefault();
        return;
      }

      const submitBtn = loginForm.querySelector('.js-submit-btn');
      const submitLabel = loginForm.querySelector('.js-submit-label');
      if (submitBtn) submitBtn.disabled = true;
      if (submitLabel) submitLabel.textContent = 'Connexion…';
    });
  }

  const registerForm = document.querySelector('.js-register-form');
  if (registerForm) {
    registerForm.addEventListener('submit', (event) => {
      const pass = registerForm.querySelector('#reg-password');
      const confirm = registerForm.querySelector('#reg-confirm');
      const errorEl = registerForm.querySelector('.js-register-match-error');

      if (pass && confirm && pass.value !== confirm.value) {
        event.preventDefault();
        if (errorEl) {
          errorEl.textContent = 'Les deux mots de passe ne correspondent pas.';
          errorEl.classList.remove('is-hidden');
        }
        return;
      }
      if (errorEl) errorEl.classList.add('is-hidden');
    });
  }

  const passwordForm = document.querySelector('.js-password-form');
  if (passwordForm) {
    passwordForm.addEventListener('submit', (event) => {
      const next = passwordForm.querySelector('#new-password');
      const confirm = passwordForm.querySelector('#confirm-password');
      const errorEl = passwordForm.querySelector('.js-password-match-error');

      if (next && confirm && next.value !== confirm.value) {
        event.preventDefault();
        if (errorEl) {
          errorEl.textContent = 'Les deux mots de passe ne correspondent pas.';
          errorEl.classList.remove('is-hidden');
        }
        return;
      }
      if (errorEl) errorEl.classList.add('is-hidden');

      if (window.Waxtaan && window.Waxtaan.appMode === 'preview') {
        event.preventDefault();
        window.Waxtaan.toast('Mode prévisualisation : branchez la base de données pour enregistrer.', 'warning');
      }
    });
  }
})();
