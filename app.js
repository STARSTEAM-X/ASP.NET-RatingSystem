const API_BASE = 'http://localhost:5238'; // เปลี่ยนตาม backend ASP.NET ของคุณ

function setToken(t) { localStorage.setItem('jwt_token', t); }
function getToken() { return localStorage.getItem('jwt_token'); }
function clearToken() { localStorage.removeItem('jwt_token'); }

async function apiFetch(path, opts = {}) {
    opts.headers = opts.headers || {};
    opts.headers['Content-Type'] = 'application/json';
    const token = getToken();
    if (token) opts.headers['Authorization'] = 'Bearer ' + token;
    const res = await fetch(API_BASE + path, opts);
    if (res.status === 401) { clearToken(); window.location = 'login.html'; }
    return res;
}

// --- Register page
const formReg = document.getElementById('form-register');
if (formReg) {
    formReg.addEventListener('submit', async e => {
        e.preventDefault();
        const msg = document.getElementById('register-msg');
        msg.textContent = "กำลังสมัคร...";
        const body = {
            username: formReg.username.value,
            email: formReg.email.value,
            password: formReg.password.value
        };
        try {
            const res = await fetch(API_BASE + '/api/auth/register', {
                method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
            });
            const data = await res.json();
            if (res.ok) { msg.textContent = "สมัครสำเร็จ! ไปหน้า Login"; }
            else msg.textContent = data.message || "สมัครไม่สำเร็จ";
        } catch (err) { msg.textContent = "Error"; }
    });
}

// --- Login page
const formLogin = document.getElementById('form-login');
if (formLogin) {
    formLogin.addEventListener('submit', async e => {
        e.preventDefault();
        const msg = document.getElementById('login-msg');
        msg.textContent = "กำลังล็อกอิน...";
        const body = { username: formLogin.username.value, password: formLogin.password.value };
        try {
            const res = await fetch(API_BASE + '/api/auth/login', {
                method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
            });
            const data = await res.json();
            if (res.ok && data.token) {
                setToken(data.token);
                window.location = "profile.html";
            } else msg.textContent = data.message || "ล็อกอินไม่สำเร็จ";
        } catch (err) { msg.textContent = "Error"; }
    });
}

// --- Profile page
const btnRef = document.getElementById('btn-refresh');
const btnOut = document.getElementById('btn-logout');
if (btnRef && btnOut) {
    async function loadProfile() {
        const msg = document.getElementById('profile-msg');
        msg.textContent = "กำลังโหลด...";
        try {
            const res = await apiFetch('/api/auth/me');
            const data = await res.json();
            if (res.ok) {
                document.getElementById('p-username').textContent = data.username;
                document.getElementById('p-email').textContent = data.email;
                msg.textContent = "";
            } else msg.textContent = data.message || "โหลดไม่สำเร็จ";
        } catch (err) { msg.textContent = "Error"; }
    }
    btnRef.addEventListener('click', loadProfile);
    btnOut.addEventListener('click', () => { clearToken(); window.location = "login.html"; });
    // auto load
    if (getToken()) { loadProfile(); } else { window.location = "login.html"; }
}


// --- Rating page
function paintStars(starsEl, score) {
    starsEl.querySelectorAll('span').forEach(s => {
        const v = parseInt(s.dataset.v, 10);
        s.classList.toggle('on', v <= score);
    });
}

async function loadMyUserRating(toUserId, starsEl) {
    const res = await apiFetch(`/api/userrating/me/${toUserId}`);
    if (!res.ok) return;
    const data = await res.json();
    paintStars(starsEl, data.score || 0);
}

async function loadUserAverage(toUserId, avgEl) {
    const res = await apiFetch(`/api/userrating/avg/${toUserId}`);
    if (!res.ok) return;
    const data = await res.json();
    avgEl.textContent = `คะแนนเฉลี่ย: ${data.average.toFixed(1)} (${data.count} คนโหวต)`;
}

async function postUserRating(toUserId, score, starsEl, avgEl) {
    const res = await apiFetch('/api/userrating', {
        method: 'POST',
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ toUserId, score })
    });
    if (!res.ok) {
        console.error("โหวตไม่สำเร็จ", await res.text());
        return;
    }
    paintStars(starsEl, score);
    loadUserAverage(toUserId, avgEl);
}

function initUserRatings() {
    document.querySelectorAll('.stars').forEach(starsEl => {
        const toUserId = parseInt(starsEl.dataset.touserid, 10);
        const avgEl = document.querySelector(`.avg[data-touserid="${toUserId}"]`);
        if (toUserId) {
            loadMyUserRating(toUserId, starsEl);
            loadUserAverage(toUserId, avgEl);
            starsEl.querySelectorAll('span').forEach(s => {
                s.addEventListener('click', () => {
                    const score = parseInt(s.dataset.v, 10);
                    postUserRating(toUserId, score, starsEl, avgEl);
                });
            });
        }
    });
}

async function loadMyOwnRating() {
    const res = await apiFetch('/api/auth/me');
    if (!res.ok) return;
    const me = await res.json();
    const myUserId = me.id;

    const resAvg = await apiFetch(`/api/userrating/avg/${myUserId}`);
    if (!resAvg.ok) return;
    const avg = await resAvg.json();

    document.getElementById('my-avg').textContent =
        `คะแนนเฉลี่ย: ${avg.average.toFixed(1)} (${avg.count} คนโหวต)`;
    paintStars(document.getElementById('my-rating'), Math.round(avg.average));
}

document.addEventListener('DOMContentLoaded', () => {
    if (document.querySelector('.stars[data-touserid]')) initUserRatings();
    if (document.getElementById('my-rating')) loadMyOwnRating();
});
// --- End of file