// js/admins.js
$(function () {
  const API_BASE = window.API_BASE || "http://109.199.108.248:6001/api";
  const token = localStorage.getItem("jwtToken");
  if (!token) return window.location.href = "../index.html";

  /* ——— HELPERS ——— */
  function parseJwt(t) {
    try { return JSON.parse(atob(t.split(".")[1])); }
    catch { return {}; }
  }
  function showConfirm(msg, onYes, onNo) {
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
  function applyDark(on) {
    $("body").toggleClass("dark-mode", on);
    $("#themeToggle").text(on ? "☀️" : "🌙");
  }
  function initSidebar() {
    $("#sidebarToggle").on("click", () => {
      $(".sidebar").toggleClass("open");
      $(".main-content").toggleClass("shifted");
      $("#sidebarToggle").toggleClass("lightColor");
    });
    $(window).on("resize", () => {
      if (window.innerWidth >= 993) {
        $(".sidebar, .main-content").removeClass("open shifted");
        $("#sidebarToggle").removeClass("lightColor");
      }
    });
  }

  /* ——— UI INIT ——— */
  const me = parseJwt(token);
  $("#userName").text(me.username || "User");
  const darkStored = localStorage.getItem("darkMode") === "true";
  applyDark(darkStored);
  $("#themeToggle").on("click", () => {
    const now = !$("body").hasClass("dark-mode");
    applyDark(now);
    localStorage.setItem("darkMode", now);
  });
  $("#btnLogout").off("click").on("click", () => {
    showConfirm("Chiqishni tasdiqlaysizmi?",
      () => { localStorage.removeItem("jwtToken"); window.location.href = "../index.html"; },
      null
    );
  });
  initSidebar();

  /* ——— ROLE CHECK (Xavfli Amallar faqat SuperAdmin uchun) ——— */
  $.ajax({
    url: `${API_BASE}/users/role`,
    method: "GET",
    headers: { Authorization: `Bearer ${token}` },
    success(res) {
      const role = res?.role || res;
      const isSuper = String(role).toLowerCase() === "superadministrator";
      $("#adminToolsCard").toggleClass("hidden", !isSuper);
    },
    error() {
      $("#adminToolsCard").addClass("hidden");
    }
  });

  /* ——— STATE ——— */
  let admins = [], editId = null;

  /* ——— LOAD ADMINS ——— */
  function loadAdmins() {
    $.ajax({
      url: `${API_BASE}/users/admins`,
      method: "GET",
      headers: { Authorization: `Bearer ${token}` },
      success(data) {
        const arr = Array.isArray(data.$values) ? data.$values : [];
        admins = arr.map(a => ({
          id: a.id,
          username: a.username,
          isActive: a.isActive
        }));
        renderTable(admins);
      },
      error() {
        showConfirm("Adminlar ro‘yxatini olishda xatolik.", null, null);
      }
    });
  }
  function renderTable(list) {
    const $b = $("#adminsTable tbody").empty();
    list.forEach(a => {
      $b.append(`
        <tr data-id="${a.id}">
          <td>${a.username}</td>
          <td>${a.isActive ? 'Faol' : 'Faol emas'}</td>
          <td>
            <button class="actBtn edit-btn">✏️</button>
            <button class="actBtn del-btn">🗑️</button>
          </td>
        </tr>`);
    });
  }

  /* ——— SEARCH ——— */
  $("#adminSearch").on("input", function () {
    const q = $(this).val().toLowerCase().trim();
    renderTable(admins.filter(a => a.username.toLowerCase().includes(q)));
  });

  /* ——— CREATE ADMIN ——— */
  $("#btnAddAdmin").on("click", () => {
    editId = null;
    $("#adminForm")[0].reset();
    $("#adminFormTitle").text("Yangi admin");
    $("#adminFormModal").removeClass("hidden");
  });
  $("#adminFormCancel").on("click", () =>
    $("#adminFormModal").addClass("hidden")
  );
  $("#adminForm").on("submit", function (e) {
    e.preventDefault();
    const payload = {
      username: $("#adminUsername").val(),
      password: $("#adminPassword").val()
    };
    $("#adminFormModal").addClass("hidden");
    showConfirm("Yangi admin saqlansinmi?", () => {
      $.ajax({
        url: `${API_BASE}/auth/register/admin`,
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        contentType: "application/json",
        data: JSON.stringify(payload),
        success() { loadAdmins(); },
        error(xhr) {
          const msg = xhr.responseJSON?.Message || "Xatolik yuz berdi";
          showConfirm(msg, () => $("#adminFormModal").removeClass("hidden"), null);
        }
      });
    }, null);
  });

  /* ——— EDIT ADMIN ——— */
  $("#adminsTable").on("click", ".edit-btn", function () {
    editId = $(this).closest("tr").data("id");
    $("#editAdminForm")[0].reset();
    $("#adminFormTitle").text("Adminni tahrirlash");
    $.ajax({
      url: `${API_BASE}/users/${editId}`,
      method: "GET",
      headers: { Authorization: `Bearer ${token}` },
      success(admin) {
        $("#editUsername").val(admin.username);
        $("#editAdminModal").removeClass("hidden");
      },
      error() {
        showConfirm("Admin ma'lumotini yuklashda xatolik.", null, null);
      }
    });
  });
  $("#editAdminCancel").on("click", () =>
    $("#editAdminModal").addClass("hidden")
  );
  $("#editAdminForm").on("submit", function (e) {
    e.preventDefault();
    const payload = { username: $("#editUsername").val() };
    $("#editAdminModal").addClass("hidden");
    showConfirm("O‘zgartirishlarni saqlaysizmi?", () => {
      $.ajax({
        url: `${API_BASE}/users/${editId}`,
        method: "PUT",
        headers: { Authorization: `Bearer ${token}` },
        contentType: "application/json",
        data: JSON.stringify(payload),
        success() { loadAdmins(); },
        error(xhr) {
          const msg = xhr.responseJSON?.Message || "Xatolik yuz berdi";
          showConfirm(msg, () => $("#editAdminModal").removeClass("hidden"), null);
        }
      });
    }, () => $("#editAdminModal").removeClass("hidden"));
  });

  /* ——— DELETE ADMIN ——— */
  $("#adminsTable").on("click", ".del-btn", function () {
    const id = $(this).closest("tr").data("id");
    showConfirm("Adminni o‘chirasizmi?", () => {
      $.ajax({
        url: `${API_BASE}/users/${id}`,
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
        success() { loadAdmins(); },
        error(xhr) {
          const msg = xhr.responseJSON?.Message || "Xatolik yuz berdi";
          showConfirm(msg, null, null);
        }
      });
    }, null);
  });

  /* ——— ADMIN TOOLS: Reset Monthly Status ——— */
  $("#btnResetMonthly").on("click", () => {
    const msg = "DIQQAT! Bu amal BARCHA \"to'langan\" o'quvchilarni \"to'lanmagan\" holatiga qaytaradi. To'lovlar tarixiga tegmaydi. Bu amalni ORQAGA QAYTARIB BO'LMAYDI. Davom etishni xohlaysizmi?";
    showConfirm(msg, () => {
      $.ajax({
        url: `${API_BASE}/payments/reset-monthly-status`,
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        contentType: "application/json",
        data: JSON.stringify({}),
        success(res) {
          const studentsReset = res.studentsReset ?? res.StudentsReset ?? 0;
          showConfirm(`Natija: ${studentsReset} ta o'quvchi holati "to'lanmagan"ga qaytarildi.`, null, null);
        },
        error(xhr) {
          const errMsg = xhr.responseJSON?.message || xhr.responseJSON?.Message || "Xatolik yuz berdi";
          showConfirm(`Xatolik: ${errMsg}`, null, null);
        }
      });
    }, null);
  });

  /* ——— ADMIN TOOLS: Date Range Validation and Button Toggle ——— */
  function validateDateRange() {
    const startDate = $("#deleteStartDate").val();
    const endDate = $("#deleteEndDate").val();
    const $error = $("#dateRangeError");
    const $btn = $("#btnDeleteByDateRange");

    $error.text("");

    if (!startDate || !endDate) {
      $btn.prop("disabled", true);
      return;
    }

    if (startDate > endDate) {
      $error.text("Boshlanish sanasi tugatish sanasidan keyin bo'lishi mumkin emas");
      $btn.prop("disabled", true);
      return;
    }

    $btn.prop("disabled", false);
  }

  $("#deleteStartDate").on("change", validateDateRange);
  $("#deleteEndDate").on("change", validateDateRange);

  /* ——— ADMIN TOOLS: Delete Payments by Date Range ——— */
  $("#btnDeleteByDateRange").on("click", () => {
    const startDate = $("#deleteStartDate").val();
    const endDate = $("#deleteEndDate").val();

    const msg = `Tanlangan sana oralig'idagi (${startDate} dan ${endDate} gacha) barcha to'lov yozuvlari butunlay o'chiriladi. Bu amalni ORQAGA QAYTARIB BO'LMAYDI. Davom etasizmi?`;
    showConfirm(msg, () => {
      $.ajax({
        url: `${API_BASE}/payments/by-date-range?startDate=${startDate}&endDate=${endDate}`,
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
        success(res) {
          const paymentsDeleted = res.paymentsDeleted ?? res.PaymentsDeleted ?? 0;
          showConfirm(`Natija: ${paymentsDeleted} ta to'lov yozuvi o'chirildi.`, () => {
            $("#deleteStartDate").val("");
            $("#deleteEndDate").val("");
            validateDateRange();
          }, null);
        },
        error(xhr) {
          const errMsg = xhr.responseJSON?.message || xhr.responseJSON?.Message || "Xatolik yuz berdi";
          showConfirm(`Xatolik: ${errMsg}`, null, null);
        }
      });
    }, null);
  });

  /* ——— INITIAL LOAD ——— */
  loadAdmins();
});
