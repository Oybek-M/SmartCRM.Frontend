// js/groups.js
$(function() {
  const API = 'https://api.smartcrm.uz/api';

  let editingId = null;

  // Modal management
  function openModal(edit = false, data = {}) {
    $('#modalTitle').text(edit ? 'Edit Group' : 'Add Group');
    $('#groupName').val(data.name || '');
    $('#groupTeacher').val(data.teacherId || '');
    $('#groupModal').removeClass('hidden');
  }
  function closeModal() {
    editingId = null;
    $('#groupModal').addClass('hidden');
  }

  // Fetch teachers for dropdown
  function loadTeachers() {
    $.get(API + '/teachers', teachers => {
      const sel = $('#groupTeacher').empty().append('<option value="">Select</option>');
      teachers.forEach(t => sel.append(`<option value="${t.id}">${t.firstName} ${t.lastName}</option>`));
    });
  }

  // Render groups table
  function loadGroups() {
    $.get(API + '/groups', groups => {
      const tbody = $('#groupsTable tbody').empty();
      groups.forEach(g => {
        tbody.append(`
          <tr>
            <td>${g.name}</td>
            <td>${g.teacher.firstName} ${g.teacher.lastName}</td>
            <td>
              <button class="edit-btn" data-id="${g.id}">Edit</button>
              <button class="del-btn"  data-id="${g.id}">Delete</button>
            </td>
          </tr>`);
      });
    });
  }

  // Save (create or update)
  $('#saveGroup').on('click', () => {
    const payload = JSON.stringify({
      name: $('#groupName').val(),
      teacherId: $('#groupTeacher').val()
    });
    if (editingId) {
      $.ajax({
        url: API + '/groups/' + editingId,
        method: 'PUT',
        data: payload,
        success() { closeModal(); loadGroups(); }
      });
    } else {
      $.post({
        url: API + '/groups',
        data: payload,
        success() { closeModal(); loadGroups(); }
      });
    }
  });

  // Add / Edit / Delete handlers
  $('#btnAddGroup').on('click', () => { loadTeachers(); openModal(); });
  $(document).on('click', '.edit-btn', function() {
    const id = $(this).data('id');
    loadTeachers();
    $.get(API + '/groups/' + id, g => {
      editingId = id;
      openModal(true, { name: g.name, teacherId: g.teacherId });
    });
  });
  $(document).on('click', '.del-btn', function() {
    if (!confirm('Delete this group?')) return;
    $.ajax({ url: API + '/groups/' + $(this).data('id'), method: 'DELETE',
      success() { loadGroups(); }
    });
  });

  $('#closeModal').on('click', closeModal);

  // Init
  loadGroups();
});
