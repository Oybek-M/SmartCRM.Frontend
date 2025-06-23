$(function() {
  const API = 'https://api.smartcrm.uz/api';
  let editingId = null;

  function loadTeachers() {
    $.get(API + '/teachers', data => {
      const tbody = $('#teachersTable tbody').empty();
      data.forEach(t => {
        tbody.append(`<tr><td>${t.firstName}</td><td>${t.lastName}</td><td>${t.phoneNumber}</td><td>
          <button class="edit-btn" data-id="${t.id}">Edit</button>
          <button class="del-btn" data-id="${t.id}">Delete</button>
        </td></tr>`);
      });
    });
  }

  function openModal(edit=false, item={}) {
    $('#modalTitle').text(edit ? 'Edit Teacher' : 'Add Teacher');
    $('#teacherFirstName').val(item.firstName || '');
    $('#teacherLastName').val(item.lastName || '');
    $('#teacherPhone').val(item.phoneNumber || '');
    $('#teacherModal').removeClass('hidden');
  }

  function closeModal() {
    editingId = null;
    $('#teacherModal').addClass('hidden');
  }

  $('#btnAddTeacher').click(() => openModal());
  $('#closeModal').click(closeModal);

  $('#saveTeacher').click(() => {
    const payload = JSON.stringify({
      firstName: $('#teacherFirstName').val(),
      lastName: $('#teacherLastName').val(),
      phoneNumber: $('#teacherPhone').val()
    });
    if (editingId) {
      $.ajax({ url: API + '/teachers/' + editingId, method: 'PUT', data: payload, success() { closeModal(); loadTeachers(); } });
    } else {
      $.post({ url: API + '/teachers', data: payload, success() { closeModal(); loadTeachers(); } });
    }
  });

  $(document).on('click', '.edit-btn', function() {
    editingId = $(this).data('id');
    $.get(API + '/teachers/' + editingId, t => openModal(true, t));
  });

  $(document).on('click', '.del-btn', function() {
    if (!confirm('Delete this teacher?')) return;
    $.ajax({ url: API + '/teachers/' + $(this).data('id'), method: 'DELETE', success() { loadTeachers(); } });
  });

  // init
  loadTeachers();
});