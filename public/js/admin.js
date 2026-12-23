/**
 * FilDirect — Panneau d'administration (filtres & modales CRUD)
 * @file public/js/admin.js
 */
(() => {
  'use strict';

  const app = window.FilDirect;
  const searchInput = document.querySelector('.js-admin-search');
  const roleFilter = document.querySelector('.js-admin-filter-role');
  const statusFilter = document.querySelector('.js-admin-filter-status');
  const rows = Array.from(document.querySelectorAll('.js-admin-row'));
  const emptyFilterMsg = document.querySelector('.js-admin-empty-filter');

  function applyFilters() {
    const query = (searchInput ? searchInput.value : '').trim().toLowerCase();
    const role = roleFilter ? roleFilter.value : 'all';
    const status = statusFilter ? statusFilter.value : 'all';

    let visibleCount = 0;
    rows.forEach((row) => {
      const last = (row.dataset.userLastname || '').toLowerCase();
      const first = (row.dataset.userFirstname || '').toLowerCase();
      const username = (row.dataset.userUsername || '').toLowerCase();
      const userRole = row.dataset.userRole || '';
      const isActive = row.dataset.userActive === 'true';

      const matchQuery = !query || last.includes(query) || first.includes(query) || username.includes(query);
      const matchRole = role === 'all' || userRole === role;
      const matchStatus = status === 'all' || (status === 'active' ? isActive : !isActive);

      const visible = matchQuery && matchRole && matchStatus;
      row.classList.toggle('is-hidden', !visible);
      if (visible) visibleCount += 1;
    });

    if (emptyFilterMsg) {
      emptyFilterMsg.classList.toggle('is-hidden', visibleCount > 0 || rows.length === 0);
    }
  }

  if (searchInput) searchInput.addEventListener('input', applyFilters);
  if (roleFilter) roleFilter.addEventListener('change', applyFilters);
  if (statusFilter) statusFilter.addEventListener('change', applyFilters);

  document.querySelectorAll('.js-edit-user').forEach((btn) => {
    btn.addEventListener('click', () => {
      const modal = document.getElementById('modal-edit-user');
      if (!modal) return;
      const form = modal.querySelector('.js-admin-edit-form');
      if (form) form.action = `/admin/users/${btn.dataset.userId}/edit`;
      modal.querySelector('#edit-lastname').value = btn.dataset.userLastname || '';
      modal.querySelector('#edit-firstname').value = btn.dataset.userFirstname || '';
      modal.querySelector('#edit-username').value = btn.dataset.userUsername || '';
      modal.querySelector('#edit-password').value = '';
      modal.querySelector('#edit-role').value = btn.dataset.userRole || 'member';
      modal.classList.remove('is-hidden');
      modal.querySelector('#edit-lastname').focus();
    });
  });

  document.querySelectorAll('.js-delete-user').forEach((btn) => {
    btn.addEventListener('click', () => {
      const modal = document.getElementById('modal-delete-user');
      if (!modal) return;
      const form = modal.querySelector('.js-admin-delete-form');
      if (form) form.action = `/admin/users/${btn.dataset.userId}/delete`;
      const targetName = modal.querySelector('.js-delete-target-name');
      if (targetName) targetName.textContent = btn.dataset.userFullname || 'cet utilisateur';
      modal.classList.remove('is-hidden');
    });
  });

  if (app && app.appMode === 'preview') {
    document
      .querySelectorAll('.js-admin-create-form, .js-admin-edit-form, .js-admin-delete-form, .js-admin-action-form')
      .forEach((form) => {
        form.addEventListener('submit', (event) => {
          event.preventDefault();
          const modal = form.closest('.modal');
          if (modal) modal.classList.add('is-hidden');
          app.toast('Mode prévisualisation : branchez les contrôleurs DB pour persister cette action.', 'warning');
        });
      });
  }
})();
