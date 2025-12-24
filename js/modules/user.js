async function initUserData() {
console.log("🔍 initUserData function called");

if (window.Telegram && Telegram.WebApp) {
console.log("✅ Telegram WebApp detected");

const tg = Telegram.WebApp;

tg.ready();
tg.expand();

// Настройки полноэкранного режима
tg.setHeaderColor('#000000');
tg.setBackgroundColor('#000000');

if (tg.MainButton) {
tg.MainButton.hide();
}

const user = tg.initDataUnsafe?.user;

if (user) {
console.log("👤 User found:", user);

const telegramId = user.id.toString();
const username = user.first_name || user.username || 'Пират';

const usernameEl = document.getElementById('username');
const profileUsernameEl = document.getElementById('profile-username');
const profileNumberEl = document.getElementById('profile-number');
const joinDateEl = document.getElementById('join-date');

if (usernameEl) usernameEl.textContent = username;
if (profileUsernameEl) profileUsernameEl.textContent = username;
if (profileNumberEl) profileNumberEl.textContent = String(telegramId).slice(-4);
if (joinDateEl) joinDateEl.textContent = new Date().toLocaleDateString('ru-RU');


const avatarUrl = user.photo_url;
const avatarElement = document.getElementById('avatar');
const profileAvatarElement = document.getElementById('profile-avatar-img');

if (avatarElement && profileAvatarElement) {
if (avatarUrl) {
avatarElement.style.backgroundImage = `url(${avatarUrl})`;
profileAvatarElement.style.backgroundImage = `url(${avatarUrl})`;
} else {
const defaultAvatarColor = `hsl(${Math.floor(Math.random() * 360)}, 70%, 50%)`;
const firstLetter = username.charAt(0).toUpperCase();

avatarElement.innerHTML = `
<svg width="140" height="140" viewBox="0 0 140 140">
<circle cx="70" cy="70" r="70" fill="${defaultAvatarColor}"/>
<text x="70" y="80" font-size="60" fill="white" text-anchor="middle" dominant-baseline="middle">
${firstLetter}
</text>
</svg>`;

profileAvatarElement.innerHTML = `
<svg width="60" height="60" viewBox="0 0 60 60">
<circle cx="30" cy="30" r="30" fill="${defaultAvatarColor}"/>
<text x="30" y="35" font-size="30" fill="white" text-anchor="middle" dominant-baseline="middle">
${firstLetter}
</text>
</svg>`;
}
}

if (tg.BackButton) {
tg.BackButton.show();
tg.BackButton.onClick(handleBackButton);
}


await saveUserToBackend(user);


await loadBalanceFromBackend(telegramId);
await loadCartFromBackend(telegramId);
await loadProductsData();

} else {
console.log("❌ No user data available");
}

} else {
console.log("❌ Not in Telegram WebApp");
}
}
