// BLOODLINK - Main Logic
var currentUser = null;
var users = [];

// Load saved users or create sample data on page load
window.onload = function () {
  var saved = localStorage.getItem('bloodlink_users');
  users = saved ? JSON.parse(saved) : sampleUsers;
  if (!saved) saveUsers();
};

// Save users to browser storage
function saveUsers() { localStorage.setItem('bloodlink_users', JSON.stringify(users)); }

// Toggle Login / Register forms
function showAuthForm(type) {
  document.getElementById('login-form').className = (type === 'login') ? '' : 'hidden';
  document.getElementById('register-form').className = (type === 'login') ? 'hidden' : '';
  document.getElementById('tab-login').className = 'auth-tab' + (type === 'login' ? ' active' : '');
  document.getElementById('tab-register').className = 'auth-tab' + (type !== 'login' ? ' active' : '');
}

// Register new user
function handleRegister(event) {
  event.preventDefault();
  users.push({
    name: document.getElementById('reg-name').value,
    age: parseInt(document.getElementById('reg-age').value),
    bg: document.getElementById('reg-bg').value,
    city: document.getElementById('reg-city').value,
    role: document.getElementById('reg-role').value,
    phone: document.getElementById('reg-phone').value,
    email: document.getElementById('reg-email').value,
    score: 0, isEligible: false, hasReport: false, reportStatus: "Not Submitted"
  });
  saveUsers();
  alert("Registration Successful! Please login.");
  showAuthForm('login');
}

// Login
function handleLogin(event) {
  event.preventDefault();
  var name = document.getElementById('login-name').value;
  var phone = document.getElementById('login-phone').value;
  var user = users.find(function (u) { return u.name === name && u.phone === phone; });
  if (user) {
    currentUser = user;
    localStorage.setItem('bloodlink_current_user', JSON.stringify(user));
    showMainApp();
  } else {
    alert("Invalid Name or Phone Number.");
  }
}

// Logout
function logout() {
  currentUser = null;
  localStorage.removeItem('bloodlink_current_user');
  document.getElementById('main-app').classList.add('hidden');
  document.getElementById('auth-screen').classList.remove('hidden');
}

// Show main app
function showMainApp() {
  document.getElementById('auth-screen').classList.add('hidden');
  document.getElementById('main-app').classList.remove('hidden');
  navigate('home');
}

// Navigate between tabs
function navigate(pageId) {
  var pages = document.querySelectorAll('.page');
  var btns = document.querySelectorAll('.nav-btn');
  for (var i = 0; i < pages.length; i++) pages[i].classList.add('hidden');
  for (var i = 0; i < btns.length; i++) btns[i].classList.remove('active');
  document.getElementById('page-' + pageId).classList.remove('hidden');
  var btn = document.getElementById('nav-' + pageId);
  if (btn) btn.classList.add('active');
  document.querySelector('.nav-links').classList.remove('active');
  if (pageId === 'community') renderCommunity();
  if (pageId === 'eligibility') loadVerificationData();
}

// Mobile menu toggle
function toggleMenu() { document.querySelector('.nav-links').classList.toggle('active'); }

// Show community members with filters
function renderCommunity() {
  var role = document.getElementById('filter-role').value;
  var bg = document.getElementById('filter-bg').value;
  var city = document.getElementById('filter-city').value.toLowerCase();
  var list = document.getElementById('community-list');
  list.innerHTML = '';
  for (var i = 0; i < users.length; i++) {
    var u = users[i];
    if ((role === 'All' || u.role === role) && (bg === 'All' || u.bg === bg) && (!city || u.city.toLowerCase().includes(city))) {
      var badge = u.isEligible ? '<span class="badge status-approved">Eligible</span>' : '<span class="badge status-rejected">Not Eligible</span>';
      list.innerHTML += '<div class="card user-card"><h3><button class="link-name" onclick="showUserDetails(' + i + ')">' + u.name + '</button></h3>'
        + '<p><span class="badge badge-' + u.role.toLowerCase() + '">' + u.role + '</span> <span class="badge badge-blood">' + u.bg + '</span></p>'
        + '<p class="text-muted">📍 ' + u.city + '</p><p class="text-muted">Status: ' + badge + '</p></div>';
    }
  }
  if (list.innerHTML === '') list.innerHTML = '<p class="text-muted">No users found.</p>';
}

