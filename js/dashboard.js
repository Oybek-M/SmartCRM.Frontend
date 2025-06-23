// js/dashboard.js
$(function () {
  const API_BASE = window.API_BASE || "http://109.199.108.248:6001/api";
  const token = localStorage.getItem("jwtToken");
  if (!token) {
    window.location.href = "./index.html";
    return;
  }

  // Parse JWT just to get username
  function parseJwt(token) {
    try {
      return JSON.parse(atob(token.split(".")[1]));
    } catch {
      return {};
    }
  }
  const { username } = parseJwt(token);
  $("#userName").text(username || "User");

  // Dark Mode
  function applyDarkMode(on) {
    $("body").toggleClass("dark-mode", on);
    $("#themeToggle").text(on ? "☀️" : "🌙");
  }
  const darkStored = localStorage.getItem("darkMode") === "true";
  applyDarkMode(darkStored);
  $("#themeToggle").on("click", () => {
    const now = !$("body").hasClass("dark-mode");
    applyDarkMode(now);
    localStorage.setItem("darkMode", now);
  });

  // Sidebar toggle
  $("#sidebarToggle").on("click", () => {
    $(".sidebar").toggleClass("open");
    $("#sidebarToggle").toggleClass("lisghtColor");
    $(".main-content").toggleClass("shifted");
  });

  // Modal
  function showModal(msg, onYes, onNo) {
    $("#modalMessage").text(msg);
    $("#globalModal").removeClass("hidden");
    $("#modalConfirm").off("click").on("click", () => {
      $("#globalModal").addClass("hidden");
      if (onYes) onYes();
    });
    $("#modalCancel").off("click").on("click", () => {
      $("#globalModal").addClass("hidden");
      if (onNo) onNo();
    });
  }

  // Logout with confirmation
  $("#btnLogout").off("click").on("click", () => {
    showModal(
      "Haqiqatdan ham chiqmoqchimisiz?",
      () => { // Yes
        localStorage.removeItem("jwtToken");
        window.location.href = "../index.html";
      },
      null // No-op
    );
  });

  // First: determine role via new endpoint
  let isSuper = false;
  $.ajax({
    url: `${API_BASE}/user/GetUserRole`,
    method: "GET",
    headers: { Authorization: `Bearer ${token}` },
    success(res) {
      const role = typeof res === "object" && res.role ? res.role : res;
      isSuper = String(role).toLowerCase() === "supersdministrator" || String(role) === "1";

      // Show/hide Admins card
      $("#adminsCard").toggle(isSuper);
      // Show/hide Admins link
      $('.sidebar a[href="./admins.html"]').closest("li").toggle(isSuper);

      // Now fetch and render stats
      fetchStats();
    },
    error() {
      // Could not get role: hide admin parts and still fetch stats
      isSuper = false;
      $("#adminsCard, .sidebar a[href='./admins.html']").closest("li").hide();
      fetchStats();
    }
  });

  // Fetch and render all statistics
  function fetchStats() {
    const studentsReq       = $.get(`${API_BASE}/students`);
    const groupsReq         = $.get(`${API_BASE}/groups`);
    const teachersReq       = $.get(`${API_BASE}/teachers`);
    const adminsReq         = $.get(`${API_BASE}/users/admins`);
    const paidReq           = $.get(`${API_BASE}/students/filter-by-payment-status?status=1`);
    const totalAmtReq       = $.get(`${API_BASE}/payments/total-collected-amount`);

    $.when(studentsReq, groupsReq, teachersReq, adminsReq, paidReq, totalAmtReq)
      .done((studR, grpR, teachR, admR, paidR, totalR) => {
        // Students
        const studentsArr = Array.isArray(studR[0].$values) ? studR[0].$values : [];
        const totalStudents = studentsArr.length;
        $("#studentsCount, #studentsCountDup").text(totalStudents);

        // Groups
        const groupsArr = Array.isArray(grpR[0].$values) ? grpR[0].$values : [];
        $("#groupsCount").text(groupsArr.length);

        // Teachers
        const teachersArr = Array.isArray(teachR[0].$values) ? teachR[0].$values : [];
        $("#teachersCount").text(teachersArr.length);

        // Admins (only count, card already toggled by role)
        const adminsArr = Array.isArray(admR[0].$values) ? admR[0].$values : [];
        $("#adminsCount").text(adminsArr.length);

        // Paid students
        const paidBody = paidR[0];
        const paidCount = typeof paidBody.count === "number"
          ? paidBody.count
          : Array.isArray(paidBody.students?.$values)
            ? paidBody.students.$values.length
            : 0;
        $("#paidCount").text(paidCount);
        const paidPercent = totalStudents
          ? Math.round((paidCount / totalStudents) * 100)
          : 0;
        $("#paidPercent").text(paidPercent);

        // Total collected amount
        const totalAmount = totalR[0]?.totalAmount ?? 0;
        $("#totalCollected").text(totalAmount.toFixed(2) + " UZS");
      })
      .fail(() => {
        showModal("Statistikani olishda xatolik yuz berdi.", null, null);
      });
  }
});
