// js/admins.js
$(function () {
  const $tableBody = $('#adminsTable tbody');
  const $modal = $('#adminModal');
  const $form = $('#adminForm');
  let editingId = null;

  // Adminlar ro‘yxatini yuklash
  function loadAdmins() {
    $.get(`${API_BASE}/users`, function (data) {
      $tableBody.empty();
      data.forEach((user, i) => {
        if (user.role === 'SuperAdmin') return; // SuperAdmin ko‘rsatilmasin
        $tableBody.append(`
          <tr>
            <td>${i + 1}</td>
            <td>${user.username}</td>
            <td>${user.role}</td>
            <td>${user.isActive ? '✅' : '❌'}</td>
            <td>
              <button class="btn-edit" data-id="${user.id}">✏️</button>
              <button class="btn-delete" data-id="${user.id}">🗑️</button>
            </td>
          </tr>
        `);
      });
    });
  }

  // Modal ochish
  function openModal(isEdit = false, data = {}) {
    $('#modalTitle').text(isEdit ? 'Adminni tahrirlash' : 'Admin qo‘shish');
    $('#username').val(data.username || '');
    $('#password').val('');
    $('#role').val(data.role || 'Admin');
    $('#isActive').prop('checked', data.isActive ?? true);
    $modal.removeClass('hidden');
  }

  // Modal yopish
  $('#btnCloseModal').on('click', () => {
    $modal.addClass('hidden');
    editingId = null;
    $form[0].reset();
  });

  // Qo‘shish tugmasi
  $('#btnAddAdmin').on('click', () => {
    editingId = null;
    openModal(false);
  });

  // Tahrirlash tugmasi
  $tableBody.on('click', '.btn-edit', function () {
    const id = $(this).data('id');
    $.get(`${API_BASE}/users/${id}`, function (user) {
      editingId = id;
      openModal(true, user);
    });
  });

  // O‘chirish tugmasi
  $tableBody.on('click', '.btn-delete', function () {
    const id = $(this).data('id');
    if (confirm('Ushbu adminni o‘chirishga ishonchingiz komilmi?')) {
      $.ajax({
        url: `${API_BASE}/users/${id}`,
        method: 'DELETE',
        success: loadAdmins
      });
    }
  });

  // Saqlash (Qo‘shish yoki Tahrirlash)
  $form.on('submit', function (e) {
    e.preventDefault();
    const data = {
      username: $('#username').val(),
      passwordHash: $('#password').val(),
      role: $('#role').val(),
      isActive: $('#isActive').is(':checked')
    };

    if (editingId) {
      $.ajax({
        url: `${API_BASE}/auth/register/admin/${editingId}`,
        method: 'PUT',
        data: JSON.stringify(data),
        success: () => {
          $modal.addClass('hidden');
          loadAdmins();
        }
      });
    } else {
      $.ajax({
        url: `${API_BASE}/users`,
        method: 'POST',
        data: JSON.stringify(data),
        success: () => {
          $modal.addClass('hidden');
          loadAdmins();
        }
      });
    }
  });

  // Boshlang‘ich yuklash
  loadAdmins();
});