// Load saved score
function loadVerificationData() {
  if (currentUser) {
    document.getElementById('verify-age').value = currentUser.age || '';
    updateScoreUI(currentUser.score);
  }
}

// Calculate eligibility score (50 or 100 only)
function calculateScore() {
  var age = parseInt(document.getElementById('verify-age').value);
  var weight = parseInt(document.getElementById('verify-weight').value);
  if (!age || !weight) { alert("Please enter both age and weight!"); return; }
  var score = 0;
  if (age >= 18) score += 50;
  if (weight >= 50) score += 50;
  score = (score >= 75) ? 100 : 50;
  currentUser.score = score;
  currentUser.age = age;
  currentUser.isEligible = (score === 100);
  var idx = users.findIndex(function (u) { return u.name === currentUser.name; });
  if (idx !== -1) users[idx] = currentUser;
  saveUsers();
  updateScoreUI(score);
}

// Update score display
function updateScoreUI(score) {
  document.getElementById('score-value').innerText = score;
  document.getElementById('score-progress').style.width = score + '%';
  var el = document.getElementById('score-status');
  el.className = 'status-badge';
  if (score >= 80) { el.innerText = "Approved Donor ✅"; el.classList.add('status-approved'); }
  else if (score >= 50) { el.innerText = "Pending ⏳"; el.classList.add('status-pending'); document.getElementById('score-progress').style.backgroundColor = "#ffc107"; }
  else { el.innerText = "Not Eligible ❌"; el.classList.add('status-rejected'); document.getElementById('score-progress').style.backgroundColor = "#dc3545"; }
}

// Show compatible blood groups
function checkCompatibility() {
  var bg = document.getElementById('compat-recipient-bg').value;
  if (!bg) return;
  var donors = compatibilityRules[bg];
  var html = '<p>A person with <b>' + bg + '</b> blood can receive from:</p><div style="margin-top:10px;">';
  for (var i = 0; i < donors.length; i++) html += '<span class="badge badge-blood">' + donors[i] + '</span> ';
  document.getElementById('compat-result').innerHTML = html + '</div>';
}

// Find top 3 matching donors
function runSmartMatch() {
  var reqBg = document.getElementById('smart-bg').value;
  var city = document.getElementById('smart-city').value.toLowerCase();
  var div = document.getElementById('smart-match-results');
  if (!reqBg) { alert("Please select blood group!"); return; }
  var compatible = compatibilityRules[reqBg];
  var matches = [];
  for (var i = 0; i < users.length; i++) {
    var u = users[i];
    if (u.role === 'Donor' && compatible.includes(u.bg)) {
      var s = 0;
      if (u.isEligible) s += 50;
      if (city && u.city.toLowerCase() === city) s += 30;
      if (u.bg === reqBg) s += 20;
      matches.push({ donor: u, score: s });
    }
  }
  matches.sort(function (a, b) { return b.score - a.score; });
  var top3 = matches.slice(0, 3);
  div.innerHTML = '';
  if (top3.length === 0) { div.innerHTML = '<p class="text-muted">No compatible donors found.</p>'; return; }
  for (var i = 0; i < top3.length; i++) {
    var m = top3[i];
    div.innerHTML += '<div class="card user-card" style="border-left:5px solid #28a745;">'
      + '<h4 style="color:#28a745;">' + (m.score >= 80 ? "⭐ Top Match!" : "Secondary Match") + '</h4>'
      + '<h3>' + m.donor.name + '</h3>'
      + '<p><span class="badge badge-blood">' + m.donor.bg + '</span> <span class="badge status-approved">Eligible</span></p>'
      + '<p class="text-muted">📍 ' + m.donor.city + ' | Score: ' + m.score + '/100</p></div>';
  }
}
