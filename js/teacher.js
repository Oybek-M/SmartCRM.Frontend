// js/teacher.js
$(function () {
  const API_BASE = window.API_BASE || "http://109.199.108.248:6001/api";
  const token = localStorage.getItem("jwtToken");
  if (!token) return window.location.href = "./index.html";

  function parseJwt(t) {
    try { return JSON.parse(atob(t.split(".")[1])); } catch { return {}; }
  }
  $("#userName")?.text(parseJwt(token).username || "User");

  function showModal(msg, onYes, onNo) {
    $("#modalMessage").text(msg);
    $("#globalModal").removeClass("hidden");
    $("#modalConfirm").off("click").on("click", () => {
      $("#globalModal").addClass("hidden");
      onYes && onYes();
    });
    $("#modalCancel").off("click").on("click", () => {
      $("#globalModal").addClass("hidden");
      onNo && onNo();
    });
  }

  $('#themeToggle').on('click', () => {
    const isDark = !$('body').hasClass('dark-mode');
    $('body').toggleClass('dark-mode', isDark);
    $('#themeToggle').text(isDark ? '☀️' : '🌙');
    localStorage.setItem('darkMode', isDark);
  });

  // Sidebar toggle on click
  $('#sidebarToggle').off('click').on('click', () => {
    $('.sidebar').toggleClass('open');
    $('.main-content').toggleClass('shifted');
    $('#sidebarToggle').toggleClass('lisghtColor');
  });

  // Ensure correct state on window resize
  $(window).on('resize', () => {
    if (window.innerWidth >= 993) {
      // Remove mobile classes when switching back to desktop width
      $('.sidebar').removeClass('open');
      $('.main-content').removeClass('shifted');
      $('#sidebarToggle').removeClass('lisghtColor');
    }
  });


  // Load list
  function loadTeachers() {
    $.get(`${API_BASE}/teachers`, {},
      function (res) {
        const arr = Array.isArray(res.$values) ? res.$values : [];
        const $body = $("#teachersTable tbody").empty();
        arr.forEach(t => {
          $body.append(`
            <tr data-id="${t.id}">
              <td>${t.firstName}</td>
              <td>${t.lastName}</td>
              <td>${t.phoneNumber}</td>
              <td>
                <button class="view-btn">👁️</button>
                <button class="edit-btn">✏️</button>
                <button class="del-btn">🗑️</button>
              </td>
            </tr>
          `);
        });
      }
    );
  }

  // Add / Edit
  let editingId = null;
  $("#btnAddTeacher").on("click", () => {
    editingId = null;
    $("#teacherFormTitle").text("Yangi o‘qituvchi");
    $("#teacherForm")[0].reset();
    $("#teacherFormModal").removeClass("hidden");
  });
  $("#teacherFormCancel").click(() => $("#teacherFormModal").addClass("hidden"));

  $("#teacherForm").submit(function (e) {
    e.preventDefault();
    const payload = {
      firstName: $("#tfFirstName").val(),
      lastName: $("#tfLastName").val(),
      phoneNumber: $("#tfPhoneNumber").val()
    };
    const url = editingId
      ? `${API_BASE}/teachers/${editingId}`
      : `${API_BASE}/teachers`;
    const method = editingId ? "PUT" : "POST";
    showModal(
      editingId ? "O‘qituvchi ma’lumotini yangilaysizmi?" : "Yangi o‘qituvchi qo‘shasizmi?",
      () => {
        $.ajax({
          url, method,
          headers: { Authorization: `Bearer ${token}` },
          contentType: "application/json",
          data: JSON.stringify(payload),
          success() {
            $("#teacherFormModal").addClass("hidden");
            loadTeachers();
          }
        });
      },
      null
    );
  });

  // View
  $("#teachersTable").on("click", ".view-btn", function () {
    const id = $(this).closest("tr").data("id");
    $.get(`${API_BASE}/teachers/${id}`, function (t) {
      $("#viewName").text(`${t.firstName} ${t.lastName}`);
      $("#viewPhone").text(t.phoneNumber);
      const groups = Array.isArray(t.groups?.$values) ? t.groups.$values : [];
      const $ul = $("#viewGroupsList").empty();
      groups.forEach(g => $ul.append(`<li>${g.name}</li>`));
      $("#teacherViewModal").removeClass("hidden");
    });
  });
  $("#teacherViewClose").click(() => $("#teacherViewModal").addClass("hidden"));

  // Edit
  $("#teachersTable").on("click", ".edit-btn", function () {
    editingId = $(this).closest("tr").data("id");
    $.get(`${API_BASE}/teachers/${editingId}`, function (t) {
      $("#teacherFormTitle").text("O‘qituvchini tahrirlash");
      $("#tfFirstName").val(t.firstName);
      $("#tfLastName").val(t.lastName);
      $("#tfPhoneNumber").val(t.phoneNumber);
      $("#teacherFormModal").removeClass("hidden");
    });
  });

  // Delete
  $("#teachersTable").on("click", ".del-btn", function () {
    const id = $(this).closest("tr").data("id");
    showModal(
      "Haqiqatdan ham o‘qituvchini o‘chirasizmi?",
      () => {
        $.ajax({
          url: `${API_BASE}/teachers/${id}`,
          method: "DELETE",
          headers: { Authorization: `Bearer ${token}` },
          success() { loadTeachers(); }
        });
      },
      null
    );
  });

  // Initial load
  loadTeachers();
});
