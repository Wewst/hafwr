// Глобальные переменные
window.cart = window.cart || [];
window.storagePromoApplied = window.storagePromoApplied || false;
window.storageDiscount = window.storageDiscount || 0;
window.storageDeliveryCost = window.storageDeliveryCost || 0;

// Проверяем что конфигурация загружена
if (typeof BACKEND_URL === 'undefined') {
    console.error('❌ BACKEND_URL не определен! Убедитесь что config.js загружен первым.');
    // Fallback значения
    window.BACKEND_URL = window.BACKEND_URL || "https://telegram-app-18-va0x.onrender.com";
    window.API_ENDPOINTS = window.API_ENDPOINTS || {
        CART_ADD: `${window.BACKEND_URL}/cart/add`,
        CART_GET: `${window.BACKEND_URL}/cart/get`,
        CART_REMOVE: `${window.BACKEND_URL}/cart/remove`,
        CART_CLEAR: `${window.BACKEND_URL}/cart/clear`,
        USER_SAVE: `${window.BACKEND_URL}/users`,
        BALANCE_ADD: (id) => `${window.BACKEND_URL}/users/${id}/balance/add`,
        BALANCE_SUB: (id) => `${window.BACKEND_URL}/users/${id}/balance/subtract`,
        USER_BALANCE: (id) => `${window.BACKEND_URL}/users/${id}/balance`,
        ORDERS: `${window.BACKEND_URL}/orders`,
        PRODUCTS: `${window.BACKEND_URL}/products`
    };
}
// DEV_MODE из config.js делаем глобальным, иначе fallback не сработает
window.DEV_MODE = typeof DEV_MODE !== 'undefined' ? DEV_MODE : (window.DEV_MODE || false);

(function(){
  
  const SHOP_PAGES = ['#shop1Page', '#shop2Page', '#shop3Page', '#shop4Page'];
  const CATEGORY_SELECTORS = '.categories-dropdown, .category-item, .filters-compact, .filter-chip, .tabs, .tab-item';
  function isInShop(el){
    try { return SHOP_PAGES.some(sel => el && el.closest && el.closest(sel)); } catch(e){ return false; }
  }
  function isCategoryArea(el){
    try { return el && el.closest && el.closest(CATEGORY_SELECTORS); } catch(e){ return false; }
  }
  document.addEventListener('touchstart', function(e){
    try {
      const t = e.target;
      if (!isInShop(t)) return;
      if (isCategoryArea(t)) return;
      if (document.body.classList.contains('no-swipe')) {
        document.body.classList.remove('no-swipe');
        document.body.dataset._tempSwipe = '1';
      }
    } catch(err){ console.error('early-swipe-patch', err); }
  }, true);
  function restore(){
    try {
      if (document.body.dataset._tempSwipe) {
        document.body.classList.add('no-swipe');
        delete document.body.dataset._tempSwipe;
      }
    } catch(err){ console.error('early-swipe-restore', err); }
  }
  document.addEventListener('touchend', restore, true);
  document.addEventListener('touchcancel', restore, true);
})();
// Функция для парсинга initData строки
function parseInitData(initDataString) {
    if (!initDataString) return null;
    
    try {
        const params = new URLSearchParams(initDataString);
        const userParam = params.get('user');
        if (userParam) {
            return JSON.parse(decodeURIComponent(userParam));
        }
    } catch (e) {
        console.error('Ошибка парсинга initData:', e);
    }
    return null;
}

// Буфер логов для вывода на экране ошибки
window.__tgLog = window.__tgLog || [];
function logDebug(...args) {
    try {
        const entry = args.map(a => {
            if (typeof a === 'string') return a;
            try { return JSON.stringify(a); } catch { return String(a); }
        }).join(' ');
        window.__tgLog.push(entry);
        if (window.__tgLog.length > 200) window.__tgLog.shift();
        console.log(...args);
    } catch (e) {
        console.error('logDebug error', e);
    }
}

// Унифицированное получение пользователя из разных источников initData
function getTelegramUserSafe(tg) {
    if (!tg) return null;
    
    // 1) Прямо из initDataUnsafe
    if (tg.initDataUnsafe?.user?.id) {
        return tg.initDataUnsafe.user;
    }
    // Фолбэк: берем chat как идентификатор, если user отсутствует (группы/каналы)
    if (tg.initDataUnsafe?.chat?.id) {
        return { id: tg.initDataUnsafe.chat.id, first_name: tg.initDataUnsafe.chat.title || 'Чат', username: tg.initDataUnsafe.chat.username || 'chat' };
    }
    
    // 2) Парсим строку initData
    const userFromInitData = parseInitData(tg.initData);
    if (userFromInitData?.id) {
        return userFromInitData;
    }

    // 2.1) Старый формат: Telegram.WebView.initParams.tgWebAppData
    try {
        const legacyRaw = window.Telegram?.WebView?.initParams?.tgWebAppData;
        if (legacyRaw) {
            const userFromLegacy = parseInitData(legacyRaw);
            if (userFromLegacy?.id) return userFromLegacy;
        }
    } catch (e) {
        console.error('Ошибка парсинга legacy tgWebAppData:', e);
    }

    // 2.2) Иногда user лежит прямо в initParams.user
    try {
        const rawUser = window.Telegram?.WebView?.initParams?.user;
        if (rawUser) {
            if (typeof rawUser === 'string') {
                const parsed = JSON.parse(rawUser);
                if (parsed?.id) return parsed;
            } else if (rawUser.id) {
                return rawUser;
            }
        }
    } catch (e) {
        console.error('Ошибка чтения initParams.user:', e);
    }
    
    // 3) Парсим tgWebAppData из hash/query (бывает при странном расклеивании initData)
    try {
        const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
        const searchParams = new URLSearchParams(window.location.search.replace(/^\?/, ''));
        const rawData = hashParams.get('tgWebAppData') || searchParams.get('tgWebAppData');
        if (rawData) {
            const userFromUrl = parseInitData(rawData);
            if (userFromUrl?.id) return userFromUrl;
        }
    } catch (e) {
        console.error('Ошибка парсинга tgWebAppData:', e);
    }
    
    // 4) DEV_MODE: подставной пользователь для теста в браузере/пустом initData
    if (window.DEV_MODE) {
        return {
            id: 'dev-' + Date.now(),
            first_name: 'Debug',
            username: 'debug',
            is_debug: true
        };
    }

    return null;
}

// Ограничитель повторных попыток
let __tgUserRetry = 0;
const MAX_TG_USER_RETRIES = 10;

// Инициализация Telegram WebApp для полноэкранного режима (будет вызвана из initUserData)
async function initUserData() {
    logDebug("🔍 initUserData: начало инициализации", "UA:", navigator.userAgent || '');
    
    if (window.Telegram && Telegram.WebApp) {
        const tg = Telegram.WebApp;
        logDebug("✅ Telegram.WebApp обнаружен", "version:", tg.version || 'n/a');
        logDebug("📦 Telegram.WebView.initParams:", window.Telegram?.WebView?.initParams || {});
        
        tg.ready();
        const platform = tg.platform || window.Telegram?.WebView?.initParams?.tgWebAppPlatform || '';
        const isMobile = /android|iphone|ipad|ios/i.test(platform);
        if (isMobile) {
            try {
                tg.expand();
                if (typeof tg.requestFullscreen === 'function') {
                    tg.requestFullscreen();
                    logDebug("📱 requestFullscreen выполнен:", platform);
                }
                logDebug("📱 expand() выполнен для мобильной платформы:", platform);
            } catch (err) {
                logDebug("⚠️ Ошибка fullscreen:", err);
            }
        } else {
            logDebug("🖥️ expand() пропущен (desktop):", platform || 'unknown');
        }

        // Пробуем получить пользователя из всех источников
        let user = getTelegramUserSafe(tg);
        logDebug("📊 initDataUnsafe:", tg.initDataUnsafe);
        logDebug("📊 initData (строка):", tg.initData);

        // Если все еще нет пользователя, ждем немного и пробуем снова
        if (!user) {
            if (__tgUserRetry < MAX_TG_USER_RETRIES) {
                __tgUserRetry += 1;
                logDebug(`⏳ Пользователь не найден, попытка ${__tgUserRetry}/${MAX_TG_USER_RETRIES}, ждем 500ms...`);
                await new Promise(resolve => setTimeout(resolve, 500));
                return initUserData();
            } else {
                logDebug("❌ Пользователь не найден после всех попыток");
            }
        }

        if (user && user.id) {
            logDebug("✅ Пользователь найден:", user);
            __tgUserRetry = 0;
            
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
            __tgUserRetry = 0;
            logDebug("❌ Пользователь не найден. initDataUnsafe:", tg.initDataUnsafe, "initData:", tg.initData);
            showFatalError("Для работы приложения требуется авторизация в Telegram");
        }

    } else {
        logDebug("❌ Telegram WebApp не обнаружен");
        showFatalError("Это приложение работает только внутри Telegram");
    }
}
function setupCartEventListeners() {
    
    const clearCartBtn = document.getElementById('clear-cart-btn');
    if (clearCartBtn) {
        clearCartBtn.addEventListener('click', function(e) {
            e.preventDefault();
            clearCart();
        });
    }
    
   
    const checkoutBtn = document.getElementById('checkout-btn');
    if (checkoutBtn) {
        checkoutBtn.addEventListener('click', function(e) {
            e.preventDefault();
            checkout();
        });
    }
    
    console.log("✅ Обработчики корзины настроены");
}
function initStoragePage() {
    console.log("📦 Инициализация страницы склада");
    
    
    const user = window.Telegram?.WebApp?.initDataUnsafe?.user;
    if (user) {
        loadCartFromBackend(user.id.toString());
    }
    
    
    if (typeof renderStorageCart === 'function') {
        renderStorageCart();
    }
    if (typeof updateStorageTotal === 'function') {
        updateStorageTotal();
    }
}
function updateStorageBadge() {
    const totalItems = cart.reduce((total, item) => total + (item.quantity || 1), 0);
    const storageBadge = document.getElementById('storageCount');
    
    if (storageBadge) {
        storageBadge.textContent = totalItems > 0 ? totalItems : '';
        storageBadge.style.display = totalItems > 0 ? 'flex' : 'none';
    }
}
function updateStoragePage() {
    const storagePage = document.getElementById('storage-page');
    if (!storagePage || storagePage.style.display === 'none') return;
    const container = document.getElementById('cart-items');
    if (!container) return;
    container.innerHTML = '';
    if (window.cart.length === 0) {
        container.innerHTML = '<div class="empty-cart">Склад пуст</div>';
        return;
    }
    window.cart.forEach(item => {
        
        const productCard = document.createElement('div');
        productCard.className = 'product-card';
       
        const imageContainer = document.createElement('div');
        imageContainer.className = 'card-image';
        const img = document.createElement('img');
        img.src = item.image || '';
        img.alt = item.name || 'Товар';
        img.style.width = '100%';
        img.style.height = '100%';
        img.style.objectFit = 'cover';
        imageContainer.appendChild(img);
      
        const content = document.createElement('div');
        content.className = 'card-left';
        const title = document.createElement('h2');
        title.textContent = item.name || 'Товар';
        content.appendChild(title);
        const price = document.createElement('div');
        price.textContent = (item.price || 0).toLocaleString() + ' ₽';
        price.style.fontWeight = 'bold';
        price.style.marginBottom = '8px';
        content.appendChild(price);
      
        const button = document.createElement('button');
        button.textContent = 'Удалить';
        button.onclick = () => removeFromCart(item.productId);
        content.appendChild(button);
        productCard.appendChild(imageContainer);
        productCard.appendChild(content);
        container.appendChild(productCard);
    });
}
async function loadBalanceFromBackend(telegramId) {
    try {
        const response = await fetch(`${(window.BACKEND_URL || BACKEND_URL)}/users/${telegramId}/balance`);
        if (!response.ok) throw new Error("Balance load failed");

        const data = await response.json();
        const balance = data.balance || 0;
        
        const balanceEl = document.getElementById('balance');
        if (balanceEl) balanceEl.textContent = balance;
        
        console.log("💰 Balance loaded:", balance);

    } catch (error) {
        console.error("❌ Balance load error:", error);
        const balanceEl = document.getElementById('balance');
        if (balanceEl) balanceEl.textContent = '0';
    }
}

async function saveUserToBackend(user) {
    try {
        
        const currentBalance = parseInt(  '0');
        
        const userData = {
            id: user.id,
            telegramId: user.id,
            username: user.username || '',
            firstName: user.first_name || '',
            lastName: user.last_name || '',
            balance: currentBalance, 
            avatarUrl: user.photo_url || null
        };
        console.log("📡 Sending user to backend with balance:", currentBalance);
        const response = await fetch(`${(window.BACKEND_URL || BACKEND_URL)}/users`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(userData)
        });
        if (!response.ok) throw new Error("Failed to save user");
        const result = await response.json();
        localStorage.setItem('backend_user', JSON.stringify(result));
        console.log("✅ User saved to backend with balance:", result.balance);
    } catch (error) {
        console.error("❌ Backend user save error:", error);
    }
}
async function checkBackendConnection() {
  try {
    console.log("🔗 Проверка соединения с бэкендом...");
    
    const response = await fetch(`${(window.BACKEND_URL || BACKEND_URL)}/health`, {
      method: "GET",
      headers: { "Accept": "application/json" }
    });
    
    if (response.ok) {
      const data = await response.json();
      console.log("✅ Бэкенд доступен:", data);
      return true;
    } else {
      console.warn("⚠️ Бэкенд недоступен:", response.status);
      return false;
    }
  } catch (error) {
    console.error("❌ Ошибка соединения с бэкендом:", error);
    return false;
  }
}
document.addEventListener('DOMContentLoaded', function() {
    console.log("📱 Приложение загружается...");
    if (typeof initializeApp === 'function') {
        initializeApp();
    }
    
    if (window.Telegram && Telegram.WebApp) {
        initUserData();
    }
});
async function addToCart(productId) {
  try {
    const user = Telegram.WebApp.initDataUnsafe?.user;
    if (!user) {
      showToast('❌ Нет пользователя');
      return;
    }
    const product = productsData.find(p => p.id === productId);
    if (!product) {
      showToast('❌ Товар не найден');
      return;
    }
    const telegramId = user.id.toString();
    
    const response = await fetch(`${(window.BACKEND_URL || BACKEND_URL)}/cart/add`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        telegramId: telegramId,
        productId: product.id,
        name: product.title,
        title: product.title,
        price: product.price,
        image: product.image,
        description: product.description,
        category: product.category,
        quantity: 1
      })
    });
    if (!response.ok) throw new Error("Ошибка добавления товара");
    console.log("✅ Товар добавлен на сервер");
    await loadCartFromBackend();
    updateProductButton(productId);
    showToast('Товар добавлен!');
  } catch (error) {
    console.error("❌ Ошибка добавления в склад:", error);
    showToast('Ошибка добавления');
  }
}
if (!window.cart) if (!window.cart) window.cart = [];

async function loadCartFromBackend(telegramId = null) {
  try {
    if (!telegramId) {
      const user = window.Telegram?.WebApp?.initDataUnsafe?.user;
      if (!user) return;
      telegramId = user.id.toString();
    }
    const response = await fetch(`${(window.API_ENDPOINTS || API_ENDPOINTS).CART_GET}?telegramId=${telegramId}`);
    if (!response.ok) throw new Error("Ошибка загрузки корзины");
    const data = await response.json();
    window.cart = data.cart || [];
    updateCartUI();
    updateProductButtons();
    console.log("🛒 Склад обновлен:", window.cart);
  } catch (error) {
    console.error("❌ Ошибка загрузки корзины:", error);
    showToast('Ошибка загрузки корзины');
  }
}
function addDebugButton() {
    const debugBtn = document.createElement('button');
    debugBtn.textContent = '';
    debugBtn.style.position = 'fixed';
    debugBtn.style.top = '';
    debugBtn.style.right = '';
    debugBtn.style.zIndex = '';
    debugBtn.style.padding = '';
    debugBtn.style.background = '';
    debugBtn.style.color = '';
    debugBtn.style.border = '';
    debugBtn.style.borderRadius = '';
    debugBtn.onclick = debugCart;
    document.body.appendChild(debugBtn);
    
    const loadBtn = document.createElement('button');
    loadBtn.textContent = '';
    loadBtn.style.position = 'fixed';
    loadBtn.style.top = '';
    loadBtn.style.right = '';
    loadBtn.style.zIndex = '';
    loadBtn.style.padding = '';
    loadBtn.style.background = '';
    loadBtn.style.color = '';
    loadBtn.style.border = 'none';
    loadBtn.style.borderRadius = '5px';
    loadBtn.onclick = loadCartFromBackend;
    document.body.appendChild(loadBtn);
}
function updateCartUI() {
    
    updateCartIconCount();
    
    
    if (isStoragePageVisible()) {
        renderStorageCart();
        updateStorageTotal();
    }
    
    
    updateProductButtons();
}
function renderStorageCart() {
  const container = document.getElementById('cart-items');
  if (!container) return;
  container.innerHTML = '';
  if (!window.cart || window.cart.length === 0) {
    container.innerHTML = '<div class="empty-cart">Склад пуст</div>';
    return;
  }
  const grid = document.createElement('div');
  grid.className = 'storage-cards-grid';
 
  const totalItems = window.cart.length;
  const itemsToShow = window.cart.slice(0, 2); 
  const hiddenItemsCount = totalItems - 2;
  
  itemsToShow.forEach(item => {
    const card = document.createElement('div');
    card.className = 'storage-card';
    card.dataset.productId = item.productId;
    const imgWrap = document.createElement('div');
    imgWrap.className = 'storage-image';
    const img = document.createElement('img');
    img.src = item.image || '';
    img.alt = item.name || 'Товар';
    imgWrap.appendChild(img);
    card.appendChild(imgWrap);
    const body = document.createElement('div');
    body.className = 'storage-body';
    const topRow = document.createElement('div');
    topRow.className = 'top-row';
    const pricesWrap = document.createElement('div');
    pricesWrap.style.display = 'flex';
    pricesWrap.style.alignItems = 'center';
    pricesWrap.style.gap = '8px';
    const priceMain = document.createElement('div');
    priceMain.className = 'price-main';
    priceMain.textContent = (item.price || 0).toLocaleString('ru-RU') + ' ₽';
    pricesWrap.appendChild(priceMain);
    if (item.oldPrice) {
      const oldPrice = document.createElement('div');
      oldPrice.className = 'price-old';
      oldPrice.textContent = (item.oldPrice || 0).toLocaleString('ru-RU') + ' ₽';
      pricesWrap.appendChild(oldPrice);
    }
    const controlsRight = document.createElement('div');
    controlsRight.style.display = 'flex';
    controlsRight.style.gap = '8px';
    controlsRight.style.alignItems = 'center';
    const dots = document.createElement('button');
    dots.className = 'icon-btn';
    dots.innerHTML = '⋯';
    dots.title = 'Ещё';
    controlsRight.appendChild(dots);
    topRow.appendChild(pricesWrap);
    topRow.appendChild(controlsRight);
    body.appendChild(topRow);
    const title = document.createElement('div');
    title.className = 'title';
    title.textContent = item.name || item.title || 'Товар';
    body.appendChild(title);
    const vendorRow = document.createElement('div');
    vendorRow.className = 'vendor';
    const check = document.createElement('span');
    check.className = 'check';
    check.textContent = '✓';
    vendorRow.appendChild(check);
    const vendorName = document.createElement('span');
    vendorName.textContent = item.vendor || item.brand || '';
    vendorRow.appendChild(vendorName);
    body.appendChild(vendorRow);
    const meta = document.createElement('div');
    meta.className = 'meta-row';
    meta.innerHTML = (item.deliveryText ? item.deliveryText : 'Доставим послезавтра') +
                     ' <span class="free-cancel">Бесплатный отказ</span>';
    body.appendChild(meta);
    const actions = document.createElement('div');
    actions.className = 'actions';
    const removeBtn = document.createElement('button');
    removeBtn.className = 'icon-btn';
    removeBtn.title = 'Удалить';
    removeBtn.innerHTML = '🗑';
    removeBtn.onclick = (e) => {
      e.stopPropagation();
      if (typeof removeFromCart === 'function') removeFromCart(item.productId);
    };
    actions.appendChild(removeBtn);
    const shareBtn = document.createElement('button');
    shareBtn.className = 'icon-btn';
    shareBtn.title = 'Поделиться';
    shareBtn.innerHTML = '🔗';
    actions.appendChild(shareBtn);
    const qty = document.createElement('div');
    qty.className = 'qty-control';
    const minus = document.createElement('button');
    minus.textContent = '−';
    minus.onclick = (e) => { 
      e.stopPropagation(); 
      if (typeof changeQuantity === 'function') changeQuantity(item.productId, -1); 
    };
    const qtyVal = document.createElement('div');
    qtyVal.textContent = item.quantity || 1;
    qtyVal.style.minWidth = '22px';
    qtyVal.style.textAlign = 'center';
    const plus = document.createElement('button');
    plus.textContent = '+';
    plus.onclick = (e) => { 
      e.stopPropagation(); 
      if (typeof changeQuantity === 'function') changeQuantity(item.productId, 1); 
    };
    qty.appendChild(minus);
    qty.appendChild(qtyVal);
    qty.appendChild(plus);
    actions.appendChild(qty);
    const buyBtn = document.createElement('button');
    buyBtn.className = 'buy-btn';
    buyBtn.textContent = 'Купить';
    buyBtn.onclick = (e) => {
      e.stopPropagation();
      if (typeof showProductModal === 'function') showProductModal(item);
    };
    actions.appendChild(buyBtn);
    body.appendChild(actions);
    card.onclick = () => { 
      if (typeof showProductModal === 'function') showProductModal(item); 
    };
    card.appendChild(body);
    grid.appendChild(card);
  });
  container.appendChild(grid);
  
  if (hiddenItemsCount > 0) {
    const showMoreBtn = document.createElement('button');
    showMoreBtn.id = 'show-more-storage-btn';
    showMoreBtn.innerHTML = `
      <div style="
        background: rgba(255,255,255,0.08);
        border: 1px solid rgba(255,255,255,0.2);
        border-radius: 12px;
        padding: 16px;
        text-align: center;
        color: white;
        font-weight: 600;
        font-size: 16px;
        cursor: pointer;
        transition: all 0.3s ease;
        margin: 12px 0;
        width: 100%;
      ">
        📦 Ещё ${hiddenItemsCount} товаров
        <div style="font-size: 14px; color: #8E8E93; font-weight: normal; margin-top: 4px;">
          Показать все товары в складе
        </div>
      </div>
    `;
    
    showMoreBtn.style.cssText = `
      width: 100%;
      border: none;
      background: none;
      cursor: pointer;
      transition: transform 0.2s ease;
    `;
    
    showMoreBtn.addEventListener('click', function() {
      
      showAllStorageItems();
      triggerVibration(30);
    });
    
    container.parentNode.insertBefore(showMoreBtn, container.nextSibling);
  }
  
  requestAnimationFrame(() => {
    const cards = container.querySelectorAll('.storage-card');
    cards.forEach((c, i) => {
      c.style.opacity = '0';
      c.style.transform = 'translateY(10px)';
      setTimeout(() => {
        c.style.transition = 'opacity .35s ease, transform .35s cubic-bezier(.2,.8,.2,1)';
        c.style.opacity = '1';
        c.style.transform = '';
      }, 40 + i * 60);
    });
  });
}
function showAllStorageItems() {
  const container = document.getElementById('cart-items');
  if (!container || !window.cart || window.cart.length === 0) return;
  container.innerHTML = '';
  const grid = document.createElement('div');
  grid.className = 'storage-cards-grid';
  
  window.cart.forEach(item => {
    const card = document.createElement('div');
    card.className = 'storage-card';
    card.dataset.productId = item.productId;
    const imgWrap = document.createElement('div');
    imgWrap.className = 'storage-image';
    const img = document.createElement('img');
    img.src = item.image || '';
    img.alt = item.name || 'Товар';
    imgWrap.appendChild(img);
    card.appendChild(imgWrap);
    const body = document.createElement('div');
    body.className = 'storage-body';
    const topRow = document.createElement('div');
    topRow.className = 'top-row';
    const pricesWrap = document.createElement('div');
    pricesWrap.style.display = 'flex';
    pricesWrap.style.alignItems = 'center';
    pricesWrap.style.gap = '8px';
    const priceMain = document.createElement('div');
    priceMain.className = 'price-main';
    priceMain.textContent = (item.price || 0).toLocaleString('ru-RU') + ' ₽';
    pricesWrap.appendChild(priceMain);
    if (item.oldPrice) {
      const oldPrice = document.createElement('div');
      oldPrice.className = 'price-old';
      oldPrice.textContent = (item.oldPrice || 0).toLocaleString('ru-RU') + ' ₽';
      pricesWrap.appendChild(oldPrice);
    }
    const controlsRight = document.createElement('div');
    controlsRight.style.display = 'flex';
    controlsRight.style.gap = '8px';
    controlsRight.style.alignItems = 'center';
    const dots = document.createElement('button');
    dots.className = 'icon-btn';
    dots.innerHTML = '⋯';
    dots.title = 'Ещё';
    controlsRight.appendChild(dots);
    topRow.appendChild(pricesWrap);
    topRow.appendChild(controlsRight);
    body.appendChild(topRow);
    const title = document.createElement('div');
    title.className = 'title';
    title.textContent = item.name || item.title || 'Товар';
    body.appendChild(title);
    const vendorRow = document.createElement('div');
    vendorRow.className = 'vendor';
    const check = document.createElement('span');
    check.className = 'check';
    check.textContent = '✓';
    vendorRow.appendChild(check);
    const vendorName = document.createElement('span');
    vendorName.textContent = item.vendor || item.brand || '';
    vendorRow.appendChild(vendorName);
    body.appendChild(vendorRow);
    const meta = document.createElement('div');
    meta.className = 'meta-row';
    meta.innerHTML = (item.deliveryText ? item.deliveryText : 'Доставим послезавтра') +
                     ' <span class="free-cancel">Бесплатный отказ</span>';
    body.appendChild(meta);
    const actions = document.createElement('div');
    actions.className = 'actions';
    const removeBtn = document.createElement('button');
    removeBtn.className = 'icon-btn';
    removeBtn.title = 'Удалить';
    removeBtn.innerHTML = '🗑';
    removeBtn.onclick = (e) => {
      e.stopPropagation();
      if (typeof removeFromCart === 'function') removeFromCart(item.productId);
    };
    actions.appendChild(removeBtn);
    const shareBtn = document.createElement('button');
    shareBtn.className = 'icon-btn';
    shareBtn.title = 'Поделиться';
    shareBtn.innerHTML = '🔗';
    actions.appendChild(shareBtn);
    const qty = document.createElement('div');
    qty.className = 'qty-control';
    const minus = document.createElement('button');
    minus.textContent = '−';
    minus.onclick = (e) => { 
      e.stopPropagation(); 
      if (typeof changeQuantity === 'function') changeQuantity(item.productId, -1); 
    };
    const qtyVal = document.createElement('div');
    qtyVal.textContent = item.quantity || 1;
    qtyVal.style.minWidth = '22px';
    qtyVal.style.textAlign = 'center';
    const plus = document.createElement('button');
    plus.textContent = '+';
    plus.onclick = (e) => { 
      e.stopPropagation(); 
      if (typeof changeQuantity === 'function') changeQuantity(item.productId, 1); 
    };
    qty.appendChild(minus);
    qty.appendChild(qtyVal);
    qty.appendChild(plus);
    actions.appendChild(qty);
    const buyBtn = document.createElement('button');
    buyBtn.className = 'buy-btn';
    buyBtn.textContent = 'Купить';
    buyBtn.onclick = (e) => {
      e.stopPropagation();
      if (typeof showProductModal === 'function') showProductModal(item);
    };
    actions.appendChild(buyBtn);
    body.appendChild(actions);
    card.onclick = () => { 
      if (typeof showProductModal === 'function') showProductModal(item); 
    };
    card.appendChild(body);
    grid.appendChild(card);
  });
  container.appendChild(grid);
  
  const oldBtn = document.getElementById('show-more-storage-btn');
  if (oldBtn) {
    oldBtn.innerHTML = `
      <div style="
        background: rgba(255,255,255,0.05);
        border: 1px solid rgba(255,255,255,0.1);
        border-radius: 12px;
        padding: 16px;
        text-align: center;
        color: #8E8E93;
        font-weight: 600;
        font-size: 16px;
        cursor: pointer;
        transition: all 0.3s ease;
        margin: 12px 0;
        width: 100%;
      ">
        ▲ Свернуть
        <div style="font-size: 14px; color: #8E8E93; font-weight: normal; margin-top: 4px;">
          Скрыть часть товаров
        </div>
      </div>
    `;
    
    oldBtn.onclick = function() {
      
      renderStorageCart();
      triggerVibration(30);
    };
  }
  
  requestAnimationFrame(() => {
    const cards = container.querySelectorAll('.storage-card');
    cards.forEach((c, i) => {
      c.style.opacity = '0';
      c.style.transform = 'translateY(10px)';
      setTimeout(() => {
        c.style.transition = 'opacity .35s ease, transform .35s cubic-bezier(.2,.8,.2,1)';
        c.style.opacity = '1';
        c.style.transform = '';
      }, 40 + i * 30); 
    });
  });
}
function debugCart() {
    console.log('=== ДЕБАГ КОРЗИНЫ ===');
    console.log('window.cart:', window.cart);
    console.log('Длина:', window.cart.length);
    loadCartFromBackend();
}
async function removeFromCart(productId) {
    try {
        const user = Telegram.WebApp.initDataUnsafe?.user;
        if (!user) return;
        const telegramId = user.id.toString();
        
        await fetch(`${(window.BACKEND_URL || BACKEND_URL)}/cart/remove`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ 
                telegramId: telegramId, 
                productId: productId 
            })
        });
        
       
        await loadCartFromBackend();
        showToast('Товар удален');
    } catch (error) {
        console.error("Ошибка:", error);
    }
}
function initializeApp() {
    console.log('Инициализация приложения');
    
    // Инициализируем пользователя
    if (typeof initUserData === 'function') {
        initUserData();
    }
    
    if (window.Telegram && Telegram.WebApp) {
        Telegram.WebApp.ready();
        Telegram.WebApp.expand();
        
        
        setTimeout(function() {
            loadCartFromBackend();
        }, 2000);
    }
}
document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
    
    var debugBtn = document.createElement('button');
    debugBtn.textContent = '';
    debugBtn.style.position = 'fixed';
    debugBtn.style.top = '10px';
    debugBtn.style.right = '';
    debugBtn.style.background = '';
    debugBtn.style.color = '';
    debugBtn.style.padding = '';
    debugBtn.style.zIndex = '';
    debugBtn.onclick = debugCart;
    document.body.appendChild(debugBtn);
});
window.addToCart = addToCart;
window.loadCartFromBackend = loadCartFromBackend;
window.debugCart = debugCart;
function showStoragePage() {
    showPage('storage-page');
}
document.addEventListener('DOMContentLoaded', initializeApp);
window.addToCart = addToCart;
window.loadCartFromBackend = loadCartFromBackend;
window.showStoragePage = showStoragePage;
document.addEventListener('DOMContentLoaded', function() {
    if (window.Telegram && Telegram.WebApp) {
        initializeApp();
    }
});
window.addToCart = addToCart;
window.loadCartFromBackend = loadCartFromBackend;
 preloadProductsStyles();
document.addEventListener('DOMContentLoaded', initApp);
document.addEventListener('DOMContentLoaded', initializeApp);
window.debugCart = debugCart;
window.loadCartFromBackend = loadCartFromBackend;
window.renderStorageCart = renderStorageCart;
document.addEventListener('DOMContentLoaded', initializeApp);
async function clearCart() {
  try {
    const user = Telegram.WebApp.initDataUnsafe?.user;
    if (!user) return;
    const telegramId = user.id.toString();
    const response = await fetch(`${(window.BACKEND_URL || BACKEND_URL)}/cart/clear`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ telegramId: telegramId })
    });
    const responseData = await response.json();
    console.log("📥 Ответ от очистки корзины:", responseData);
    
    if (responseData.success) {
      showToast('Склад очищен');
      
     
      if (Array.isArray(responseData.cart)) {
        cart = responseData.cart;
        updateCartUI();
      } else {
        await loadCartFromBackend();
      }
    } else {
      showToast(responseData.error || 'Ошибка при очистке корзины');
    }
    
  } catch (error) {
    console.error("❌ Ошибка очистки корзины:", error);
    showToast('Ошибка при очистке корзины');
  }
}
function updateProductButton(productId) {
  const btns = document.querySelectorAll(`button[onclick="addToCart(${productId})"]`);
  btns.forEach(btn => {
    btn.textContent = '✓ В складе';
    btn.style.backgroundColor = '#d4af37';
    btn.style.color = 'white';
    btn.disabled = true;
  });
}
function updateProductButtons() {
  const ids = window.cart.map(item => item.productId);
  ids.forEach(pid => updateProductButton(pid));
}
function updateProductButtons() {
  const productIdsInCart = window.cart.map(item => item.productId);
  productIdsInCart.forEach(pid => updateProductButton(pid));
}
function updateCartIconCount() {
  const totalItems = cart.reduce((total, item) => total + (item.quantity || 1), 0);
  
  const cartIcon = document.getElementById('cartIcon');
  if (cartIcon) {
    const badge = cartIcon.querySelector('.cart-badge') || document.createElement('div');
    badge.className = 'cart-badge';
    badge.textContent = totalItems > 0 ? totalItems : '';
    badge.style.display = totalItems > 0 ? 'flex' : 'none';
    
    if (!cartIcon.contains(badge)) {
      cartIcon.appendChild(badge);
    }
  }
  
  
  const storageBadge = document.getElementById('storageCount');
  if (storageBadge) {
    storageBadge.textContent = totalItems > 0 ? totalItems : '';
    storageBadge.style.display = totalItems > 0 ? 'flex' : 'none';
  }
}
function isStoragePageVisible() {
  const storagePage = document.getElementById('storage-page');
  return storagePage && storagePage.style.display !== 'none';
}
function isProductsPageVisible() {
  const productsPage = document.getElementById('products-page');
  return productsPage && productsPage.style.display !== 'none';
}
function updateStorageTotal() {
  const subtotal = cart.reduce((sum, item) => sum + ((item.price || 0) * (item.quantity || 1)), 0);
  const totalItems = cart.reduce((sum, item) => sum + (item.quantity || 1), 0);
  
  
  ['items-count', 'subtotal-value', 'total-value'].forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      if (id === 'items-count') {
        el.textContent = totalItems;
      } else {
        el.textContent = subtotal.toLocaleString() + ' ₽';
      }
    }
  });
  
 
  const checkoutBtn = document.getElementById('checkout-btn');
  if (checkoutBtn) {
    checkoutBtn.disabled = totalItems === 0;
  }
}
async function changeQuantity(productId, change) {
    const user = Telegram.WebApp.initDataUnsafe?.user;
    if (!user) return;
    const telegramId = user.id.toString();
    
    try {
        const response = await fetch(`${(window.BACKEND_URL || BACKEND_URL)}/cart`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                telegramId: telegramId,
                productId: productId,
                quantity: change
            })
        });
        if (response.ok) {
            await loadCartFromBackend(telegramId);
        } else {
            throw new Error('Quantity change failed');
        }
    } catch (error) {
        console.error("❌ Change quantity error:", error);
        showToast('Ошибка изменения количества');
    }
}
function calculateTotalPrice() {
    return cart.reduce((total, item) => total + (item.price * item.quantity), 0);
}
function updateCartIconCount() {
    try {
        const totalItems = cart.reduce((total, item) => total + (item.quantity || 1), 0);
        
        
        const cartIcon = document.getElementById('cartIcon');
        if (cartIcon) {
            let badge = cartIcon.querySelector('.cart-badge');
            if (!badge) {
                badge = document.createElement('div');
                badge.className = 'cart-badge';
                badge.style.cssText = 'position: absolute; top: -5px; right: -5px; background: #ff3b30; color: white; border-radius: 50%; width: 18px; height: 18px; display: flex; align-items: center; justify-content: center; font-size: 12px; font-weight: bold;';
                cartIcon.appendChild(badge);
            }
            badge.textContent = totalItems > 0 ? totalItems : '';
            badge.style.display = totalItems > 0 ? 'flex' : 'none';
        }
        
        
        const storageBadge = document.getElementById('storageCount');
        if (storageBadge) {
            storageBadge.textContent = totalItems > 0 ? totalItems : '';
            storageBadge.style.display = totalItems > 0 ? 'flex' : 'none';
        }
        
    } catch (error) {
        console.error('❌ Ошибка обновления счетчика корзины:', error);
    }
}
function updateStorageTotal() {
    try {
        const subtotal = cart.reduce((sum, item) => sum + (item.price * (item.quantity || 1)), 0);
        const totalItems = cart.reduce((sum, item) => sum + (item.quantity || 1), 0);
        
        
        const itemsCountEl = document.getElementById('items-count');
        const subtotalEl = document.getElementById('subtotal-value');
        const totalEl = document.getElementById('total-value');
        
        if (itemsCountEl) itemsCountEl.textContent = totalItems;
        if (subtotalEl) subtotalEl.textContent = subtotal.toLocaleString() + ' ₽';
        if (totalEl) totalEl.textContent = subtotal.toLocaleString() + ' ₽';
        
       
        const checkoutBtn = document.getElementById('checkout-btn');
        if (checkoutBtn) {
            checkoutBtn.disabled = totalItems === 0;
        }
        
    } catch (error) {
        console.error('❌ Ошибка обновления суммы корзины:', error);
    }
}
function updateStorageTotal() {
    try {
        const subtotal = cart.reduce((sum, item) => sum + (item.price * (item.quantity || 1)), 0);
        const totalItems = cart.reduce((sum, item) => sum + (item.quantity || 1), 0);
        
        
        const itemsCountEl = document.getElementById('items-count');
        const subtotalEl = document.getElementById('subtotal-value');
        const totalEl = document.getElementById('total-value');
        
        if (itemsCountEl) itemsCountEl.textContent = totalItems;
        if (subtotalEl) subtotalEl.textContent = subtotal.toLocaleString() + ' ₽';
        if (totalEl) totalEl.textContent = subtotal.toLocaleString() + ' ₽';
        
        
        const checkoutBtn = document.getElementById('checkout-btn');
        if (checkoutBtn) {
            checkoutBtn.disabled = totalItems === 0;
        }
        
    } catch (error) {
        console.error("❌ Ошибка обновления суммы корзины:", error);
    }
}
async function checkout() {
    try {
        const user = Telegram.WebApp.initDataUnsafe?.user;
        if (`!user  cart.length === 0`) {
            showToast('Склад пуст или требуется авторизация');
            return;
        }
        const totalPrice = calculateTotalPrice();
        const currentBalance = parseInt(  '0');
        
        if (currentBalance < totalPrice) {
            showToast('Недостаточно средств на балансе');
            return;
        }
        
        const success = await subtractBalance(totalPrice);
        
        if (success) {
            
            const response = await fetch(`${(window.BACKEND_URL || BACKEND_URL)}/orders`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    telegramId: user.id.toString(),
                    items: cart,
                    total: totalPrice,
                    status: 'completed'
                })
            });
            if (response.ok) {
                
                await clearCart();
                showToast('Заказ успешно оформлен! 🎉');
            } else {
                showToast('Ошибка оформления заказа');
            }
        }
    } catch (error) {
        console.error("❌ Checkout error:", error);
        showToast('Ошибка при оформлении заказа');
    }
}
function showFatalError(message) {
    const mainContent = document.querySelector('.main-content');
    const logs = (window.__tgLog || []).join('\n') || 'Логи пусты. Запускайте через кнопку в Telegram.';
    const errorDiv = document.createElement('div');
    
    errorDiv.className = 'fatal-error';
    errorDiv.innerHTML = `
        <div style="text-align: center; padding: 40px 20px;">
            <div style="font-size: 48px; margin-bottom: 20px;">🚫</div>
            <h2 style="color: #ff3b30; margin-bottom: 15px;">Ошибка</h2>
            <p style="color: #666; line-height: 1.5; margin-bottom: 20px;">${message}</p>
            <p style="color: #888; font-size: 14px;">Откройте это приложение через Telegram</p>
            <div style="margin-top:20px; text-align:left;">
                <div style="font-weight:600; margin-bottom:8px;">Логи (скопируйте и пришлите):</div>
                <textarea id="fatal-log-text" style="width:100%; height:180px; font-size:12px; line-height:1.4; padding:10px; box-sizing:border-box; white-space:pre; user-select:text;">${logs}</textarea>
                <button id="fatal-log-copy" style="margin-top:8px; width:100%; padding:10px;">Скопировать логи</button>
            </div>
        </div>
    `;
    
    if (mainContent) {
        mainContent.innerHTML = '';
        mainContent.appendChild(errorDiv);
    } else {
        document.body.innerHTML = errorDiv.innerHTML;
    }

    // Кнопка копирования логов
    setTimeout(() => {
        const copyBtn = document.getElementById('fatal-log-copy');
        const txt = document.getElementById('fatal-log-text');
        if (copyBtn && txt) {
            copyBtn.addEventListener('click', () => {
                const content = txt.value;
                if (navigator.clipboard && navigator.clipboard.writeText) {
                    navigator.clipboard.writeText(content).catch(() => {
                        txt.select();
                        document.execCommand('copy');
                    });
                } else {
                    txt.select();
                    document.execCommand('copy');
                }
            });
        }
    }, 0);
    
    const bottomNav = document.querySelector('.bottom-nav');
    if (bottomNav) {
        bottomNav.style.display = 'none';
    }
}
function showToast(message) {
    let toast = document.getElementById('global-toast');
    if (!toast) {
        toast = document.createElement('div');
        toast.id = 'global-toast';
        toast.style.cssText = `
            position: fixed; bottom: 30px; left: 50%; transform: translateX(-50%) translateY(100px);
            background: rgba(0, 0, 0, 0.8); color: white; padding: 12px 24px; border-radius: 10px;
            z-index: 10000; opacity: 0; transition: all 0.4s; font-size: 14px; text-align: center;
            max-width: 80%;
        `;
        document.body.appendChild(toast);
    }
    
    toast.textContent = message;
    toast.style.opacity = '1';
    toast.style.transform = 'translateX(-50%) translateY(0)';
    
    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateX(-50%) translateY(100px)';
    }, 2000);
}
function triggerVibration() {
    if (navigator.vibrate) {
        navigator.vibrate(50);
    }
}
async function handleBackendError(response, context) {
    if (!response.ok) {
        const errorText = await response.text();
        console.error(`❌ ${context} error:, response.status, errorText`);
        
        if (response.status === 404) {
            showToast('Сервер недоступен');
        } else if (response.status >= 500) {
            showToast('Ошибка сервера');
        } else {
            showToast('Ошибка соединения');
        }
        
        throw new Error(`${context} failed: ${response.status}`);
    }
    return response;
}
document.addEventListener('visibilitychange', function() {
    if (document.visibilityState === 'visible') {
        if (window.Telegram && Telegram.WebApp && Telegram.WebApp.initDataUnsafe?.user) {
            const user = Telegram.WebApp.initDataUnsafe.user;
            loadCartFromBackend(user.id.toString());
        }
    }
});
document.addEventListener('DOMContentLoaded', function() {
    console.log("📱 Приложение загружается...");
    initializeApp();
});
document.addEventListener('DOMContentLoaded', function () {
    console.log("🚀 DOM loaded, initializing...");
    
    
    try {
        const savedCart = localStorage.getItem('userCart');
        if (savedCart) {
            
            const parsedCart = JSON.parse(savedCart);
            if (!window.cart) window.cart = [];
            window.cart.length = 0; 
            window.cart.push(...parsedCart); 
            if (typeof updateCartIconCount === 'function') {
                updateCartIconCount();
            }
        }
    } catch (error) {
        console.error("❌ Error loading cart from localStorage:", error);
        if (!window.cart) window.cart = [];
        window.cart.length = 0; 
    }
    
    // Ждем готовности Telegram.WebApp с повторными попытками
    let attempts = 0;
    const maxAttempts = 100; // 5 секунд максимум
    
    function checkTelegram() {
        attempts++;
        if (window.Telegram && Telegram.WebApp) {
            initUserData();
        } else if (attempts < maxAttempts) {
            setTimeout(checkTelegram, 50);
        } else {
            showFatalError("Это приложение работает только внутри Telegram");
        }
    }
    
    checkTelegram();
   
  initSwipeHandlers();
  
  
  initPaymentPage();
  
 
  if (document.getElementById('storage-page').style.display !== 'none') {
    initStoragePage();
    updateStorageBadge();
    }
});
const tabItems = document.querySelectorAll('.tab-item[data-tab]');
const tabContents = document.querySelectorAll('.tab-content');
tabItems.forEach(tab => {
  tab.addEventListener('click', () => {
    tabItems.forEach(t => t.classList.remove('active'));
    tabContents.forEach(c => c.classList.remove('active'));
    tab.classList.add('active');
    const target = tab.getAttribute('data-tab');
    document.getElementById(target).classList.add('active');
  });
});
const searchInput = document.getElementById("searchInput");
const searchContainer = document.getElementById("searchContainer");
const cancelButton = document.getElementById("cancelButton");
searchInput.addEventListener("focus", () => {
  cancelButton.classList.add("visible");
});
cancelButton.addEventListener("click", () => {
  searchInput.value = "";
  searchInput.blur();
  cancelButton.classList.remove("visible");
  removeGlow();
});
searchInput.addEventListener("blur", () => {
  setTimeout(() => {
    if (searchInput.value.trim() === "") {
      cancelButton.classList.remove("visible");
      removeGlow();
    }
  }, 150);
});
searchInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    if (searchInput.value.trim() !== "") {
      startGlow();
    }
  }
});
function startGlow() {
  searchContainer.classList.add("glowing");
  setTimeout(() => {
    removeGlow();
  }, 1500);
}
function removeGlow() {
  searchContainer.classList.remove("glowing");
}
const rainContainer = document.querySelector('.rain');
const dropsCount = 100;
for(let i = 0; i < dropsCount; i++) {
  const drop = document.createElement('div');
  drop.classList.add('drop');
  drop.style.left = Math.random() * 100 + 'vw';
  drop.style.animationDuration = (0.5 + Math.random()) + 's';
  drop.style.animationDelay = (Math.random() * 5) + 's';
  const width = 1 + Math.random() * 2;
  drop.style.width = width + 'px';
  drop.style.height = 10 + Math.random() * 15 + 'px';
  rainContainer.appendChild(drop);
}
const carousel = document.getElementById('carousel');
const cards = carousel.querySelectorAll('.card');
let index = 0;
function updateDots() {
  cards.forEach((card, cardIndex) => {
    const dots = card.querySelectorAll('.dot');
    dots.forEach((dot, i) => {
      dot.classList.toggle('active', i === index);
    });
  });
}
function scrollToCard(i) {
  const card = cards[i];
  if (card) {
    carousel.scrollTo({
      left: card.offsetLeft,
      behavior: 'smooth',
    });
    index = i;
    updateDots();
  }
}
setInterval(() => {
  index = (index + 1) % cards.length;
  scrollToCard(index);
}, 4000);
carousel.addEventListener('scroll', () => {
  const scrollLeft = carousel.scrollLeft;
  let closestIndex = 0;
  let minDiff = Infinity;
  cards.forEach((card, i) => {
    const diff = Math.abs(card.offsetLeft - scrollLeft);
    if (diff < minDiff) {
      minDiff = diff;
      closestIndex = i;
    }
  });
  index = closestIndex;
  updateDots();
});
cards.forEach((card, cardIndex) => {
  const dots = card.querySelectorAll('.dot');
  dots.forEach((dot, dotIndex) => {
    dot.addEventListener('click', () => {
      scrollToCard(dotIndex);
    });
  });
});
updateDots();
const careerDescriptions = {
  "Юнга": "Ты только что прибыл на корабль! Начало пиратского пути.",
  "Крыса трюма": "Ты уже освоился на судне, но пока прячешься в трюме.",
  "Корсар": "Ты стал настоящим пиратом и уже участвуешь в абордаже.",
  "Штурман": "Ты прокладываешь курс команды и ведёшь корабль вперёд.",
  "Бывалый пёс": "Ты повидал штормы, битвы и сокровища. Опытный ветеран!"
};
function changeLevel(level, buttonElement) {
  const levelLabel = document.getElementById('level-label');
  levelLabel.textContent = level;
  const buttons = document.querySelectorAll('.career-button');
  buttons.forEach(btn => btn.classList.remove('active'));
  buttonElement.classList.add('active');
  
  openCareerPopup(level);
  triggerVibration();
}
function openCareerPopup(level) {
  const overlay = document.getElementById('career-popup-overlay');
  const title = document.getElementById('career-title');
  const text = document.getElementById('career-text');
  title.textContent = level;
  text.textContent = careerDescriptions[level] || 'Информация отсутствует';
  overlay.style.display = 'flex';
  triggerVibration();
}
function closeCareerPopup() {
  const overlay = document.getElementById('career-popup-overlay');
  overlay.style.display = 'none';
}
let currentDate = new Date();
function initExpensesCalendar() {
  updateCalendar();
  
}
function updateCalendar() {
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  
  document.getElementById('current-month').textContent = 
    new Date(year, month).toLocaleDateString('ru-RU', { 
      month: 'long', 
      year: 'numeric' 
    });
  
  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);
  
  const calendarBody = document.getElementById('calendar-body');
  calendarBody.innerHTML = '';
  
  let date = 1;
  for (let i = 0; i < 6; i++) {
    if (date > lastDay.getDate()) break;
    
    const row = document.createElement('tr');
    
    for (let j = 0; j < 7; j++) {
      const cell = document.createElement('td');
      
      if (i === 0 && j < firstDay.getDay()) {
        
        cell.textContent = '';
      } else if (date > lastDay.getDate()) {
        
        cell.textContent = '';
      } else {
        cell.textContent = date;
        
        
        const today = new Date();
        if (date === today.getDate() && 
            month === today.getMonth() && 
            year === today.getFullYear()) {
          cell.style.border = '1px solid #d4af37';
          cell.style.boxShadow = '0 0 5px #d4af37';
        }
        
        date++;
      }
      row.appendChild(cell);
    }
    
    calendarBody.appendChild(row);
  }
}
function prevMonth() {
  currentDate.setMonth(currentDate.getMonth() - 1);
  updateCalendar();
  triggerVibration();
}
function nextMonth() {
  currentDate.setMonth(currentDate.getMonth() + 1);
  updateCalendar();
  triggerVibration();
}
const mainPage = document.getElementById('main-page');
const cabinetPage = document.getElementById('cabinet-page');
const treasurePage = document.getElementById('treasure-page');
const storagePage = document.getElementById('storage-page');
const paymentPage = document.getElementById('payment-page');
const navItems = document.querySelectorAll('.bottom-nav .nav-item');
const reviewsPage = document.getElementById('reviews-page');
[mainPage, cabinetPage, treasurePage, storagePage, paymentPage, reviewsPage].forEach(page => {
    if (page) page.classList.add('page-transition');
});
let currentPage = (mainPage && getComputedStyle(mainPage).display !== 'none') ? mainPage : mainPage;
let isPageAnimating = false;
let queuedPage = null;
let skipNextPageAnimation = false;

const PAGE_TRANSITION_MS = 140;
const PAGE_TRANSITION_EASE = 'cubic-bezier(0.32, 0.72, 0, 1)';
const basePageOrder = ['storage-page', 'main-page', 'cabinet-page'];
function autoDirection(fromPage, toPage) {
    if (!fromPage || !toPage) return 'forward';
    const fromIdx = basePageOrder.indexOf(fromPage.id);
    const toIdx = basePageOrder.indexOf(toPage.id);
    if (fromIdx === -1 || toIdx === -1) return 'forward';
    return toIdx > fromIdx ? 'forward' : 'back';
}

function animatePageChange(nextPage, options = {}) {
    if (!nextPage || nextPage === currentPage) {
        updateActiveNavForPage(nextPage?.id || currentPage?.id);
        return;
    }

    if (skipNextPageAnimation) {
        const prev = currentPage;
        const displayMode = nextPage.id === 'treasure-page' ? 'flex' : 'block';
        if (prev && prev !== nextPage) {
            prev.classList.remove('page-enter', 'page-enter-active', 'page-leave', 'page-leave-active');
            prev.style.display = 'none';
            prev.style.transform = '';
            prev.style.opacity = '';
            prev.style.transitionDuration = '';
            prev.style.transitionTimingFunction = '';
        }
        nextPage.classList.remove('page-enter', 'page-enter-active', 'page-leave', 'page-leave-active');
        nextPage.style.display = displayMode;
        nextPage.style.transform = '';
        nextPage.style.opacity = '';
        nextPage.style.transitionDuration = '';
        nextPage.style.transitionTimingFunction = '';
        currentPage = nextPage;
        updateActiveNavForPage(nextPage.id);
        skipNextPageAnimation = false;
        isPageAnimating = false;
        queuedPage = null;
        if (typeof triggerVibration === 'function') triggerVibration();
        return;
    }

    if (isPageAnimating) {
        queuedPage = nextPage;
        return;
    }

    const prev = currentPage;
    const displayMode = nextPage.id === 'treasure-page' ? 'flex' : 'block';
    const duration = options.duration || PAGE_TRANSITION_MS;
    const direction = options.direction || autoDirection(prev, nextPage);
    const enterFrom = direction === 'back' ? '-18%' : '18%';
    const leaveTo = direction === 'back' ? '18%' : '-18%';

    if (prev) {
        prev.classList.remove('page-leave', 'page-leave-active');
        prev.style.setProperty('--page-leave-to', leaveTo);
        prev.style.transform = '';
        prev.style.opacity = '';
        prev.classList.add('page-leave');
        prev.style.zIndex = '1';
        prev.style.transitionDuration = `${duration}ms`;
        prev.style.transitionTimingFunction = PAGE_TRANSITION_EASE;
    }

    nextPage.classList.remove('page-enter', 'page-enter-active');
    nextPage.style.setProperty('--page-enter-from', enterFrom);
    nextPage.style.setProperty('--page-leave-to', leaveTo);
    nextPage.style.transitionDuration = `${duration}ms`;
    nextPage.style.transitionTimingFunction = PAGE_TRANSITION_EASE;
    nextPage.style.display = displayMode;
    nextPage.style.transform = '';
    nextPage.style.opacity = '';
    nextPage.classList.add('page-enter');
    nextPage.style.zIndex = '2';
    nextPage.getBoundingClientRect();

    isPageAnimating = true;

    requestAnimationFrame(() => {
        requestAnimationFrame(() => {
            nextPage.classList.add('page-enter-active');
            if (prev) prev.classList.add('page-leave-active');
        });
    });

    setTimeout(() => {
        if (prev) {
            prev.classList.remove('page-leave', 'page-leave-active');
            prev.style.display = 'none';
            prev.style.transform = '';
            prev.style.opacity = '';
            prev.style.zIndex = '';
            prev.style.transitionDuration = '';
            prev.style.transitionTimingFunction = '';
        }
        nextPage.style.transform = '';
        nextPage.style.opacity = '';
        nextPage.classList.remove('page-enter', 'page-enter-active');
        nextPage.style.zIndex = '';
        currentPage = nextPage;

        updateActiveNavForPage(nextPage.id);

        if (nextPage.id === 'storage-page') {
            initStoragePage();
        }
        if (prev && prev.id === 'main-page' && nextPage.id === 'storage-page') {
            try {
                if (typeof triggerVibration === 'function') triggerVibration('medium');
                if (window.Telegram?.WebApp?.HapticFeedback) {
                    window.Telegram.WebApp.HapticFeedback.impactOccurred('medium');
                }
            } catch (e) { console.warn('haptic storage nav fail', e); }
        } else if (typeof triggerVibration === 'function') {
            triggerVibration();
        }

        isPageAnimating = false;
        if (queuedPage && queuedPage !== currentPage) {
            const target = queuedPage;
            queuedPage = null;
            animatePageChange(target);
        } else {
            queuedPage = null;
        }
    }, duration + 40);
}

function canOpenShopFromMain() {
    const main = document.querySelector('.main-page');
    if (!main) return false;
    const current = (typeof getCurrentPageId === 'function') ? getCurrentPageId() : null;
    if (current && current !== 'main-page') return false;
    return getComputedStyle(main).display !== 'none';
}

// Страховка: если каталог открыт не на главной, сразу закрываем
setInterval(() => {
    const productsPage = document.getElementById('products-page');
    if (!productsPage) return;
    
    // КРИТИЧЕСКАЯ ПРОВЕРКА: если каталог открыт недавно - блокируем закрытие ВСЕГДА
    const timeSinceOpen = Date.now() - (window.catalogOpenTime || 0);
    const hasScrolled = window.catalogHasScrolled !== undefined ? window.catalogHasScrolled : false;
    const protectionTime = window.CATALOG_OPEN_PROTECTION_TIME || 500;
    
    // ЖЕСТКАЯ ПРОВЕРКА: если защита активна - блокируем закрытие
    if (window.__catalogProtectionActive === true) {
        return;
    }
    
    if (timeSinceOpen < protectionTime && !hasScrolled) {
        return;
    }
    
    const current = (typeof getCurrentPageId === 'function') ? getCurrentPageId() : null;
    if (productsPage.style.display === 'block' && current !== 'main-page' && typeof hideProductsPage === 'function') {
        hideProductsPage();
    }
}, 400);

function showPage(pageElement, options = {}) {
    if (!pageElement) return;
    if (typeof pageElement === 'string') {
        const el = document.getElementById(pageElement);
        if (!el) return;
        animatePageChange(el, options);
    } else {
        animatePageChange(pageElement, options);
    }
}
function updateActiveNavForPage(pageId) {
    const navItems = document.querySelectorAll('.nav-item');
    
    
    navItems.forEach(item => {
        item.classList.remove('active');
    });
    
    
    let activeNavId = '';
    
    switch(pageId) {
        case 'main-page':
        case 'treasure-page':
            activeNavId = 'treasure-nav-item';
            break;
        case 'cabinet-page':
            activeNavId = 'cabinet-nav-item';
            break;
        case 'storage-page':
            activeNavId = 'storage-nav-item';
            break;
    }
    
    
    if (activeNavId) {
        const activeNav = document.getElementById(activeNavId);
        if (activeNav) {
            activeNav.classList.add('active');
        }
    }
    
    
    updateNavigationIcon(pageId);
}
document.getElementById('cabinet-nav-item').addEventListener('click', function(e) {
    e.preventDefault();
    showPage(cabinetPage);
});
document.getElementById('treasure-nav-item').addEventListener('click', function(e) {
    e.preventDefault();
    
    showPage(mainPage);
});
document.getElementById('storage-nav-item').addEventListener('click', function(e) {
    e.preventDefault();
    showPage(storagePage);
});

function getNeighborBasePage(direction) {
    if (!currentPage) return null;
    const currentIndex = basePageOrder.indexOf(currentPage.id);
    if (currentIndex === -1) return null;
    const targetIndex = direction === 'next' ? currentIndex + 1 : currentIndex - 1;
    const targetId = basePageOrder[targetIndex];
    if (!targetId) return null;
    return document.getElementById(targetId);
}
function initBaseSwipeNavigation() {
    const surface = document.body;
    let startX = 0;
    let startY = 0;
    let tracking = false;
    let locked = false;
    const minShift = 45;
    const minMoveToLock = 12;
    const verticalRatioLimit = 0.6;

    const reset = () => {
        tracking = false;
        locked = false;
    };

    surface.addEventListener('touchstart', (e) => {
        if (e.touches.length !== 1) {
            reset();
            return;
        }
        if (!currentPage || !basePageOrder.includes(currentPage.id) || document.body.classList.contains('no-swipe')) {
            reset();
            return;
        }
        startX = e.touches[0].clientX;
        startY = e.touches[0].clientY;
        tracking = true;
        locked = false;
    }, { passive: true });

    surface.addEventListener('touchmove', (e) => {
        if (!tracking) return;
        const dx = e.touches[0].clientX - startX;
        const dy = e.touches[0].clientY - startY;

        if (!locked) {
            if (Math.abs(dx) < minMoveToLock) return;
            if (Math.abs(dy) > Math.abs(dx) * verticalRatioLimit) {
                reset();
                return;
            }
            locked = true;
        }

        if (locked) {
            e.preventDefault();
        }
    }, { passive: false });

    surface.addEventListener('touchend', (e) => {
        if (!tracking || !locked) {
            reset();
            return;
        }
        const dx = e.changedTouches[0].clientX - startX;
        let direction = null;
        if (dx > minShift) direction = 'prev';
        if (dx < -minShift) direction = 'next';

        if (direction) {
            const targetPage = getNeighborBasePage(direction === 'next' ? 'next' : 'prev');
            if (targetPage) {
                const animDirection = direction === 'next' ? 'forward' : 'back';
                showPage(targetPage, { direction: animDirection });
            }
        }
        reset();
    }, { passive: true });

    surface.addEventListener('touchcancel', reset, { passive: true });
}
document.querySelectorAll('.treasure-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    triggerVibration();
    window.open(`https://t.me/FOLLENSHAIDbot?startapp=treasure_${btn.textContent.toLowerCase()}`, '_blank');
  });
});
showPage(mainPage);
initBaseSwipeNavigation();
function goBackToCabinet() {
  document.getElementById('expenses-page').style.display = 'none';
  triggerVibration();
}
document.querySelector('.info-box.clickable').addEventListener('click', function(e) {
  e.preventDefault();
  document.getElementById('expenses-page').style.display = 'block';
  triggerVibration();
  
  
  initExpensesCalendar();
});
function goBackToCabinet() {
  document.getElementById('profile-page').style.display = 'none';
  document.getElementById('cabinet-page').style.display = 'block';
  triggerVibration();
}
document.querySelector('button[onclick="showProfilePage()"]').addEventListener('click', function(e) {
  e.preventDefault();
  document.getElementById('profile-page').style.display = 'block';
  document.getElementById('cabinet-page').style.display = 'none';
  triggerVibration();
});
function handleProfileClick(action) {
  triggerVibration();
  if (typeof action === 'string' && action.startsWith('http')) {
    window.open(action, '_blank');
  } else {
    
  }
}
function showExpensesPage() {
  document.getElementById('expenses-page').style.display = 'block';
  document.getElementById('cabinet-page').style.display = 'none';
  triggerVibration();
  initExpensesCalendar();
}
function hideExpensesPage() {
  document.getElementById('expenses-page').style.display = 'none';
  document.getElementById('cabinet-page').style.display = 'block';
  triggerVibration();
}
function showProfilePage() {
  document.getElementById('profile-page').style.display = 'block';
  document.getElementById('cabinet-page').style.display = 'none';
  triggerVibration();
}
function hideProfilePage() {
  document.getElementById('profile-page').style.display = 'none';
  document.getElementById('cabinet-page').style.display = 'block';
  triggerVibration();
}
function hideReviewsPage() {
  document.getElementById('expenses-page').style.display = 'none';
  document.getElementById('cabinet-page').style.display = 'block';
  triggerVibration();
}
function showPaymentPage() {
  showPage(paymentPage);
  triggerVibration();
}
function hidePaymentPage() {
  showPage(cabinetPage);
  triggerVibration();
}
function showAddCardModal() {
  document.getElementById('modal').classList.add('show');
  document.getElementById('cardNumberInput').focus();
 
  document.getElementById('cardNumberInput').value = '';
  document.getElementById('cardHolderInput').value = '';
  document.getElementById('cardExpiryInput').value = '';
  document.getElementById('cardCvcInput').value = '';
  document.getElementById('cardBrand').textContent = '';
  document.getElementById('cardBrand').classList.remove('show');
  triggerVibration();
}
function hideAddCardModal() {
  document.getElementById('modal').classList.remove('show');
}
function handleProfileClick(action) {
  triggerVibration();
  if (typeof action === 'string' && action.startsWith('http')) {
    if (window.Telegram?.WebApp?.openLink) {
      Telegram.WebApp.openLink(action);
    } else {
      window.open(action, '_blank');
    }
  } else {
    console.log("Action:", action);
  }
}
function initPaymentPage() {
  const cardNumberInput = document.getElementById('cardNumberInput');
  const cardHolderInput = document.getElementById('cardHolderInput');
  const cardExpiryInput = document.getElementById('cardExpiryInput');
  const cardCvcInput = document.getElementById('cardCvcInput');
  const cardBrand = document.getElementById('cardBrand');
  
  
  if (cardNumberInput) {
    cardNumberInput.addEventListener('input', function(e) {
      let value = e.target.value.replace(/\D/g, '');
      
      
      if (/^4/.test(value)) {
        cardBrand.className = 'card-brand show visa';
        cardBrand.textContent = 'Visa';
      } else if (/^5[1-5]/.test(value)) {
        cardBrand.className = 'card-brand show mastercard';
        cardBrand.textContent = 'MasterCard';
      } else if (/^2/.test(value)) {
        cardBrand.className = 'card-brand show mir';
        cardBrand.textContent = 'Мир';
      } else {
        cardBrand.className = 'card-brand';
        cardBrand.textContent = '';
      }
      
      
      if (value.length > 16) value = value.slice(0, 16);
      
      let formattedValue = '';
      for (let i = 0; i < value.length; i++) {
        if (i > 0 && i % 4 === 0) formattedValue += ' ';
        formattedValue += value[i];
      }
      
      e.target.value = formattedValue;
    });
  }
  
  
  if (cardExpiryInput) {
    cardExpiryInput.addEventListener('input', function(e) {
      let value = e.target.value.replace(/\D/g, '');
      if (value.length > 4) value = value.slice(0, 4);
      
      if (value.length > 2) {
        e.target.value = value.slice(0, 2) + '/' + value.slice(2);
      } else {
        e.target.value = value;
      }
    });
  }
  
  
  if (cardCvcInput) {
    cardCvcInput.addEventListener('input', function(e) {
      e.target.value = e.target.value.replace(/\D/g, '').slice(0, 3);
    });
  }
  
  
  if (cardHolderInput) {
    cardHolderInput.addEventListener('input', function(e) {
      e.target.value = e.target.value.toUpperCase();
    });
  }
  
  
  const paymentForm = document.getElementById('paymentForm');
  if (paymentForm) {
    paymentForm.addEventListener('submit', function(e) {
      e.preventDefault();
      
     
      if (!validateCardForm()) return;
      
     
      const amount = document.getElementById('amountInput').value;
      simulatePayment(amount);
    });
  }
  
  
  document.querySelectorAll('.amount-btn').forEach(btn => {
    btn.addEventListener('click', function() {
      document.querySelectorAll('.amount-btn').forEach(b => b.classList.remove('active'));
      this.classList.add('active');
      document.getElementById('amountInput').value = this.dataset.amount;
    });
  });
}
function validateCardForm() {
  const cardNumber = document.getElementById('cardNumberInput').value.replace(/\s/g, '');
  const cardHolder = document.getElementById('cardHolderInput').value;
  const cardExpiry = document.getElementById('cardExpiryInput').value;
  const cardCvc = document.getElementById('cardCvcInput').value;
  
  if (cardNumber.length !== 16) {
    showToast('Номер карты должен содержать 16 цифр');
    return false;
  }
  
  if (!cardHolder || cardHolder.length < 3) {
    showToast('Введите имя владельца карты');
    return false;
  }
  
  if (!cardExpiry || !/^\d{2}\/\d{2}$/.test(cardExpiry)) {
    showToast('Введите корректный срок действия (ММ/ГГ)');
    return false;
  }
  
  if (!cardCvc || cardCvc.length !== 3) {
    showToast('Введите корректный CVC код');
    return false;
  }
  
  return true;
}
function simulatePayment(amount) {
  showToast('Обработка платежа...');
  
  setTimeout(() => {
    
    const currentBalance = parseInt(  '0');
    const newBalance = currentBalance + parseInt(amount);
   
    document.getElementById('balance').textContent = newBalance;
    
    
    document.getElementById('payment-success').classList.add('show');
    
    
    setTimeout(() => {
      document.getElementById('payment-success').classList.remove('show');
      hideAddCardModal();
      hidePaymentPage();
    }, 3000);
    
    triggerVibration();
  }, 2000);
}
function triggerVibration() {
  if (navigator.vibrate) {
    navigator.vibrate(50);
  }
}
function handleBackButton() {
  const pages = [
    'main-page', 'cabinet-page', 'treasure-page', 'storage-page', 
    'payment-page', 'expenses-page', 'profile-page'
  ];
  
  
  let currentPage = null;
  for (const pageId of pages) {
    const page = document.getElementById(pageId);
    if (page && page.style.display !== 'none') {
      currentPage = pageId;
      break;
    }
  }
  
  switch(currentPage) {
    case 'cabinet-page':
    case 'treasure-page':
    case 'storage-page':
      showPage(mainPage);
      break;
    case 'payment-page':
      hidePaymentPage();
      break;
    case 'expenses-page':
      hideExpensesPage();
      break;
    case 'profile-page':
      hideProfilePage();
      break;
    default:
     
      if (window.Telegram?.WebApp?.close) {
        Telegram.WebApp.close();
      }
  }
}
if (window.Telegram?.WebApp?.BackButton) {
  Telegram.WebApp.BackButton.onClick(handleBackButton);
}
document.addEventListener('DOMContentLoaded', function() {
  initUserData();
  initSwipeHandlers();
  initPaymentPage();
  
  
  if (document.getElementById('storage-page').style.display !== 'none') {
    initStoragePage();
  }
});
function forceRefreshCart() {
    console.log("🔄 Принудительное обновление корзины");
    loadCartFromBackend();
}
function initApp() {
    console.log('Инициализация приложения');
    
    if (window.Telegram && Telegram.WebApp) {
        Telegram.WebApp.ready();
        Telegram.WebApp.expand();
        
        
        setTimeout(loadCartFromBackend, 1000);
         preloadProductsStyles();
    }
}
document.addEventListener('DOMContentLoaded', initApp);
let paymentCards = [];
let selectedCardIndex = 0;
let exchangeRate = 75;
function initPaymentPage() {
  loadPaymentCards();
  setupPaymentEventListeners();
}
function loadPaymentCards() {
  const storedCards = localStorage.getItem('paymentCards');
  paymentCards = storedCards ? JSON.parse(storedCards) : [
    { 
      id: '1', 
      number: '•••• •••• •••• 3456', 
      holder: 'IVAN IVANOV', 
      expiry: '09/27', 
      brand: 'VISA',
      cvc: '123'
    }
  ];
}
function setupPaymentEventListeners() {
  
  const topUpButton = document.querySelector('.cabinet-card .card-header button');
  if (topUpButton) {
    topUpButton.addEventListener('click', function(e) {
      e.preventDefault();
      showPaymentPage();
    });
  }
  document.getElementById('saveCardBtn')?.addEventListener('click', saveCard);
  document.getElementById('deleteCardBtn')?.addEventListener('click', deleteCard);
  document.getElementById('cardNumberInput')?.addEventListener('input', formatCardNumber);
  document.getElementById('cardExpiryInput')?.addEventListener('input', formatExpiry);
  
  
  document.querySelectorAll('.payment-quick-amounts button').forEach(btn => {
    btn.addEventListener('click', () => {
      const amount = parseInt(btn.textContent);
      setAmount(amount);
    });
  });
  document.getElementById('amount-input')?.addEventListener('input', updatePaymentAmounts);
}
function initPaymentCarousel() {
  const carousel = document.getElementById('payment-cards');
  if (!carousel) return;
  
  carousel.innerHTML = '';
  
  paymentCards.forEach((card, index) => {
    const cardElement = document.createElement('div');
    cardElement.className = 'payment-card-container';
    cardElement.innerHTML = `
      <div class="payment-card" data-index="${index}">
        <div class="payment-card-front">
          <div class="top">
            <div class="payment-chip">💳</div>
            <div class="payment-network">${card.brand}</div>
          </div>
          <div class="payment-number">${card.number}</div>
          <div class="payment-holder">${card.holder} ${card.expiry}</div>
        </div>
        <div class="payment-card-back">
          <div class="payment-card-cvc">${card.cvc}</div>
        </div>
      </div>
    `;
    carousel.appendChild(cardElement);
    
    // Анимация появления
    setTimeout(() => {
      cardElement.classList.add('visible');
    }, index * 100);
  });
}
function formatCardNumber(e) {
  const input = e.target;
  let value = input.value.replace(/\D/g, '');
  
  if (value.length > 16) {
    value = value.slice(0, 16);
  }
  
  
  const formatted = value.replace(/(\d{4})/g, '$1 ').trim();
  input.value = formatted;
  
  
  detectCardBrand(value);
}
function formatExpiry(e) {
  const input = e.target;
  let value = input.value.replace(/\D/g, '');
  
  if (value.length > 4) {
    value = value.slice(0, 4);
  }
  
  if (value.length > 2) {
    input.value = value.slice(0, 2) + '/' + value.slice(2);
  } else {
    input.value = value;
  }
}
function detectCardBrand(cardNumber) {
  const brandElement = document.getElementById('cardBrand');
  if (!brandElement) return;
  
  const firstDigit = cardNumber.charAt(0);
  let brand = '';
  
  switch (firstDigit) {
    case '4': brand = 'VISA'; break;
    case '5': brand = 'MASTERCARD'; break;
    case '3': brand = 'AMEX'; break;
    case '2': brand = 'MIR'; break;
    default: brand = '';
  }
  
  brandElement.textContent = brand;
  brandElement.classList.toggle('show', brand !== '');
}
function saveCard() {
  const number = document.getElementById('cardNumberInput').value.trim();
  const holder = document.getElementById('cardHolderInput').value.trim().toUpperCase();
  const expiry = document.getElementById('cardExpiryInput').value.trim();
  const cvc = document.getElementById('cardCvcInput').value.trim();
  const brand = document.getElementById('cardBrand').textContent || 'UNKNOWN';
  if (number.replace(/\D/g, '').length < 16) {
    alert('Введите корректный номер карты (16 цифр)');
    return;
  }
  
  if (!holder) {
    alert('Введите имя держателя карты');
    return;
  }
  
  if (!expiry || !/^\d{2}\/\d{2}$/.test(expiry)) {
    alert('Введите срок действия в формате MM/YY');
    return;
  }
  
  if (!cvc || cvc.length < 3) {
    alert('Введите корректный CVC/CVV код');
    return;
  }
  
  const maskedNumber = '•••• •••• •••• ' + number.slice(-4);
  
  const newCard = {
    id: Date.now().toString(),
    number: maskedNumber,
    holder: holder,
    expiry: expiry,
    brand: brand,
    cvc: cvc,
    fullNumber: number.replace(/\D/g, '')
  };
  
  paymentCards.push(newCard);
  localStorage.setItem('paymentCards', JSON.stringify(paymentCards));
  
  initPaymentCarousel();
  hideAddCardModal();
  triggerVibration();
  
  alert('Карта успешно добавлена!');
}
function deleteCard() {
  const number = document.getElementById('cardNumberInput').value.replace(/\D/g, '');
  const cardIndex = paymentCards.findIndex(card => card.fullNumber === number);
  
  if (cardIndex >= 0) {
    paymentCards.splice(cardIndex, 1);
    localStorage.setItem('paymentCards', JSON.stringify(paymentCards));
    initPaymentCarousel();
    hideAddCardModal();
    triggerVibration();
    alert('Карта удалена');
  } else {
    alert('Карта не найдена');
  }
}
function setAmount(amount) {
  document.getElementById('amount-input').value = amount;
  updatePaymentAmounts();
  triggerVibration();
}
function updatePaymentAmounts() {
  const amount = parseFloat(document.getElementById('amount-input').value) || 0;
  const commissionRate = calculateCommission(amount);
  const commission = amount * commissionRate;
  const netAmount = amount - commission;
  
  document.getElementById('payment-amount').textContent = `${amount} P`;
  document.getElementById('commission').textContent = `${(commissionRate * 100).toFixed(1)}%`;
  document.getElementById('net-amount').textContent = `${netAmount.toFixed(2)} P`;
}
function calculateCommission(amount) {
  if (amount <= 1000) return 0.03;
  if (amount <= 5000) return 0.025;
  return 0.02;
}
function startVoiceInput() {
  if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
    const recognition = new (window.SpeechRecognition || window.webkitSpeechRecognition)();
    recognition.lang = 'ru-RU';
    recognition.onresult = function(event) {
      const transcript = event.results[0][0].transcript;
      const amount = parseFloat(transcript.replace(',', '.').replace(/[^\d.]/g, ''));
      if (!isNaN(amount)) {
        setAmount(amount);
      }
    };
    recognition.start();
    triggerVibration();
  } else {
    alert('Голосовой ввод не поддерживается вашим браузером');
  }
}
function processPayment() {
  const amount = parseFloat(document.getElementById('amount-input').value);
  
  if (!amount || amount <= 0) {
    alert('Введите корректную сумму');
    return;
  }
  
  if (paymentCards.length === 0) {
    alert('Добавьте карту для оплаты');
    return;
  }
  
  
  const payButton = document.querySelector('.payment-pay');
  payButton.classList.add('loading');
  
  
  setTimeout(() => {
    payButton.classList.remove('loading');
    showPaymentSuccess(amount);
  }, 2000);
}
function showPaymentSuccess(amount) {
  alert(`Платеж на ${amount} P успешно выполнен!`);
  
  
  updateUserBalance(amount);
  
 
  showPage(cabinetPage);
}
function updateUserBalance(amount) {
  const currentBalance = parseFloat(  '0');
  const newBalance = currentBalance + amount;
  
  document.getElementById('balance').textContent = newBalance.toFixed(2);
}
function selectPaymentMethod(method) {
  hidePaymentModal();
  alert(`Выбран способ оплаты: ${method}`);
  
}
function showCardModal() {
  document.getElementById('card-modal').classList.add('show');
  document.getElementById('cardNumberInput').focus();
  
  document.getElementById('cardNumberInput').value = '';
  document.getElementById('cardHolderInput').value = '';
  document.getElementById('cardExpiryInput').value = '';
  document.getElementById('cardCvcInput').value = '';
  document.getElementById('cardBrand').textContent = '';
  document.getElementById('cardBrand').classList.remove('show');
  document.getElementById('deleteCardBtn').style.display = 'none';
  triggerVibration();
}
function hideAddCardModal() {
  document.getElementById('card-modal').classList.remove('show');
}
function hideSuccessModal() {
  document.getElementById('success-modal').classList.remove('show');
}
document.getElementById('saveCardBtn').addEventListener('click', saveCard);
document.getElementById('deleteCardBtn').addEventListener('click', deleteCard);
document.getElementById('cardNumberInput').addEventListener('input', formatCardNumber);
document.getElementById('cardExpiryInput').addEventListener('input', formatExpiry);
function addNewCard() {
  showCardModal();
}
function showPaymentModal() {
  document.getElementById('payment-modal').classList.add('show');
}
function hidePaymentModal() {
  document.getElementById('payment-modal').classList.remove('show');
}
let startY, currentY, isSwipingUp = false;
let productsPageVisible = false;
let catalogAnimating = false;
let pendingCatalogOpen = false;
let catalogOpenTime = 0; // Время открытия каталога
let catalogHasScrolled = false; // Флаг прокрутки каталога
const productsPage = document.getElementById('products-page');
const bottomNav = document.querySelector('.bottom-nav');
const CATALOG_ANIM_MS = 200; // Быстрая анимация закрытия
const CATALOG_ANIM_EASE = 'cubic-bezier(0.4, 0.0, 0.2, 1)'; // Плавный easing для быстрого закрытия
const CATALOG_OPEN_PROTECTION_TIME = 1500; // Время защиты от закрытия после открытия (мс)

// Делаем переменные глобальными для доступа из других модулей
window.catalogOpenTime = catalogOpenTime;
window.catalogHasScrolled = catalogHasScrolled;
window.CATALOG_OPEN_PROTECTION_TIME = CATALOG_OPEN_PROTECTION_TIME;

function isMainPageActive() {
    const main = document.getElementById('main-page');
    return main && getComputedStyle(main).display !== 'none';
}
if (document.getElementById('main-page')) {
    document.getElementById('main-page').addEventListener('touchstart', (e) => {
        if (!isMainPageActive()) return;
        if (window.scrollY <= 0 && !productsPageVisible) {
            startY = e.touches[0].clientY;
            isSwipingUp = true;
        }
    }, { passive: true });
    document.getElementById('main-page').addEventListener('touchmove', (e) => {
        if (!isMainPageActive()) return;
        if (!isSwipingUp) return;
        
        currentY = e.touches[0].clientY;
        const deltaY = startY - currentY;
        
        if (deltaY > 50) {
            e.preventDefault();
            showProductsPage();
            isSwipingUp = false;
        }
    }, { passive: false });
}
function showProductsPage() {
    console.log("🔼 Opening products page");
    if (!isMainPageActive()) return;
    if (!canOpenShopFromMain()) return;
    if (catalogAnimating) {
        pendingCatalogOpen = true;
        return;
    }

    // УСТАНАВЛИВАЕМ ЗАЩИТУ СРАЗУ, ДО ОТКРЫТИЯ КАТАЛОГА
    catalogOpenTime = Date.now(); // Запоминаем время открытия
    catalogHasScrolled = false; // Сбрасываем флаг прокрутки
    window.catalogOpenTime = catalogOpenTime; // Глобальная переменная
    window.catalogHasScrolled = catalogHasScrolled; // Глобальная переменная
    window.__catalogProtectionActive = true; // Флаг защиты
    window.__catalogProtectionTimer = null; // Таймер защиты
    
    console.log("🛡️ Защита каталога активирована");
    
    // Функция для продления защиты
    const extendProtection = () => {
        if (window.__catalogProtectionTimer) {
            clearTimeout(window.__catalogProtectionTimer);
        }
        window.__catalogProtectionActive = true;
        window.__catalogProtectionTimer = setTimeout(() => {
            window.__catalogProtectionActive = false;
            console.log("🛡️ Защита каталога отключена");
        }, CATALOG_OPEN_PROTECTION_TIME);
    };
    window.__extendCatalogProtection = extendProtection;
    
    // Отключаем защиту через 1500ms
    window.__catalogProtectionTimer = setTimeout(() => {
        window.__catalogProtectionActive = false;
        console.log("🛡️ Защита каталога отключена");
    }, CATALOG_OPEN_PROTECTION_TIME);

    // сброс и плавное открытие снизу
    if (productsPage) {
        productsPage.classList.remove('open', 'catalog-anim', 'catalog-hidden');
        productsPage.style.display = 'block';
        productsPage.style.transition = 'none';
        productsPage.style.transform = 'translate3d(0, 100%, 0)';
        productsPage.getBoundingClientRect(); // force reflow
        productsPage.style.transition = `transform ${CATALOG_ANIM_MS}ms ${CATALOG_ANIM_EASE}`;
    }

    catalogAnimating = true;
    productsPageVisible = true;
    
    // Отслеживаем прокрутку каталога - только при реальной прокрутке отключаем защиту
    const feed = document.getElementById('productsFeed');
    if (feed) {
        const checkScroll = () => {
            if (feed.scrollTop > 1) {
                catalogHasScrolled = true;
                window.catalogHasScrolled = true;
                // НЕ отключаем защиту сразу - она отключится через 500ms автоматически
                feed.removeEventListener('scroll', checkScroll);
            }
        };
        feed.addEventListener('scroll', checkScroll, { passive: true });
    }
    
    // Отслеживаем клики на элементы каталога - при клике считаем что пользователь взаимодействует
    // Устанавливаем обработчик сразу, без задержки
    const catalogPage = document.getElementById('products-page');
    if (catalogPage) {
        const handleCatalogInteraction = (e) => {
            // НЕ отключаем защиту при клике на защищенные элементы
            // Защита отключается только при реальной прокрутке или через таймаут
            const protectedSelectors = [
                '.search-input', '.search-container', '.filter-chip', '.category-item',
                '.filters-compact', '.catalog-nav', '.product-card', '.product-card-ios',
                '.shop-card', 'button', 'input', 'select', 'a', 'label', '#searchInputProducts'
            ];
            const isProtected = protectedSelectors.some(sel => e.target.closest(sel));
            
            // При клике на защищенный элемент ПРОДЛЕВАЕМ защиту
            if (isProtected) {
                console.log("🛡️ Клик на защищенный элемент - продлеваем защиту");
                // Продлеваем защиту при клике на защищенные элементы
                if (window.__extendCatalogProtection) {
                    window.__extendCatalogProtection();
                }
                return; // Не меняем catalogHasScrolled
            }
            
            // Для остальных элементов считаем что пользователь взаимодействует
            catalogHasScrolled = true;
            window.catalogHasScrolled = true;
        };
        catalogPage.addEventListener('click', handleCatalogInteraction, { once: false, capture: true });
        catalogPage.addEventListener('touchstart', handleCatalogInteraction, { once: false, capture: true });
    }
    
    if (bottomNav) {
        bottomNav.style.transition = `transform ${CATALOG_ANIM_MS}ms ${CATALOG_ANIM_EASE}`;
        bottomNav.style.transform = 'translateY(100%)';
    }
    
    if (productsPage) {
        productsPage.classList.remove('catalog-hidden');
        productsPage.classList.add('catalog-anim');
        productsPage.style.setProperty('--catalog-anim-duration', `${CATALOG_ANIM_MS}ms`);
        productsPage.style.setProperty('--catalog-anim-ease', CATALOG_ANIM_EASE);
        productsPage.style.transform = 'translate3d(0, 100%, 0)';
        productsPage.style.transitionProperty = 'transform';
        productsPage.style.display = 'block';
        productsPage.classList.remove('open');
        productsPage.getBoundingClientRect();
        requestAnimationFrame(() => {
            productsPage.classList.add('open');
            productsPage.style.transform = '';
            
            const cartIcon = document.getElementById('cartIcon');
            if (cartIcon) cartIcon.style.display = 'flex';
        });
    }
    
   
    loadProductsData();
    
    if (typeof triggerVibration === 'function') {
        triggerVibration();
    }
    const finishOpen = () => {
        catalogAnimating = false;
        pendingCatalogOpen = false;
        if (productsPage) productsPage.style.transitionProperty = '';
    };
    setTimeout(finishOpen, CATALOG_ANIM_MS + 30);
}
function hideProductsPage() {
    console.log("🔽 Closing products page");
    
    // ЗАЩИТА ТОЛЬКО ДЛЯ СВАЙПА - здесь не проверяем, разрешаем закрытие
    // Защита работает только в обработчиках touchstart/touchend для свайпа
    
    productsPageVisible = false;
    const SCROLL_CLOSE_LIMIT = 10;
    if (feedGlobal) {
        const scrollNow = Math.round(feedGlobal.scrollTop || 0);
        if (scrollNow > SCROLL_CLOSE_LIMIT || window.__feedAtTop === false) {
            window.__catalogSwipeClosing = false;
            productsPageVisible = true;
            return;
        }
    }
    if (window.__catalogSwipeClosing) {
        const feed = document.getElementById('productsFeed');
        const feedScroll = feed ? Math.round(feed.scrollTop || 0) : 0;
        if (feedScroll > SCROLL_CLOSE_LIMIT) {
            window.__catalogSwipeClosing = false;
            productsPageVisible = true;
            return;
        }
        window.__catalogSwipeClosing = false;
        if (productsPage) {
            // Быстрая плавная анимация закрытия
            productsPage.classList.remove('open', 'catalog-anim');
            productsPage.style.opacity = '1';
            productsPage.style.transition = `transform ${CATALOG_ANIM_MS}ms ${CATALOG_ANIM_EASE}`;
            productsPage.style.transform = 'translateY(100%)';
            
            setTimeout(() => {
                productsPage.style.display = 'none';
                productsPage.classList.add('catalog-hidden');
                productsPage.style.transition = '';
            }, CATALOG_ANIM_MS);
        }
        catalogAnimating = false;
        pendingCatalogOpen = false;

        const cartIcon = document.getElementById('cartIcon');
        if (cartIcon) cartIcon.style.display = 'none';
        if (bottomNav) {
            bottomNav.style.transition = `transform ${CATALOG_ANIM_MS}ms ${CATALOG_ANIM_EASE}`;
            bottomNav.style.transform = 'translateY(0)';
        }
        if (typeof triggerVibration === 'function') {
            triggerVibration();
        }
        return;
    }

    if (catalogAnimating) return;
    catalogAnimating = true;
    
    if (productsPage) {
        productsPage.classList.remove('open', 'catalog-hidden', 'catalog-anim');
        productsPage.style.display = 'block';
        
        // Убираем opacity из анимации, оставляем только transform для плавности
        productsPage.style.opacity = '1';
        productsPage.style.transition = 'none';
        productsPage.style.transform = 'translateY(0)';
        
        // Принудительный reflow для плавной анимации
        productsPage.getBoundingClientRect();

        // Быстрая плавная анимация закрытия сверху вниз
        productsPage.style.transition = `transform ${CATALOG_ANIM_MS}ms ${CATALOG_ANIM_EASE}`;
        requestAnimationFrame(() => {
            productsPage.style.transform = 'translateY(100%)';
        });
        
        const onDone = () => {
            productsPage.removeEventListener('transitionend', onDone);
            productsPage.style.display = 'none';
            productsPage.classList.add('catalog-hidden');
            productsPage.classList.remove('catalog-anim');
            productsPage.style.transition = '';
            productsPage.style.transform = 'translateY(100%)';
            productsPage.style.opacity = '1';
            catalogAnimating = false;
            if (pendingCatalogOpen) {
                pendingCatalogOpen = false;
                showProductsPage();
            }
        };
        productsPage.addEventListener('transitionend', onDone);
        // Уменьшаем таймаут для более быстрого закрытия
        setTimeout(onDone, CATALOG_ANIM_MS + 20);
    }
    
    const cartIcon = document.getElementById('cartIcon');
    if (cartIcon) cartIcon.style.display = 'none';
    
    if (bottomNav) {
        bottomNav.style.transition = `transform ${CATALOG_ANIM_MS}ms ${CATALOG_ANIM_EASE}`;
        requestAnimationFrame(() => {
            bottomNav.style.transform = 'translateY(0)';
        });
    }
    
    if (typeof triggerVibration === 'function') {
        triggerVibration();
    }
}

// Финальная защита каталога: переопределяем hideProductsPage без "closing" блёков
document.addEventListener('DOMContentLoaded', () => {
    const cleanHide = function() {
        // Проверка: если каталог открыт недавно и не было прокрутки - блокируем закрытие
        const timeSinceOpen = Date.now() - (window.catalogOpenTime || 0);
        const feed = document.getElementById('productsFeed');
        const feedScroll = feed ? Math.round(feed.scrollTop || 0) : 0;
        const hasScrolled = window.catalogHasScrolled !== undefined ? window.catalogHasScrolled : false;
        
        if (timeSinceOpen < CATALOG_OPEN_PROTECTION_TIME && feedScroll <= 1 && !hasScrolled) {
            console.log("🚫 Блокируем закрытие каталога в cleanHide - недавно открыт и нет прокрутки");
            productsPageVisible = true;
            catalogAnimating = false;
            return;
        }
        
        if (feed && Math.round(feed.scrollTop || 0) > 1) {
            window.__catalogSwipeClosing = false;
            productsPageVisible = true;
            catalogAnimating = false;
            return;
        }
        productsPageVisible = false;
        if (catalogAnimating) return;
        catalogAnimating = true;

        if (productsPage) {
            productsPage.classList.remove('open', 'catalog-hidden', 'catalog-anim');
            productsPage.style.display = 'block';
            productsPage.style.transition = 'none';
            productsPage.style.transform = 'translate3d(0, 0, 0)';
            productsPage.style.opacity = '1';
            productsPage.getBoundingClientRect();

            productsPage.classList.add('catalog-anim');
            productsPage.style.setProperty('--catalog-anim-duration', `${CATALOG_ANIM_MS}ms`);
            productsPage.style.setProperty('--catalog-anim-ease', CATALOG_ANIM_EASE);
            productsPage.style.transitionProperty = 'transform';
            productsPage.style.transitionDuration = `${CATALOG_ANIM_MS}ms`;
            productsPage.style.transitionTimingFunction = CATALOG_ANIM_EASE;

            requestAnimationFrame(() => {
                productsPage.classList.remove('open');
                productsPage.style.transform = 'translate3d(0, 100%, 0)';
            });

            const onDone = () => {
                productsPage.removeEventListener('transitionend', onDone);
                productsPage.style.display = 'none';
                productsPage.classList.add('catalog-hidden');
                productsPage.classList.remove('catalog-anim');
                productsPage.style.transitionProperty = '';
                productsPage.style.transitionDuration = '';
                productsPage.style.transitionTimingFunction = '';
                productsPage.style.transform = 'translate3d(0, 100%, 0)';
                productsPage.style.opacity = '1';
                catalogAnimating = false;
                if (pendingCatalogOpen) {
                    pendingCatalogOpen = false;
                    showProductsPage();
                }
            };
            productsPage.addEventListener('transitionend', onDone);
            setTimeout(onDone, CATALOG_ANIM_MS + 60);
        }

        const cartIcon = document.getElementById('cartIcon');
        if (cartIcon) cartIcon.style.display = 'none';

        if (bottomNav) {
            bottomNav.style.transition = `transform ${CATALOG_ANIM_MS}ms ${CATALOG_ANIM_EASE}`;
            requestAnimationFrame(() => {
                bottomNav.style.transform = 'translateY(0)';
            });
        }
    };

    window.hideProductsPage = cleanHide;
});
async function loadProductsData(category = 'all', searchQuery = '') {
    console.log("🔄 Loading products data");
    
    const productsFeed = document.getElementById('productsFeed');
    if (!productsFeed) {
        console.error("❌ Products feed container not found");
        return;
    }
    
    
    productsFeed.innerHTML = `
        <div class="loading-spinner">
            <i class="fas fa-spinner fa-spin"></i>
            <p>Загрузка товаров...</p>
        </div>
    `;
    
    try {
        let productsToShow = [];
        
        
        try {
            const response = await fetch(`${(window.BACKEND_URL || BACKEND_URL)}/products`);
            if (response.ok) {
                const backendProducts = await response.json();
                productsToShow = backendProducts;
                console.log("✅ Products loaded from backend:", productsToShow.length);
            } else {
                throw new Error("Backend not available");
            }
        } catch (error) {
            
            console.log("⚠️ Using local products data");
            productsToShow = productsData;
        }
        
        
        if (category !== 'all') {
            productsToShow = productsToShow.filter(product => 
                product.category === category
            );
        }
        
        
        if (searchQuery.trim() !== '') {
            const query = searchQuery.toLowerCase();
            productsToShow = productsToShow.filter(product =>
                product.title.toLowerCase().includes(query) ||
                product.description.toLowerCase().includes(query)
            );
        }
        
       
        if (currentSort === 'priceAsc') {
            productsToShow.sort((a, b) => a.price - b.price);
        } else if (currentSort === 'priceDesc') {
            productsToShow.sort((a, b) => b.price - a.price);
        } else if (currentSort === 'ratingDesc') {
            productsToShow.sort((a, b) => b.rating - a.rating);
        }
        
        
        renderProducts(productsToShow);
        
    } catch (error) {
        console.error("❌ Error loading products:", error);
        productsFeed.innerHTML = `
            <div class="error-state">
                <i class="fas fa-exclamation-triangle"></i>
                <h3>Ошибка загрузки товаров</h3>
                <p>Попробуйте обновить страницу</p>
            </div>
        `;
    }
}
function renderProducts(productsList) {
    const productsFeed = document.getElementById('productsFeed');
    if (!productsFeed) return;
    
    
    const compactStyles = `
        #productsFeed {
            display: grid;
            grid-template-columns: repeat(2, 1fr);
            gap: 12px;
            padding: 10px;
        }
        
        .product-card {
            background: rgba(255, 255, 255, 0.1);
            border-radius: 12px;
            overflow: hidden;
            backdrop-filter: blur(10px);
            border: 1px solid rgba(255, 255, 255, 0.1);
            transition: transform 0.2s ease;
            display: flex;
            flex-direction: column;
            height: auto;
            min-height: 100px;
        }
        
        .product-card:active {
            transform: scale(0.97);
        }
        
        .product-image-container {
            position: relative;
            width: 100%;
            height: 120px;
            overflow: hidden;
        }
        
        .product-image {
            width: 100%;
            height: 100%;
            object-fit: cover;
            background: #2c3155;
        }
        
        .in-cart-badge {
            position: absolute;
            top: 8px;
            right: 8px;
            background: #d4af37;
            color: white;
            padding: 4px 8px;
            border-radius: 10px;
            font-size: 11px;
            font-weight: 500;
            z-index: 2;
        }
        
        .product-content {
            padding: 10px;
            display: flex;
            flex-direction: column;
            flex-grow: 1;
        }
        
        .product-title {
            font-size: 13px;
            font-weight: 600;
            margin-bottom: 6px;
            line-height: 1.3;
            display: -webkit-box;
            -webkit-line-clamp: 2;
            -webkit-box-orient: vertical;
            overflow: hidden;
            height: 34px;
        }
        
        .product-price {
            font-size: 15px;
            font-weight: 700;
            color: #fff;
            margin-bottom: 8px;
        }
        
        .add-to-cart-btn {
            background: linear-gradient(000000);
            color: white;
            border: none;
            padding: 8px;
            border-radius: 10px;
            font-weight: 600;
            font-size: 13px;
            cursor: pointer;
            margin-top: auto;
            transition: all 0.2s ease;
        }
        
        .add-to-cart-btn.in-cart {
            background: #d4af37;
        }
        
        @media (min-width: 768px) {
            #productsFeed {
                grid-template-columns: repeat(3, 1fr);
            }
        }
        
        @media (max-width: 380px) {
            #productsFeed {
                grid-template-columns: 1fr;
            }
        }
        
        .empty-state {
            text-align: center;
            padding: 40px;
            color: #666;
            grid-column: 1 / -1;
        }
        
        .empty-state i {
            font-size: 40px;
            margin-bottom: 15px;
        }
    `;
    
    
    if (!document.getElementById('compact-products-styles')) {
        const style = document.createElement('style');
        style.id = 'compact-products-styles';
        style.textContent = compactStyles;
        document.head.appendChild(style);
    }
    
    
    productsFeed.classList.add('products-grid-container');
    
    
    productsFeed.innerHTML = '';
    
    if (!productsList || productsList.length === 0) {
        productsFeed.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-search"></i>
                <h3>Клады не найдены</h3>
                <p>Попробуйте изменить поиск или категорию</p>
            </div>
        `;
        return;
    }
    
    
    productsList.forEach((product, index) => {
        const cartItem = window.cart.find(item => item.productId == product.id);
        const quantityInCart = cartItem ? cartItem.quantity : 0;
        const inCart = quantityInCart > 0;
        
        const productCard = document.createElement('div');
        productCard.className = 'product-card';
        
        productCard.innerHTML = `
            <div class="product-image-container">
                <img src="${product.image}" class="product-image" alt="${product.title}" onerror="this.style.display='none'; this.parentNode.innerHTML='<i class=\"fas fa-image\" style=\"font-size:40px;color:#ff9a3d\"></i>';">
                ${quantityInCart > 0 ? `<div class="in-cart-badge">${quantityInCart} в складе</div>` : ''}
            </div>
            <div class="product-content">
                <div class="product-title">${product.title}</div>
                <div class="product-price">${product.price.toLocaleString()} ₽</div>
                <button class="add-to-cart-btn ${inCart ? 'in-cart' : ''}" 
                        onclick="addToCart(${product.id})">
                    ${inCart ? '✓ В складе' : 'В склад'}
                </button>
            </div>
        `;
        
        productCard.addEventListener('click', (e) => {
            if (!e.target.classList.contains('add-to-cart-btn')) {
                showProductModal(product);
            }
        });
        
        productsFeed.appendChild(productCard);
    });
}
function preloadProductsStyles() {
    const compactStyles = `
        #productsFeed {
            display: grid;
            grid-template-columns: repeat(2, 1fr);
            gap: 12px;
            padding: 10px;
        }
        
        .product-card {
            background: rgba(255, 255, 255, 0.1);
            border-radius: 12px;
            overflow: hidden;
            backdrop-filter: blur(10px);
            border: 1px solid rgba(255, 255, 255, 0.1);
            display: flex;
            flex-direction: column;
            height: auto;
            min-height: 220px;
        }
        
       
    `;
    
    if (!document.getElementById('preload-products-styles')) {
        const style = document.createElement('style');
        style.id = 'preload-products-styles';
        style.textContent = compactStyles;
        document.head.appendChild(style);
    }
}
if (productsPage) {
    let productsStartY = 0;
    let productsCurrentY = 0;
    let isProductsSwiping = false;
    
    // Обработчики свайпа для закрытия каталога отключены - каталог закрывается только через кнопку
    // productsPage.addEventListener('touchstart', function(e) {
    //     
    //     if (productsPageVisible && this.scrollTop <= 10) {
    //         productsStartY = e.touches[0].clientY;
    //         isProductsSwiping = true;
    //     }
    // }, { passive: true });
    // productsPage.addEventListener('touchmove', function(e) {
    //     if (!isProductsSwiping || !productsPageVisible) return;
    //     
    //     
    //     if (this.scrollTop > 0) {
    //         isProductsSwiping = false;
    //         this.style.opacity = '1';
    //         return;
    //     }
    //     
    //     productsCurrentY = e.touches[0].clientY;
    //     const deltaY = productsCurrentY - productsStartY;
    //     
    //     
    //     if (deltaY < 0) {
    //         isProductsSwiping = false;
    //         this.style.opacity = '1';
    //         return;
    //     }
    //     
    //     
    //     if (this.scrollTop <= 10 && deltaY > 0) {
    //         e.preventDefault();
    //         this.style.opacity = String(1 - deltaY / 300);
    //     }
    // }, { passive: false });
    // productsPage.addEventListener('touchend', function() {
    //     if (!isProductsSwiping || !productsPageVisible) return;
    //     
    //     const deltaY = productsCurrentY - productsStartY;
    //     
    //     if (this.scrollTop <= 10 && deltaY > 100) {
    //         hideProductsPage();
    //     } else {
    //         this.style.opacity = '1';
    //     }
    //     
    //     isProductsSwiping = false;
    // });
}
function disableProductCardsSwipe() {
    const productCards = document.querySelectorAll('.product-card');
    productCards.forEach(card => {
        card.addEventListener('touchstart', function(e) {
            
        });
    });
}
const swipeHintStyles = `
    .swipe-hint {
        position: fixed;
        bottom: 70px;
        left: 50%;
        transform: translateX(-50%);
        background: rgba(0, 0, 0, 0.8);
        color: white;
        padding: 10px 20px;
        border-radius: 25px;
        font-size: 14px;
        z-index: 1000;
        opacity: 0;
        transition: opacity 0.5s ease;
        pointer-events: none;
        text-align: center;
    }
    
    .swipe-hint.show {
        opacity: 1;
    }
    
    .swipe-hint-icon {
        display: block;
        font-size: 20px;
        margin-bottom: 5px;
        text-align: center;
    }
`;
if (!document.getElementById('swipe-hint-styles')) {
    const style = document.createElement('style');
    style.id = 'swipe-hint-styles';
    style.textContent = swipeHintStyles;
    document.head.appendChild(style);
}
function showSwipeHint(message) {
    let hint = document.getElementById('swipe-hint');
    if (!hint) {
        hint = document.createElement('div');
        hint.id = 'swipe-hint';
        hint.className = 'swipe-hint';
        document.body.appendChild(hint);
    }
    
    hint.innerHTML = `<div class="swipe-hint-icon">⬆️</div>${message}`;
    hint.classList.add('show');
    
    setTimeout(() => {
        hint.classList.remove('show');
    }, 3000);
}
document.addEventListener('DOMContentLoaded', function() {
    console.log("📱 Initializing swipe handlers...");
    
    
    if (productsPage) {
        productsPage.style.display = 'none';
    }
    
    
    setTimeout(() => {
        showSwipeHint('Свайп вверх для товаров');
    }, 2000);
    
    
    setTimeout(disableProductCardsSwipe, 1000);
    
    
    try {
        const savedCart = localStorage.getItem('userCart');
        if (savedCart) {
            const parsedCart = JSON.parse(savedCart);
            cart.length = 0;
            cart.push(...parsedCart);
            updateCartIconCount();
        }
    } catch (error) {
        console.error("❌ Error loading cart:", error);
        cart.length = 0;
    }
    
    if (window.Telegram && Telegram.WebApp) {
        console.log("🚀 Calling initUserData from second DOMContentLoaded");
        setTimeout(() => {
            initUserData();
        }, 800);
    }
});
window.showProductsPage = showProductsPage;
window.hideProductsPage = hideProductsPage;
const productsData = [
  { 
    id:1, 
    title:"Часы Premium Black", 
    image:"https://images.unsplash.com/photo-1524805444758-089113d48a6d?ixlib=rb-1.2.1&auto=format&fit=crop&w=600&q=80",
    description:"Роскошные черные часы с автоматическим механизмом.", 
    price:24990, 
    category:"watches", 
    rating:4.8, 
    reviews:24 
  },
  { 
    id:2, 
    title:"Наушники Pro Sound", 
    image:"https://images.unsplash.com/photo-1505740420928-5e560c06d30e?ixlib=rb-1.2.1&auto=format&fit=crop&w=600&q=80",
    description:"Беспроводные наушники с активным шумоподавлением.", 
    price:18990, 
    category:"headphones", 
    rating:4.5, 
    reviews:18 
  },
  { 
    id:3, 
    title:"Кольцо Diamond", 
    image:"https://images.unsplash.com/photo-1605100804763-247f67b3557e?ixlib=rb-1.2.1&auto=format&fit=crop&w=600&q=80",
    description:"Элегантное серебряное кольцо с бриллиантом.", 
    price:42500, 
    category:"jewelry", 
    rating:4.9, 
    reviews:32 
  },
  { 
    id:4, 
    title:"Умные часы Pro", 
    image:"https://images.unsplash.com/photo-1558379850-823f103f866a?ixlib=rb-1.2.1&auto=format&fit=crop&w=600&q=80",
    description:"Умные часы с функцией мониторинга здоровья.", 
    price:32990, 
    category:"watches", 
    rating:4.7, 
    reviews:15 
  },
  { 
    id:5, 
    title:"Беспроводные наушники Air", 
    image:"https://images.unsplash.com/photo-1572569511254-d8f925fe2cbb?ixlib=rb-1.2.1&auto=format&fit=crop&w=600&q=80",
    description:"Компактные беспроводные наушники.", 
    price:15990, 
    category:"headphones", 
    rating:4.3, 
    reviews:22 
  },
  { 
    id:6, 
    title:"Футболка Classic Black", 
    image:"https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?ixlib=rb-1.2.1&auto=format&fit=crop&w=600&q=80",
    description:"Классическая черная футболка из 100% хлопка.", 
    price:2990, 
    category:"tshirts", 
    rating:4.2, 
    reviews:45 
  },
  { 
    id:7, 
    title:"Kajmak Black", 
    image:"https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?ixlib=rb-1.2.1&auto=format&fit=crop&w=600&q=80",
    description:"Классическая черный.", 
    price:6990, 
    category:"tshirts", 
    rating:4.2, 
    reviews:45 
  },
];
let currentProduct = null;
let activeCategory = 'all';
let currentSort = 'none';
let cart = [];
function updateProductModal() {
    if (!currentProduct) return;
    
    const modal = document.getElementById('product-modal');
    if (!modal || modal.style.display === 'none') return;
    
    const cartItem = cart.find(item => item.productId == currentProduct.id);
    const quantityInCart = cartItem ? cartItem.quantity : 0;
    const inCart = quantityInCart > 0;
    
    const button = modal.querySelector('button');
    if (button) {
        button.textContent = inCart ? '✓ В складе' : 'Добавить в склад';
        button.className = inCart ? 'in-cart' : '';
    }
}
function closeProductModal() {
    const modal = document.getElementById('product-modal');
    if (modal) {
        modal.style.display = 'none';
        document.body.style.overflow = 'auto';
        currentProduct = null;
    }
}
function addToCartFromModal() {
    if (currentProduct) {
        addToCart(currentProduct.id);
        closeProductModal();
    }
}
function updateStorageCart() {
    
    updateCartIconCount();
    
    
    const storagePage = document.getElementById('storage-page');
    if (storagePage && storagePage.style.display !== 'none') {
        if (typeof renderStorageCart === 'function') {
            renderStorageCart();
        }
        if (typeof updateStorageTotal === 'function') {
            updateStorageTotal();
        }
    }
    
    
    if (typeof updateProductModal === 'function') {
        updateProductModal();
    }
    
    console.log("✅ Склад обновлен");
}
function updateAllUI() {
    console.log('Обновление интерфейса, товаров в складе:', window.cart.length);
    updateCartIcon();
    updateStoragePage();
}
function updateCartIcon() {
    const totalItems = window.cart.reduce(function(sum, item) {
        return sum + (item.quantity || 1);
    }, 0);
    
    console.log('Обновление иконки, всего items:', totalItems);
    
    const cartIcon = document.getElementById('cartIcon');
    if (cartIcon) {
        var badge = cartIcon.querySelector('.cart-badge');
        if (!badge) {
            badge = document.createElement('div');
            badge.className = 'cart-badge';
            cartIcon.appendChild(badge);
        }
        badge.textContent = totalItems > 0 ? totalItems : '';
        badge.style.display = totalItems > 0 ? 'flex' : 'none';
    }
}
function updateStoragePage() {
    const storagePage = document.getElementById('storage-page');
    if (!storagePage || storagePage.style.display === 'none') return;
    const container = document.getElementById('cart-items');
    if (!container) return;
    container.innerHTML = '';
    if (window.cart.length === 0) {
        container.innerHTML = '<div class="empty-cart">Склад пуст</div>';
        return;
    }
    window.cart.forEach(item => {
        
        const productCard = document.createElement('div');
        productCard.className = 'product-card';
   
        const imageContainer = document.createElement('div');
        imageContainer.className = 'card-image';
        const img = document.createElement('img');
        img.src = item.image || '';
        img.alt = item.name || 'Товар';
        img.style.width = '100%';
        img.style.height = '100%';
        img.style.objectFit = 'cover';
        imageContainer.appendChild(img);
        
        const content = document.createElement('div');
        content.className = 'card-left';
        const title = document.createElement('h2');
        title.textContent = item.name || 'Товар';
        content.appendChild(title);
        const price = document.createElement('div');
        price.textContent = (item.price || 0).toLocaleString() + ' ₽';
        price.style.fontWeight = 'bold';
        price.style.marginBottom = '8px';
        content.appendChild(price);
       
        const button = document.createElement('button');
        button.textContent = 'Удалить';
        button.onclick = () => removeFromCart(item.productId);
        content.appendChild(button);
        productCard.appendChild(imageContainer);
        productCard.appendChild(content);
        container.appendChild(productCard);
    });
}
function updateCartIconCount() {
    try {
        const totalItems = cart.reduce((total, item) => total + (item.quantity || 1), 0);
        
        
        const cartIcon = document.getElementById('cartIcon');
        if (cartIcon) {
            let badge = cartIcon.querySelector('.cart-badge');
            if (!badge) {
                badge = document.createElement('div');
                badge.className = 'cart-badge';
                badge.style.cssText = 'position: absolute; top: -5px; right: -5px; background: #ff3b30; color: white; border-radius: 50%; width: 18px; height: 18px; display: flex; align-items: center; justify-content: center; font-size: 12px; font-weight: bold;';
                cartIcon.appendChild(badge);
            }
            badge.textContent = totalItems > 0 ? totalItems : '';
            badge.style.display = totalItems > 0 ? 'flex' : 'none';
        }
        
       
        const storageBadge = document.getElementById('storageCount');
        if (storageBadge) {
            storageBadge.textContent = totalItems > 0 ? totalItems : '';
            storageBadge.style.display = totalItems > 0 ? 'flex' : 'none';
        }
        
    } catch (error) {
        console.error('❌ Ошибка обновления счетчика корзины:', error);
    }
}
function updateStorageTotal() {
    try {
        const subtotal = cart.reduce((sum, item) => sum + (item.price * (item.quantity || 1)), 0);
        const totalItems = cart.reduce((sum, item) => sum + (item.quantity || 1), 0);
        
        
        const itemsCountEl = document.getElementById('items-count');
        const subtotalEl = document.getElementById('subtotal-value');
        const totalEl = document.getElementById('total-value');
        
        if (itemsCountEl) itemsCountEl.textContent = totalItems;
        if (subtotalEl) subtotalEl.textContent = subtotal.toLocaleString() + ' ₽';
        if (totalEl) totalEl.textContent = subtotal.toLocaleString() + ' ₽';
        
        
        const checkoutBtn = document.getElementById('checkout-btn');
        if (checkoutBtn) {
            checkoutBtn.disabled = totalItems === 0;
        }
        
    } catch (error) {
        console.error('❌ Ошибка обновления суммы корзины:', error);
    }
}
function showToast(message) {
    console.log('Toast:', message);
    
}
function triggerVibration() {
    if (navigator.vibrate) {
        navigator.vibrate(50);
    }
}
document.addEventListener('DOMContentLoaded', function() {
    console.log("📱 Приложение загружается...");
    
    
    initializeApp();
    
    
    window.addEventListener('focus', function() {
        if (window.Telegram && Telegram.WebApp && Telegram.WebApp.initDataUnsafe?.user) {
            const user = Telegram.WebApp.initDataUnsafe.user;
            loadCartFromBackend(user.id.toString());
        }
    });
});
document.addEventListener('visibilitychange', function() {
    if (document.visibilityState === 'visible') {
        if (window.Telegram && Telegram.WebApp && Telegram.WebApp.initDataUnsafe?.user) {
            const user = Telegram.WebApp.initDataUnsafe.user;
            loadCartFromBackend(user.id.toString());
        }
    }
});
function showProductsPage() {
    console.log("🔼 Opening products page");
    if (!isMainPageActive()) return;
    if (!canOpenShopFromMain()) return;
    productsPageVisible = true;
    
    if (bottomNav) {
        bottomNav.style.transition = `transform ${CATALOG_ANIM_MS}ms ${CATALOG_ANIM_EASE}`;
        bottomNav.style.transform = 'translateY(100%)';
    }
    
    if (productsPage) {
        productsPage.classList.remove('catalog-hidden');
        productsPage.classList.add('catalog-anim');
        productsPage.style.setProperty('--catalog-anim-duration', `${CATALOG_ANIM_MS}ms`);
        productsPage.style.setProperty('--catalog-anim-ease', CATALOG_ANIM_EASE);
        productsPage.style.display = 'block';
        productsPage.classList.remove('open');
        productsPage.getBoundingClientRect();
        requestAnimationFrame(() => {
            productsPage.classList.add('open');
            
            showProductsSimple();
            
            const cartIcon = document.getElementById('cartIcon');
            if (cartIcon) cartIcon.style.display = 'flex';
        });
    }
    
    if (typeof triggerVibration === 'function') {
        triggerVibration();
    }
}
function showProductModal(product) {
    currentProduct = product;
    
    const modal = document.createElement('div');
    modal.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0,0,0,0.8);
        z-index: 1000;
        display: flex;
        justify-content: center;
        align-items: center;
    `;
    
    modal.innerHTML = `
        <div style="background: white; padding: 20px; border-radius: 12px; max-width: 90%; max-height: 80%; overflow-y: auto;">
            <span onclick="closeModal()" style="float: right; font-size: 24px; cursor: pointer;">&times;</span>
            <img src="${product.image}" style="width: 100%; height: 200px; object-fit: cover; border-radius: 8px; margin-bottom: 15px;">
            <h2 style="margin: 0 0 10px 0;">${product.title}</h2>
            <div style="color: #ff3b30; font-weight: bold; font-size: 18px; margin-bottom: 15px;">
                ${product.price.toLocaleString()} ₽
            </div>
            <p style="margin: 0 0 20px 0; color: #666;">${product.description}</p>
            <button onclick="addToCartFromModal()" 
                    style="width: 100%; padding: 12px; background: #007aff; color: white; border: none; border-radius: 8px; font-weight: 500;">
                Добавить в склад
            </button>
        </div>
    `;
    
    modal.id = 'simpleProductModal';
    document.body.appendChild(modal);
    document.body.style.overflow = 'hidden';
}
function addToCartFromModal() {
    if (currentProduct) {
        addToCart(currentProduct.id);
        closeModal();
    }
}
function closeModal() {
    const modal = document.getElementById('simpleProductModal');
    if (modal) {
        modal.remove();
    }
    document.body.style.overflow = 'auto';
    currentProduct = null;
}
document.addEventListener('DOMContentLoaded', function() {
    console.log("📦 Products data ready:", productsData.length, "items");
    
    
    setTimeout(() => {
        if (document.getElementById('products-page')?.style.display === 'block') {
            console.log("🔄 Auto-showing products");
            showProductsSimple();
        }
    }, 500);
});
async function changeCartItemQuantity(productId, change) {
  try {
    const user = Telegram.WebApp.initDataUnsafe?.user;
    if (!user) return;
    const telegramId = user.id.toString();
    const data = await makeRequest(`${(window.BACKEND_URL || BACKEND_URL)}/cart/update`, {
      method: 'POST',
      body: JSON.stringify({
        telegramId: telegramId,
        productId: productId,
        quantity: change
      })
    });
    if (data.success && Array.isArray(data.cart)) {
      cart = data.cart;
      updateCartUI();
    }
    
  } catch (error) {
    console.error('❌ Failed to change quantity:', error);
  }
}
async function clearCart() {
    try {
        const user = Telegram.WebApp.initDataUnsafe?.user;
        if (!user) return;
        const telegramId = user.id.toString();
        const response = await fetch(`${(window.BACKEND_URL || BACKEND_URL)}/cart/clear`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ telegramId: telegramId })
        });
        const result = await response.json();
        
        if (result.success) {
            showToast('Склад очищен');
            await loadCartFromBackend(); 
        }
        
    } catch (error) {
        console.error("Ошибка очистки корзины:", error);
        showToast('Ошибка при очистке корзины');
    }
}
function showProductModal(product) {
  currentProduct = product;
  
  document.getElementById('modalImage').src = product.image;
  document.getElementById('modalTitle').textContent = product.title;
  document.getElementById('modalPrice').textContent = product.price.toLocaleString() + ' ₽';
  document.getElementById('modalDescription').textContent = product.description;
  
  document.getElementById('productModal').style.display = 'block';
  document.body.style.overflow = 'hidden';
}
function closeModal() {
  document.getElementById('productModal').style.display = 'none';
  document.body.style.overflow = 'auto';
  currentProduct = null;
}
function toggleCategories() {
  document.getElementById('categoriesDropdown').classList.toggle('active');
}
function selectCategory(category) {
  activeCategory = category;
  
  
  document.querySelectorAll('.category-item').forEach(item => {
    item.classList.remove('active');
  });
  document.querySelector(`[data-category="${category}"]`).classList.add('active');
  
  document.getElementById('categoriesDropdown').classList.remove('active');
  loadProductsData(category, document.getElementById('searchInputProducts').value);
}
function updateSort() {
  const sortSelect = document.getElementById('sortSelect');
  currentSort = sortSelect.value;
  loadProductsData(activeCategory, document.getElementById('searchInputProducts').value);
}
document.addEventListener('DOMContentLoaded', function() {
  
  const modalClose = document.getElementById('modalClose');
  if (modalClose) {
    modalClose.addEventListener('click', closeModal);
  }
  const modalAddToCart = document.getElementById('modalAddToCart');
  if (modalAddToCart) {
    modalAddToCart.addEventListener('click', addToCartFromModal);
  }
  const productModal = document.getElementById('productModal');
  if (productModal) {
    productModal.addEventListener('click', function(e) {
      if (e.target === this) closeModal();
    });
  }
  
  const searchInputProducts = document.getElementById('searchInputProducts');
  if (searchInputProducts) {
    searchInputProducts.addEventListener('input', (e) => {
      loadProductsData(activeCategory, e.target.value);
    });
  }
  
  const sortSelect = document.getElementById('sortSelect');
  if (sortSelect) {
    sortSelect.addEventListener('change', updateSort);
  }
  
  
  const cartIcon = document.getElementById('cartIcon');
  if (cartIcon) {
    cartIcon.addEventListener('click', function() {
      const cart = window.cart || [];
      alert(`В корзине: ${cart.reduce((total, item) => total + item.quantity, 0)} товаров`);
    });
  }
  
  
  document.querySelectorAll('.category-item').forEach(item => {
    item.addEventListener('click', function() {
      selectCategory(this.dataset.category);
    });
  });
});
function updateCartIconCount() {
    try {
        const totalItems = cart.reduce((total, item) => total + (item.quantity || 1), 0);
        
        
        const cartIcon = document.getElementById('cartIcon');
        if (cartIcon) {
            let badge = cartIcon.querySelector('.cart-badge');
            if (!badge) {
                badge = document.createElement('div');
                badge.className = 'cart-badge';
                badge.style.cssText = 'position: absolute; top: -5px; right: -5px; background: #ff3b30; color: white; border-radius: 50%; width: 18px; height: 18px; display: flex; align-items: center; justify-content: center; font-size: 12px; font-weight: bold;';
                cartIcon.appendChild(badge);
            }
            badge.textContent = totalItems > 0 ? totalItems : '';
            badge.style.display = totalItems > 0 ? 'flex' : 'none';
        }
        
        
        const storageBadge = document.getElementById('storageCount');
        if (storageBadge) {
            storageBadge.textContent = totalItems > 0 ? totalItems : '';
            storageBadge.style.display = totalItems > 0 ? 'flex' : 'none';
        }
        
    } catch (error) {
        console.error('❌ Ошибка обновления счетчика корзины:', error);
    }
}
function updateStorageTotal() {
    try {
        const subtotal = cart.reduce((sum, item) => sum + (item.price * (item.quantity || 1)), 0);
        const totalItems = cart.reduce((sum, item) => sum + (item.quantity || 1), 0);
        
        
        const itemsCountEl = document.getElementById('items-count');
        const subtotalEl = document.getElementById('subtotal-value');
        const totalEl = document.getElementById('total-value');
        
        if (itemsCountEl) itemsCountEl.textContent = totalItems;
        if (subtotalEl) subtotalEl.textContent = subtotal.toLocaleString() + ' ₽';
        if (totalEl) totalEl.textContent = subtotal.toLocaleString() + ' ₽';
        
        
        const checkoutBtn = document.getElementById('checkout-btn');
        if (checkoutBtn) {
            checkoutBtn.disabled = totalItems === 0;
        }
        
    } catch (error) {
        console.error('❌ Ошибка обновления суммы корзины:', error);
    }
}
window.addToCart = addToCart;
window.showProductModal = showProductModal;
window.closeModal = closeModal;
window.addToCartFromModal = addToCartFromModal;
window.toggleCategories = toggleCategories;
window.selectCategory = selectCategory;
window.hideProductsPage = hideProductsPage;
window.showProductsPage = showProductsPage;
document.addEventListener('touchmove', function(e) {
  const target = e.target;
  const isScrollable = target.closest('.scrollable');
  
  if (!isScrollable && e.touches.length > 1) {
    e.preventDefault();
  }
}, { passive: false });
document.addEventListener('gesturestart', function(e) {
  e.preventDefault();
});
document.addEventListener('gesturechange', function(e) {
  e.preventDefault();
});
let lastTouchEnd = 0;
document.addEventListener('touchend', function(event) {
  const now = Date.now();
  if (now - lastTouchEnd <= 300) {
    const target = event.target;
    const isScrollable = target.closest('.scrollable');
    
    if (!isScrollable) {
      event.preventDefault();
    }
  }
  lastTouchEnd = now;
}, false);
  
const REVIEWS_STORAGE_KEY = 'follen_shaid_reviews';
function showReviewsPage() {
  
  const allPages = [mainPage, cabinetPage, treasurePage, storagePage, paymentPage, reviewsPage];
  allPages.forEach(page => {
    if (page) page.style.display = 'none';
  });
  
  
  reviewsPage.style.display = 'block';
  
  
  if (!reviewsPageInitialized) {
    initReviewsPage();
    reviewsPageInitialized = true;
  }
  
  
  updateActiveNav(null);
  triggerVibration();
}
function hideReviewsPage() {
  reviewsPage.style.display = 'none';
  showPage(cabinetPage); 
  updateActiveNav(document.getElementById('cabinet-nav-item'));
  triggerVibration();
}
let reviewsPageInitialized = false;
function initReviewsPage() {
    console.log("📝 Initializing reviews page");
    
    const reviewText = document.getElementById('review-text');
    const reviewSubmitBtn = document.getElementById('review-submit-btn');
    const reviewsListContainer = document.getElementById('reviews-list-container');
    
    
    let userId, username;
    const user = window.Telegram?.WebApp?.initDataUnsafe?.user;
    if (user) {
        userId = user.id.toString();
        username = user.username || user.first_name || 'User_' + userId.slice(-4);
    } else {
        showToast('Ошибка авторизации');
        return;
    }
    
    
    loadAllReviewsFromBackend();
    
    
    if (reviewSubmitBtn) {
        reviewSubmitBtn.onclick = function() {
            submitReviewToBackend(userId, username);
        };
    }
    
    
    async function loadAllReviewsFromBackend() {
        try {
            console.log("🔄 Loading reviews...");
            
            const response = await fetch('https://telegram-app-18-va0x.onrender.com/reviews');
            
            if (response.ok) {
                const data = await response.json();
                console.log("✅ Reviews data:", data);
                
                
                let reviews = [];
                if (Array.isArray(data)) {
                    reviews = data; 
                } else if (data && Array.isArray(data.reviews)) {
                    reviews = data.reviews; 
                }
                
                displayReviews(reviews);
            } else {
                throw new Error(`HTTP error: ${response.status}`);
            }
        } catch (error) {
            console.error("❌ Load error:", error);
            showToast('Ошибка загрузки отзывов');
        }
    }
    
   
    async function submitReviewToBackend(userId, username) {
        if (!reviewText) return;
        
        const text = reviewText.value.trim();
        if (text.length < 5) {
            showToast('Минимум 5 символов');
            return;
        }
        
        
        reviewSubmitBtn.disabled = true;
        reviewSubmitBtn.innerHTML = '<i class="fas fa-circle-notch fa-spin"></i> Отправка...';
        
        try {
            console.log("📤 Sending review...");
            
            const response = await fetch('https://telegram-app-18-va0x.onrender.com/reviews', {
                method: 'POST',
                headers: { 
                    'Content-Type': 'application/json',
                    'Accept': 'application/json'
                },
                body: JSON.stringify({
                    userId: userId,
                    author: username,
                    text: text,
                    rating: 5,
                    telegramId: userId
                })
            });
            
            console.log("📥 Response status:", response.status);
            
            if (response.ok) {
                const result = await response.json();
                console.log("✅ Server response:", result);
                
               
                reviewText.value = '';
                
                
                await loadAllReviewsFromBackend();
                
                showToast('✅ Отзыв добавлен!');
                
            } else {
                const errorText = await response.text();
                throw new Error(`Server error: ${response.status} - ${errorText}`);
            }
            
        } catch (error) {
            console.error("❌ Send error:", error);
            showToast('Ошибка отправки');
        } finally {
            
            reviewSubmitBtn.disabled = false;
            reviewSubmitBtn.innerHTML = 'Отправить отзыв';
        }
    }
    
    
    function displayReviews(reviews) {
        if (!reviewsListContainer) return;
        
        reviewsListContainer.innerHTML = '';
        
        if (!reviews || reviews.length === 0) {
            reviewsListContainer.innerHTML = `
                <div class="review-empty-state">
                    <i class="far fa-comments"></i>
                    <p>Пока нет отзывов</p>
                </div>
            `;
            return;
        }
        
        reviews.forEach(review => {
            const reviewElement = document.createElement('div');
            reviewElement.className = 'review-item';
            
            reviewElement.innerHTML = `
                <div class="review-content">
                    <div class="review-header">
                        <span class="review-user-name">${review.author || 'User'}</span>
                        <span class="review-date">${review.date || 'Сегодня'}</span>
                    </div>
                    <p class="review-text">${review.text || ''}</p>
                </div>
            `;
            
            reviewsListContainer.appendChild(reviewElement);
        });
    }
    
    console.log("✅ Reviews initialized");
    reviewsPageInitialized = true;
}
function showReviewsPage() {
    const reviewsPage = document.getElementById('reviews-page');
    if (!reviewsPage) return;
    
    
    document.querySelectorAll('.page').forEach(page => {
        if (page.id !== 'reviews-page') page.style.display = 'none';
    });
    
    reviewsPage.style.display = 'block';
    
    if (!reviewsPageInitialized) {
        initReviewsPage();
    } else {
        loadAllReviewsFromBackend(); 
    }
}
document.addEventListener('DOMContentLoaded', function() {
    const reviewsButton = document.querySelector('[onclick*="showReviewsPage"]');
    if (reviewsButton) {
        reviewsButton.onclick = showReviewsPage;
    }
});
function getDefaultCart() {
    return [
        { id: 1, name: "iPhone 13 Pro", price: 89990, originalPrice: 99990, image: "mobile-alt", quantity: 1, category: "Электроника", inStock: 5, isNew: true },
        { id: 2, name: "AirPods Pro", price: 19990, image: "headphones", quantity: 2, category: "Аксессуары", inStock: 10 },
        { id: 3, name: "Apple Watch S7", price: 39990, image: "clock", quantity: 1, category: "Электроника", inStock: 3 }
    ];
}
function initStoragePage() {
    console.log("Инициализация страницы склада");
    
    
    try {
        const savedCart = localStorage.getItem('userCart');
        if (savedCart) {
            window.cart = JSON.parse(savedCart);
            console.log("Загружено товаров:", window.cart.length);
        } else {
            window.cart = [];
            console.log("Склад пуст");
        }
    } catch (e) {
        console.error("Ошибка загрузки корзины:", e);
        window.cart = [];
    }
    
    renderStorageCart();
    updateStorageTotal();
    updateStorageBadge();
}
    
    setupStorageEventListeners();
    
    
    renderCartItems();
    renderSuggestions();
    renderOrderHistory();
    updateTotal();
function setupStorageEventListeners() {
    console.log("Настройка обработчиков склада");
    
  
    const tabs = document.querySelectorAll('.storage-tab');
    tabs.forEach(tab => {
        tab.addEventListener('click', function() {
            
            tabs.forEach(t => t.classList.remove('active'));
            
            this.classList.add('active');
            
            const tabType = this.getAttribute('data-tab');
            const cartContent = document.querySelector('.cart-content');
            const orderedContent = document.querySelector('.ordered-content');
            
            if (tabType === 'cart' && cartContent && orderedContent) {
                cartContent.classList.remove('hidden');
                orderedContent.classList.add('hidden');
            } else if (cartContent && orderedContent) {
                cartContent.classList.add('hidden');
                orderedContent.classList.remove('hidden');
                renderOrderHistory();
            }
        });
    });
    
    const checkoutBtn = document.querySelector('.checkout-btn');
    if (checkoutBtn) {
        checkoutBtn.addEventListener('click', function() {
            const checkoutPage = document.querySelector('.checkout-page');
            if (checkoutPage) checkoutPage.classList.add('visible');
        });
    }
    
    const backBtn = document.querySelector('.back-checkout-btn');
    if (backBtn) {
        backBtn.addEventListener('click', function() {
            const checkoutPage = document.querySelector('.checkout-page');
            if (checkoutPage) checkoutPage.classList.remove('visible');
        });
    }
    
    const searchInput = document.querySelector('.search-input');
    if (searchInput) {
        searchInput.addEventListener('input', renderCartItems);
    }
   
    const filterButtons = document.querySelectorAll('.filter-btn');
    filterButtons.forEach(btn => {
        btn.addEventListener('click', function() {
            filterButtons.forEach(b => b.classList.remove('active'));
            this.classList.add('active');
            showToast('Фильтр применен: ' + this.textContent);
        });
    });
 
    const shippingOptions = document.querySelectorAll('.shipping-option');
    shippingOptions.forEach(option => {
        option.addEventListener('click', function() {
            shippingOptions.forEach(o => {
                const select = o.querySelector('.option-select');
                if (select) select.classList.remove('selected');
            });
            
            const select = this.querySelector('.option-select');
            if (select) select.classList.add('selected');
            
            const priceElement = this.querySelector('.option-price');
            if (priceElement) {
                const priceText = priceElement.textContent;
                if (priceText === '490 ₽') {
                    window.storageDeliveryCost = 490;
                } else {
                    window.storageDeliveryCost = 0;
                }
                
                updateTotal();
            }
        });
    });
}
function renderCartItems() {
    console.log("renderCartItems called");
    
    // Инициализируем корзину если её нет
    if (!window.cart) {
        window.cart = [];
    }
    
    const cartItemsContainer = document.querySelector('.cart-items');
    if (!cartItemsContainer) {
        console.error("Контейнер корзины не найден");
        return;
    }
    
    cartItemsContainer.innerHTML = '';
    
    const storageCart = window.cart || [];
    if (storageCart.length === 0) {
        cartItemsContainer.innerHTML = `
            <div class="empty-cart">
                <i class="fas fa-shopping-cart" style="font-size: 50px; margin-bottom: 20px;"></i>
                <h3>Ваша склад пуст</h3>
                <p>Добавьте клады из каталога</p>
            </div>
        `;
        const checkoutBtn = document.querySelector('.checkout-btn');
        if (checkoutBtn) checkoutBtn.disabled = true;
        return;
    }
    
    const checkoutBtn = document.querySelector('.checkout-btn');
    if (checkoutBtn) checkoutBtn.disabled = false;
    
    const filteredCart = storageCart;
    filteredCart.forEach((product, index) => {
        const cartItem = document.createElement('div');
        cartItem.className = 'cart-item';
        cartItem.dataset.id = product.id;
        
        const itemTotal = product.price * product.quantity;
        const onSale = product.originalPrice && product.originalPrice > product.price;
        const stockStatus = product.inStock > 5 ? 'in-stock' : (product.inStock > 0 ? 'low-stock' : 'out-of-stock');
        const stockText = product.inStock > 5 ? 'В наличии' : (product.inStock > 0 ? `Осталось мало: ${product.inStock} шт.` : 'Нет в наличии');
        
        cartItem.innerHTML = `
            <div class="item-image">
                <i class="fas fa-${product.image}" style="font-size: 40px; color: #888;"></i>
                ${product.isNew ? '<div class="item-badge">NEW</div>' : ''}
            </div>
            <div class="item-details">
                <div class="item-category">${product.category}</div>
                <h3 class="item-name">${product.name}</h3>
                <div class="item-price">
                    ${onSale ? `<span class="original-price">${product.originalPrice.toLocaleString('ru-RU')} ₽</span>` : ''}
                    ${product.price.toLocaleString('ru-RU')} ₽
                    ${onSale ? '<span class="sale-badge">Скидка</span>' : ''}
                </div>
                <div class="item-total">${itemTotal.toLocaleString('ru-RU')} ₽</div>
                <div class="stock-info ${stockStatus}">${stockText}</div>
                <div class="item-quantity">
                    <div class="quantity-btn minus" data-id="${product.id}">
                        <i class="fas fa-minus"></i>
                    </div>
                    <span class="quantity-value">${product.quantity}</span>
                    <div class="quantity-btn plus" data-id="${product.id}">
                        <i class="fas fa-plus"></i>
                    </div>
                </div>
            </div>
            <button class="favorite-btn" data-id="${product.id}">
                <i class="fas fa-heart"></i>
            </button>
            <span class="swipe-hint"><i class="fas fa-chevron-left"></i> Свайп для действий</span>
            <div class="swipe-actions">
                <div class="swipe-left-action">
                    <span class="swipe-action-text">Удалить</span>
                </div>
                <div class="swipe-right-action">
                    <span class="swipe-action-text">Купить</span>
                </div>
            </div>
        `;
        
        cartItemsContainer.appendChild(cartItem);
        
      
        setupSwipe(cartItem, product.id);
        
       
        cartItem.style.animationDelay = `${index * 0.1}s`;
        cartItem.classList.add('slide-in');
        
        
        const favoriteBtn = cartItem.querySelector('.favorite-btn');
        let favorites = [];
        try {
            favorites = JSON.parse(localStorage.getItem('favorites')) || [];
        } catch (e) {
            console.error("Ошибка загрузки избранного:", e);
            favorites = [];
        }
        
        if (favorites.includes(product.id)) {
            favoriteBtn.classList.add('active');
        }
        
       
        const minusBtn = cartItem.querySelector('.minus');
        const plusBtn = cartItem.querySelector('.plus');
        
        if (minusBtn) {
            minusBtn.addEventListener('click', function(e) {
                
                const productId = parseInt(this.dataset.id);
                const storageCart = window.cart || [];
                const product = storageCart.find(item => item.id === productId);
                if (product && product.quantity > 1) {
                    product.quantity--;
                    renderCartItems();
                    triggerVibration();
                }
            });
        }
        
        if (plusBtn) {
            plusBtn.addEventListener('click', function(e) {
                
                const productId = parseInt(this.dataset.id);
                const storageCart = window.cart || [];
                const product = storageCart.find(item => item.id === productId);
                if (product) {
                    product.quantity++;
                    renderCartItems();
                    triggerVibration();
                }
            });
        }
        
        
        if (favoriteBtn) {
            favoriteBtn.addEventListener('click', function(e) {
                
                this.classList.toggle('active');
                
                let favorites = [];
                try {
                    favorites = JSON.parse(localStorage.getItem('favorites')) || [];
                } catch (e) {
                    console.error("Ошибка загрузки избранного:", e);
                    favorites = [];
                }
                
                const productId = parseInt(this.dataset.id);
                
                if (favorites.includes(productId)) {
                    favorites = favorites.filter(id => id !== productId);
                    showToast('Удалено из избранного');
                } else {
                    favorites.push(productId);
                    showToast('Добавлено в избранное');
                }
                
                try {
                    localStorage.setItem('favorites', JSON.stringify(favorites));
                } catch (e) {
                    console.error("Ошибка сохранения избранного:", e);
                }
                triggerVibration();
            });
        }
    });
    
    updateTotal();
}
function renderOrderHistory() {
    console.log("renderOrderHistory called");
    const orderHistoryContainer = document.querySelector('.order-history');
    if (!orderHistoryContainer) return;
    
    orderHistoryContainer.innerHTML = '';
    
    if (storageOrders.length === 0) {
        orderHistoryContainer.innerHTML = `
            <div class="empty-orders">
                <i class="fas fa-box-open" style="font-size: 50px; margin-bottom: 20px;"></i>
                <h3>Нет истории заказов</h3>
                <p>Ваши добыча появятся здесь</p>
            </div>
        `;
        return;
    }
    
    storageOrders.forEach(order => {
        const orderElement = document.createElement('div');
        orderElement.className = 'history-item';
        
        orderElement.innerHTML = `
            <div class="history-image">
                <i class="fas fa-box" style="font-size: 24px; color: #888;"></i>
            </div>
            <div class="history-details">
                <div class="order-date">Заказ от ${order.date}</div>
                <h3>${order.items.join(', ')}</h3>
                <div class="order-total">${order.total.toLocaleString('ru-RU')} ₽</div>
                <div class="order-status ${order.status === 'delivered' ? 'status-delivered' : 'status-processing'}">
                    ${order.status === 'delivered' ? 'Доставлен' : 'Обрабатывается'}
                </div>
            </div>
        `;
        
        orderHistoryContainer.appendChild(orderElement);
    });
}
function renderSuggestions() {
    console.log("renderSuggestions called");
    const suggestionsContainer = document.querySelector('.suggestions-container');
    if (!suggestionsContainer) return;
    
    suggestionsContainer.innerHTML = '';
    
    const suggestions = [
        { id: 6, name: "Кабель Lightning", price: 1990, image: "bolt", category: "Аксессуары", inStock: 15 },
        { id: 7, name: "Адаптер питания", price: 2990, image: "plug", category: "Аксессуары", inStock: 8 },
        { id: 8, name: "Подставка для MacBook", price: 5990, image: "laptop", category: "Аксессуары", inStock: 3 },
        { id: 9, name: "Стекло для защиты", price: 1490, image: "mobile", category: "Аксессуары", inStock: 20 },
        { id: 10, name: "Беспроводная зарядка", price: 3990, image: "battery-full", category: "Электроника", inStock: 6 }
    ];
    
    suggestions.forEach(suggestion => {
        const suggestionElement = document.createElement('div');
        suggestionElement.className = 'suggestion-item';
        
        suggestionElement.innerHTML = `
            <div class="suggestion-image">
                <i class="fas fa-${suggestion.image}" style="font-size: 24px; color: #888;"></i>
            </div>
            <div class="suggestion-name">${suggestion.name}</div>
            <div class="suggestion-price">${suggestion.price.toLocaleString('ru-RU')} ₽</div>
            <button class="add-suggestion" data-id="${suggestion.id}">Добавить</button>
        `;
        
        suggestionsContainer.appendChild(suggestionElement);
        
       
        const addBtn = suggestionElement.querySelector('.add-suggestion');
        if (addBtn) {
            addBtn.addEventListener('click', function() {
                const productId = parseInt(this.dataset.id);
                const product = suggestions.find(p => p.id === productId);
                
                if (product) {
                    
                    const existingItem = (window.cart || []).find(item => item.id === productId);
                    if (!existingItem) {
                        if (!window.cart) window.cart = [];
                        window.cart.push({...product, quantity: 1});
                        showToast('Товар добавлен в склад');
                        renderCartItems();
                    } else {
                        showToast('Товар уже в складе');
                    }
                }
            });
        }
    });
}
function updateTotal() {
    console.log("updateTotal called");
    const storageCart = window.cart || [];
    const storagePromoApplied = window.storagePromoApplied || false;
    const storageDiscount = window.storageDiscount || 0;
    const storageDeliveryCost = window.storageDeliveryCost || 0;
    const subtotal = storageCart.reduce((sum, product) => sum + (product.price * product.quantity), 0);
    const discountAmount = storagePromoApplied ? Math.round(subtotal * storageDiscount) : 0;
    const total = subtotal - discountAmount + storageDeliveryCost;
    
    
    const subtotalEl = document.querySelector('.subtotal-value');
    const discountEl = document.querySelector('.discount-value');
    const deliveryEl = document.querySelector('.delivery-value');
    const totalEl = document.querySelector('.total-value');
    const itemsCountEl = document.querySelector('.items-count');
    
    if (subtotalEl) subtotalEl.textContent = `${subtotal.toLocaleString('ru-RU')} ₽`;
    if (discountEl) discountEl.textContent = `-${discountAmount.toLocaleString('ru-RU')} ₽`;
    if (deliveryEl) deliveryEl.textContent = storageDeliveryCost === 0 ? 'Бесплатно' : `${storageDeliveryCost.toLocaleString('ru-RU')} ₽`;
    if (totalEl) totalEl.textContent = `${total.toLocaleString('ru-RU')} ₽`;
    if (itemsCountEl) itemsCountEl.textContent = storageCart.reduce((sum, product) => sum + product.quantity, 0);
    
    
    try {
        localStorage.setItem('storageCart', JSON.stringify(storageCart));
        localStorage.setItem('userCart', JSON.stringify(storageCart));
    } catch (e) {
        console.error("Ошибка сохранения корзины:", e);
    }
}
function setupSwipe(element, productId) {
    let startX, moveX, currentX = 0;
    let isSwiping = false;
    
    element.addEventListener('touchstart', function(e) {
        startX = e.touches[0].clientX;
        isSwiping = true;
    });
    
    element.addEventListener('touchmove', function(e) {
        if (!isSwiping) return;
        
        moveX = e.touches[0].clientX;
        const diffX = moveX - startX;
        
       
        if (Math.abs(diffX) > 100) return;
        
        currentX = diffX;
        this.style.transform = `translateX(${currentX}px)`;
        
        
        const leftAction = this.querySelector('.swipe-left-action');
        const rightAction = this.querySelector('.swipe-right-action');
        
        if (currentX < -30) {
            if (leftAction) leftAction.style.opacity = '1';
            if (rightAction) rightAction.style.opacity = '0';
        } else if (currentX > 30) {
            if (leftAction) leftAction.style.opacity = '0';
            if (rightAction) rightAction.style.opacity = '1';
        } else {
            if (leftAction) leftAction.style.opacity = '0';
            if (rightAction) rightAction.style.opacity = '0';
        }
    });
    
    element.addEventListener('touchend', function() {
        isSwiping = false;
        
        if (currentX < -60) {
           
            this.classList.add('slide-out');
            setTimeout(() => {
                if (!window.cart) window.cart = [];
                window.cart = window.cart.filter(item => item.id !== productId);
                renderCartItems();
                showToast('Товар удален из корзины');
            }, 300);
        } else if (currentX > 60) {
            const storageCart = window.cart || [];
            const product = storageCart.find(item => item.id === productId);
            if (product) {
                showToast(`Покупка: ${product.name}`);
                
            }
        }
        
        
        this.style.transform = 'translateX(0)';
        currentX = 0;
        
       
        const leftAction = this.querySelector('.swipe-left-action');
        const rightAction = this.querySelector('.swipe-right-action');
        if (leftAction) leftAction.style.opacity = '0';
        if (rightAction) rightAction.style.opacity = '0';
    });
}
function showToast(message) {
    
    let toast = document.querySelector('.toast');
    if (!toast) {
        toast = document.createElement('div');
        toast.className = 'toast';
        document.body.appendChild(toast);
    }
    
    toast.textContent = message;
    toast.classList.add('show');
    
    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}
function triggerVibration() {
    if (navigator.vibrate) {
        navigator.vibrate(50);
    }
}
document.addEventListener('DOMContentLoaded', function() {
    console.log("DOM загружен, инициализация...");
    
   
    const hasStorageElements = document.querySelector('.cart-items') || 
                              document.querySelector('.storage-tab') || 
                              document.querySelector('.checkout-page');
    
    if (hasStorageElements) {
        console.log("Обнаружена страница склада, инициализируем...");
        initStoragePage();
    }
    
    
    try {
        if (typeof initUserData === 'function') initUserData();
        if (typeof initSwipeHandlers === 'function') initSwipeHandlers();
        if (typeof initPaymentPage === 'function') initPaymentPage();
    } catch (e) {
        console.log("Некоторые функции инициализации не найдены, это нормально");
    }
});
function showToast(message) {
  
  let toast = document.getElementById('global-toast');
  
  
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'global-toast';
    toast.style.position = 'fixed';
    toast.style.bottom = '30px';
    toast.style.left = '50%';
    toast.style.transform = 'translateX(-50%) translateY(100px)';
    toast.style.backgroundColor = 'rgba(0, 0, 0, 0.8)';
    toast.style.color = 'white';
    toast.style.padding = '12px 24px';
    toast.style.borderRadius = '10px';
    toast.style.zIndex = '10000';
    toast.style.opacity = '0';
    toast.style.transition = 'all 0.4s cubic-bezier(0.25, 0.1, 0.25, 1)';
    toast.style.fontSize = '14px';
    toast.style.textAlign = 'center';
    toast.style.maxWidth = '80%';
    document.body.appendChild(toast);
  }
  
  
  toast.textContent = message;
  toast.style.opacity = '1';
  toast.style.transform = 'translateX(-50%) translateY(0)';
  
  
  setTimeout(function() {
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(-50%) translateY(100px)';
  }, 2000);
}
function triggerVibration() {
  
  if (navigator.vibrate) {
    try {
      
      navigator.vibrate(50);
    } catch (e) {
      console.log('Вибрация не сработала:', e);
    }
  }
}
function updateCartIconCount() {
    try {
        const totalItems = cart.reduce((total, item) => total + (item.quantity || 1), 0);
        
        
        const cartIcon = document.getElementById('cartIcon');
        if (cartIcon) {
            let badge = cartIcon.querySelector('.cart-badge');
            if (!badge) {
                badge = document.createElement('div');
                badge.className = 'cart-badge';
                badge.style.cssText = 'position: absolute; top: -5px; right: -5px; background: #ff3b30; color: white; border-radius: 50%; width: 18px; height: 18px; display: flex; align-items: center; justify-content: center; font-size: 12px; font-weight: bold;';
                cartIcon.appendChild(badge);
            }
            badge.textContent = totalItems > 0 ? totalItems : '';
            badge.style.display = totalItems > 0 ? 'flex' : 'none';
        }
        
        
        const storageBadge = document.getElementById('storageCount');
        if (storageBadge) {
            storageBadge.textContent = totalItems > 0 ? totalItems : '';
            storageBadge.style.display = totalItems > 0 ? 'flex' : 'none';
        }
        
    } catch (error) {
        console.error('❌ Ошибка обновления счетчика корзины:', error);
    }
}
function updateStorageTotal() {
    try {
        const subtotal = cart.reduce((sum, item) => sum + (item.price * (item.quantity || 1)), 0);
        const totalItems = cart.reduce((sum, item) => sum + (item.quantity || 1), 0);
        
        
        const itemsCountEl = document.getElementById('items-count');
        const subtotalEl = document.getElementById('subtotal-value');
        const totalEl = document.getElementById('total-value');
        
        if (itemsCountEl) itemsCountEl.textContent = totalItems;
        if (subtotalEl) subtotalEl.textContent = subtotal.toLocaleString() + ' ₽';
        if (totalEl) totalEl.textContent = subtotal.toLocaleString() + ' ₽';
        
        
        const checkoutBtn = document.getElementById('checkout-btn');
        if (checkoutBtn) {
            checkoutBtn.disabled = totalItems === 0;
        }
        
    } catch (error) {
        console.error('❌ Ошибка обновления суммы корзины:', error);
    }
}
const cartBadgeStyles = '.cart-count-badge { position: absolute; top: -5px; right: -5px; background: #ff3b30; color: white; border-radius: 50%; width: 18px; height: 18px; display: flex; align-items: center; justify-content: center; font-size: 12px; font-weight: bold; z-index: 10; }';
const styleSheet = document.createElement('style');
styleSheet.textContent = cartBadgeStyles;
document.head.appendChild(styleSheet);
document.addEventListener('DOMContentLoaded', function() {
 if (document.getElementById('storage-page')) {
    initStoragePage();
  }
    updateCartIconCount();
    
    const originalShowProductsPage = window.showProductsPage;
    window.showProductsPage = function() {
        originalShowProductsPage();
        updateCartIconCount();
    };
});
const inCartStyles = '.in-cart-badge { position: absolute; top: 10px; right: 10px; background: #d4af37; color: white; padding: 4px 8px; border-radius: 12px; font-size: 12px; font-weight: 500; z-index: 2; } .add-to-cart-btn.in-cart { background: #d4af37 !important; }';
const inCartStyleSheet = document.createElement('style');
inCartStyleSheet.textContent = inCartStyles;
document.head.appendChild(inCartStyleSheet);
var swipeStyle = document.createElement('style');
swipeStyle.textContent = '.cart-item { transition: transform 0.3s ease; position: relative; }';
document.head.appendChild(swipeStyle);
function triggerVibration(duration = 50) {
    try {
        
        if (navigator.vibrate) {
            navigator.vibrate(duration);
        }
        
        
        if (window.Telegram?.WebApp?.HapticFeedback) {
            if (duration <= 30) {
                Telegram.WebApp.HapticFeedback.impactOccurred('light');
            } else if (duration <= 70) {
                Telegram.WebApp.HapticFeedback.impactOccurred('medium');
            } else {
                Telegram.WebApp.HapticFeedback.impactOccurred('heavy');
            }
        }
    } catch (e) {
        console.log('Вибрация не сработала:', e);
    }
}
document.addEventListener('DOMContentLoaded', function() {
    setTimeout(function() {
        
        const allButtons = document.querySelectorAll('button, a[href], .game-button, .nav-item, .tab-item, .treasure-btn, .career-button, .quantity-btn, .add-to-cart-btn, .payment-btn, .review-submit-btn, .segment-btn, .filter-btn, .category-item');
        
        allButtons.forEach(button => {
            
            if (button.classList.contains('no-vibration')) return;
            
            const originalClick = button.onclick;
            const originalHref = button.getAttribute('href');
            
            button.addEventListener('click', function(e) {
                
                triggerVibration(40);
                
                
                if (originalHref && originalHref !== '#' && !originalClick) {
                    e.preventDefault();
                    setTimeout(() => {
                        window.location.href = originalHref;
                    }, 100);
                }
            });
            
            
            if (originalClick) {
                button.onclick = function(e) {
                    triggerVibration(40);
                    return originalClick.call(this, e);
                };
            }
        });
        
        console.log("Вибрация добавлена для " + allButtons.length + " кнопок");
    }, 2000);
});
(function() {
    let startX = 0, startY = 0;
    let swipeDetected = false;
    document.addEventListener("touchstart", (e) => {
        if (e.touches.length === 1) { 
            const t = e.touches[0];
            startX = t.clientX;
            startY = t.clientY;
            swipeDetected = false;
        }
    }, { passive: true });
    document.addEventListener("touchend", (e) => {
        if (e.changedTouches.length === 1 && !swipeDetected) {
            const endX = e.changedTouches[0].clientX;
            const endY = e.changedTouches[0].clientY;
            const dx = Math.abs(endX - startX);
            const dy = Math.abs(endY - startY);
            
            
            if (dx > 50 || dy > 50) {
                triggerVibration(30);
                swipeDetected = true;
            }
        }
    }, { passive: true });
})();
const originalShowPage = window.showPage;
window.showPage = function(pageElement) {
    triggerVibration(40);
    if (originalShowPage) return originalShowPage(pageElement);
};
const originalShowPaymentPage = window.showPaymentPage;
window.showPaymentPage = function() {
    triggerVibration(50);
    if (originalShowPaymentPage) return originalShowPaymentPage();
};
const originalOpenCareerPopup = window.openCareerPopup;
window.openCareerPopup = function(level) {
    triggerVibration(45);
    if (originalOpenCareerPopup) return originalOpenCareerPopup(level);
};
const originalAddToCart = window.addToCart;
window.addToCart = function(productId) {
    triggerVibration(60);
    if (originalAddToCart) return originalAddToCart(productId);
};
const originalShowProductsPage = window.showProductsPage;
window.showProductsPage = function() {
    triggerVibration(40);
    if (originalShowProductsPage) return originalShowProductsPage();
};
const originalSubmitReview = window.submitReview;
window.submitReview = function() {
    triggerVibration(70);
    if (originalSubmitReview) return originalSubmitReview();
};
const originalCloseModal = window.closeModal;
window.closeModal = function() {
    triggerVibration(30);
    if (originalCloseModal) return originalCloseModal();
};
const originalShowToast = window.showToast;
window.showToast = function(message) {
    if (message && (message.includes('добавлен') || message.includes('успешно') || message.includes('сохран'))) {
        triggerVibration(50);
    }
    if (originalShowToast) return originalShowToast(message);
};
function addVibrationToExistingHandlers() {
    
    const tabItems = document.querySelectorAll('.tab-item');
    tabItems.forEach(tab => {
        const originalClick = tab.onclick;
        if (originalClick) {
            tab.onclick = function(e) {
                triggerVibration(40);
                return originalClick.call(this, e);
            };
        }
    });
    
    
    const navItems = document.querySelectorAll('.nav-item');
    navItems.forEach(nav => {
        const originalClick = nav.onclick;
        if (originalClick) {
            nav.onclick = function(e) {
                triggerVibration(45);
                return originalClick.call(this, e);
            };
        }
    });
    
    
    const cabinetButtons = document.querySelectorAll('.cabinet-page button');
    cabinetButtons.forEach(btn => {
        const originalClick = btn.onclick;
        if (originalClick) {
            btn.onclick = function(e) {
                triggerVibration(50);
                return originalClick.call(this, e);
            };
        }
    });
    
    
    const careerButtons = document.querySelectorAll('.career-button');
    careerButtons.forEach(btn => {
        const originalClick = btn.onclick;
        if (originalClick) {
            btn.onclick = function(e) {
                triggerVibration(45);
                return originalClick.call(this, e);
            };
        }
    });
}
setTimeout(addVibrationToExistingHandlers, 3000);
document.addEventListener('DOMContentLoaded', function() {
    
    setTimeout(() => {
        triggerVibration(20);
    }, 1000);
    
    console.log("Система вибрации активирована");
});
(function() {
  console.log("🔒 Disabling zoom and pull-to-close gestures");
  
  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent);
  const isAndroid = /Android/.test(navigator.userAgent);
  
  function disableZoom() {
    
    let viewport = document.querySelector('meta[name="viewport"]');
    if (!viewport) {
      viewport = document.createElement('meta');
      viewport.name = 'viewport';
      document.head.appendChild(viewport);
    }
    
    if (isIOS) {
      
      viewport.content = 'width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover, shrink-to-fit=no';
    } else {
      
      viewport.content = 'width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no';
    }
    
    const antiZoomStyles = `
      body {
        -webkit-user-select: none !important;
        -moz-user-select: none !important;
        -ms-user-select: none !important;
        user-select: none !important;
        -webkit-touch-callout: none !important;
        -webkit-tap-highlight-color: transparent !important;
        touch-action: manipulation !important;
        overflow-x: hidden !important; 
        overflow-y: auto !important; 
        position: relative !important;
        width: 100% !important;
        height: auto !important; 
      }
      
      
      input, textarea {
        -webkit-user-select: text !important;
        -moz-user-select: text !important;
        -ms-user-select: text !important;
        user-select: text !important;
      }
      
     
      * {
        -webkit-user-drag: none !important;
        -webkit-touch-callout: none !important;
      }
    `;
    
    const style = document.createElement('style');
    style.textContent = antiZoomStyles;
    document.head.appendChild(style);
  }
  
  function blockZoomGestures() {
    
    document.addEventListener('touchstart', function(e) {
      if (e.touches.length > 1) {
        e.preventDefault();
      }
    }, { passive: false });
    
    let lastTouchEnd = 0;
    document.addEventListener('touchend', function(e) {
      const now = Date.now();
      if (now - lastTouchEnd <= 300) {
        e.preventDefault();
      }
      lastTouchEnd = now;
    }, { passive: false });
    
    document.addEventListener('gesturestart', function(e) {
      e.preventDefault();
    });
    
    document.addEventListener('gesturechange', function(e) {
      e.preventDefault();
    });
    
    document.addEventListener('gestureend', function(e) {
      e.preventDefault();
    });
  
    document.addEventListener('selectstart', function(e) {
      if (e.target.tagName !== 'INPUT' && e.target.tagName !== 'TEXTAREA') {
        e.preventDefault();
      }
    });
  }
  
  function blockPullToClose() {
    let startY = 0;
    let currentY = 0;
    let isVerticalSwiping = false;
    document.addEventListener('touchstart', function(e) {
      if (e.touches.length === 1) {
        startY = e.touches[0].clientY;
        currentY = startY;
      }
    }, { passive: true });
    document.addEventListener('touchmove', function(e) {
      if (e.touches.length === 1) {
        currentY = e.touches[0].clientY;
        const deltaY = currentY - startY;
        
        if (window.scrollY === 0 && deltaY > 0) {
          
          if (deltaY > 30 && !isVerticalSwiping) {
            isVerticalSwiping = true;
            e.preventDefault();
            return;
          }
          
          if (isVerticalSwiping) {
            e.preventDefault();
          }
        }
      }
    }, { passive: false });
    document.addEventListener('touchend', function() {
      isVerticalSwiping = false;
      startY = 0;
      currentY = 0;
    }, { passive: true });
  }
  
  function protectFromClose() {
    if (window.Telegram && Telegram.WebApp) {
      
      Telegram.WebApp.disableVerticalSwipes();
      
      
      Telegram.WebApp.onEvent('viewportChanged', function(e) {
        if (e.isExpanded === false) {
          
          setTimeout(() => {
            Telegram.WebApp.expand();
          }, 100);
        }
      });
    }
  }
  
  function setupIOSProtection() {
    if (!isIOS) return;
    
    const iosBounceFix = `
      html, body {
        overscroll-behavior: none !important;
        -webkit-overflow-scrolling: touch !important;
        overflow-x: hidden !important;
        overflow-y: auto !important; 
        position: relative !important;
        width: 100% !important;
        height: auto !important; 
        top: 0 !important;
        left: 0 !important;
      }
      
      
      .scroll-container {
        -webkit-overflow-scrolling: touch;
        overscroll-behavior: none;
      }
      
      
      #main-page, #cabinet-page, #storage-page, #treasure-page, #payment-page {
        overflow-y: auto !important;
        height: auto !important;
        position: relative !important;
      }
    `;
    const style = document.createElement('style');
    style.textContent = iosBounceFix;
    document.head.appendChild(style);
  }
  
  function initProtection() {
    console.log("🛡 Initializing protection against zoom and pull-to-close");
    
    disableZoom();
    blockZoomGestures();
    blockPullToClose();
    protectFromClose();
    setupIOSProtection();
    
   
    if (window.Telegram && Telegram.WebApp) {
      
      Telegram.WebApp.disableVerticalSwipes();
      Telegram.WebApp.enableClosingConfirmation();
      
      console.log("✅ Telegram WebApp protection enabled");
    }
    
    console.log("✅ Zoom and pull-to-close protection activated");
  }
  
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initProtection);
  } else {
    
    setTimeout(initProtection, 100);
  }
  
  setInterval(() => {
    
    const viewport = document.querySelector('meta[name="viewport"]');
    if (viewport && !viewport.content.includes('user-scalable=no')) {
      viewport.content += ', user-scalable=no';
    }
    
    
    if (document.body.style.position === 'fixed') {
      document.body.style.position = 'relative';
      document.body.style.overflow = 'visible';
    }
    
 
    const pages = ['main-page', 'cabinet-page', 'storage-page', 'treasure-page', 'payment-page'];
    pages.forEach(pageId => {
      const page = document.getElementById(pageId);
      if (page) {
        page.style.overflowY = 'auto';
        page.style.height = 'auto';
        page.style.position = 'relative';
      }
    });
  }, 1000);
})();
function getCurrentPageId() {
  const pages = ['main-page', 'cabinet-page', 'storage-page', 'treasure-page', 'payment-page'];
  for (const pageId of pages) {
    const page = document.getElementById(pageId);
    if (page && page.style.display !== 'none') {
      return pageId;
    }
  }
  return 'main-page';
}
window.showPage = function(pageElement) {
  
  if (originalShowPage) {
    originalShowPage(pageElement);
  }
  
  
  setTimeout(updateNavigationIcon, 100);
};
document.addEventListener('DOMContentLoaded', function() {
  setTimeout(updateNavigationIcon, 300);
  
 
  window.addEventListener('resize', updateNavigationIcon);
});
document.querySelectorAll('.nav-item').forEach(nav => {
  nav.addEventListener('click', function() {
    setTimeout(updateNavigationIcon, 200);
  });
});
function openMainPage() {
  const mainPage = document.getElementById('main-page');
  if (!mainPage) return;
  
 
  const pages = ['cabinet-page', 'storage-page', 'payment-page'];
  pages.forEach(pageId => {
    const page = document.getElementById(pageId);
    if (page) page.style.display = 'none';
  });
  
  mainPage.style.display = 'block';
  
  
  document.querySelectorAll('.nav-item').forEach(item => {
    item.classList.remove('active');
  });
  
  const treasureNav = document.getElementById('treasure-nav-item');
  if (treasureNav) treasureNav.classList.add('active');
  
 
  if (typeof triggerVibration === 'function') {
    triggerVibration();
  }
  
  
  setTimeout(updateNavigationIcon, 100);
}
function updateNavigationIcon(pageId) {
    const treasureNav = document.getElementById('treasure-nav-item');
    if (!treasureNav) return;
    
    const arrowIcon = treasureNav.querySelector('.down-arrow-icon');
    const follenshaidText = treasureNav.querySelector('.follenshaid-text');
    const label = treasureNav.querySelector('.label');
    
    if (pageId === 'main-page' || pageId === 'treasure-page') {
        
        if (arrowIcon) arrowIcon.style.display = 'block';
        if (follenshaidText) follenshaidText.style.display = 'none';
        if (label) label.style.display = 'block';
    } else {
        
        if (arrowIcon) arrowIcon.style.display = 'none';
        if (follenshaidText) follenshaidText.style.display = 'block';
        if (label) label.style.display = 'none';
    }
}
document.addEventListener('DOMContentLoaded', function() {
  if (typeof updateNavigationIcon === 'function') {
    updateNavigationIcon('main-page'); 
  }
});
function openMainPage() {
  const mainPage = document.getElementById('main-page');
  if (!mainPage) return;
  
  
  const pages = ['cabinet-page', 'storage-page', 'payment-page', 'treasure-page'];
  pages.forEach(pageId => {
    const page = document.getElementById(pageId);
    if (page) page.style.display = 'none';
  });
  
  
  mainPage.style.display = 'block';
  
 
  document.querySelectorAll('.nav-item').forEach(item => {
    item.classList.remove('active');
  });
  
  const treasureNav = document.getElementById('treasure-nav-item');
  if (treasureNav) treasureNav.classList.add('active');
  
  
  if (typeof triggerVibration === 'function') {
    triggerVibration();
  }
  
 
  setTimeout(updateNavigationIcon, 100);
}
document.addEventListener('DOMContentLoaded', function() {
  const treasureNav = document.getElementById('treasure-nav-item');
  if (treasureNav) {
    treasureNav.addEventListener('click', openMainPage);
  }
  
  
  updateNavigationIcon();
  
  // Определяем текущую страницу
  const currentPage = document.querySelector('.main-page:not([style*="display: none"])') || 
                      document.querySelector('#main-page:not([style*="display: none"])') ||
                      document.querySelector('.main-page') ||
                      document.querySelector('#main-page');
  const currentPageId = currentPage ? (currentPage.id || currentPage.className) : 'main-page';
  
  if (currentPageId === 'main-page' || currentPageId.includes('main-page')) {
    if (arrowIcon) arrowIcon.style.display = 'block';
    if (follenshaidText) follenshaidText.style.display = 'none';
    if (label) label.style.display = 'block';
  } else {
    if (arrowIcon) arrowIcon.style.display = 'none';
    if (follenshaidText) follenshaidText.style.display = 'flex'; 
    if (label) label.style.display = 'none';
  }
});
(function removeTinyWhiteArtifact() {
  function isLikelyArtifact(el, pageRect) {
    if (!el || el.nodeType !== 1) return false;
    const tag = el.tagName;
    
    if (['IMG','SVG','CANVAS','PATH','BUTTON','A','INPUT','TEXTAREA','SELECT'].includes(tag)) return false;
    
    if ((el.textContent || '').trim().length > 0) return false;
    
    const cls = (el.className || '').toString();
    if (/\bdot\b|\bdots\b|\bcarousel\b|\bcarousel-dots\b/.test(cls)) return false;
    const style = window.getComputedStyle(el);
    
    if (style.display === 'none' || style.visibility === 'hidden' || parseFloat(style.opacity) === 0) return false;
    const r = el.getBoundingClientRect();
    
    if (r.width <= 14 && r.height <= 14) {
      
      const relTop = r.top - pageRect.top;
      const relLeft = r.left - pageRect.left;
      
      if (relTop >= -2 && relTop <= 24 && relLeft >= -2 && relLeft <= 24) {
        
        const bg = style.backgroundColor || '';
        
        if (/rgba?\(\s*255\s*,\s*255\s*,\s*255/i.test(bg) || bg === 'white' || bg === '#fff' || bg === '#ffffff') {
          return true;
        }
        
        if ((style.borderRadius && style.borderRadius !== '0px') && (bg === 'transparent' || bg === 'rgba(0, 0, 0, 0)')) {
          return true;
        }
      }
    }
    return false;
  }
  function scanAndRemove() {
    ['cabin-page','storage-page'].forEach(pageId => {
      const page = document.getElementById(pageId);
      if (!page) return;
      const pageRect = page.getBoundingClientRect();
      
      const all = page.querySelectorAll('*');
      for (const el of all) {
        try {
          if (isLikelyArtifact(el, pageRect)) {
            console.log('Removing tiny artifact element:', el);
            
            el.style.display = 'none';
            el.dataset.__removed_by_fix = 'true';
          }
        } catch (err) {
          console.error('artifact-check error', err);
        }
      }
    });
  }
  
  document.addEventListener('DOMContentLoaded', () => {
    setTimeout(scanAndRemove, 150); 
  });
  
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') setTimeout(scanAndRemove, 80);
  });
  
  setTimeout(scanAndRemove, 500);
})();
(function() {
    const catalog = document.getElementById('products-page');
    if (!catalog) return;
    
    ['gesturestart', 'gesturechange', 'gestureend'].forEach(eventName => {
        catalog.addEventListener(eventName, e => {
            e.preventDefault();
            
        }, { passive: false });
    });
    
    document.addEventListener('gesturestart', function(e) {
        if (catalog.style.display !== 'none') {
            e.preventDefault();
        }
    }, { passive: false });
})();
document.addEventListener('touchstart', function(e) {
    const catalogControls = [
        '#sortSelect',
        '#searchInputProducts', 
        '.categories-dropdown',
        '.category-item',
        '.filter-btn'
    ];
    
    const isControl = catalogControls.some(selector => e.target.closest(selector));
    
    if (isControl) {
        console.log("🔒 Блокируем свайп для элемента управления");
        
    }
}, true);
(function() {
  console.log("🔄 Magic Swipe - Fixed Pages with Expenses");
  
  
  const SWIPE_THRESHOLD = 15;
  const MIN_SWIPE_DISTANCE = 45;
  const ANIM_MS = 380;
  
  const SWIPE_BACK_THRESHOLD = 50;
  const MAGIC_PAGES = ['payment-page', 'reviews-page', 'profile-page', 'expenses-page'];
  const NAV_PAGE_IDS = ['main-page', 'cabinet-page', 'storage-page'];
  
  
  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent);
  
  let startX = 0, startY = 0;
  let currentX = 0, currentY = 0;
  let isSwiping = false;
  let swipeDirection = null;
  let currentPage = null;
  let nextPage = null;
  let isHorizontalSwipe = false;
  let activeSwipeType = null;
  
  const swipeStyles = `
    .swipe-page {
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      transition: transform ${ANIM_MS}ms ease;
      z-index: 100;
      ${isIOS ? '-webkit-overflow-scrolling: touch;' : ''}
    }
    
    /* СТРАНИЦЫ КОТОРЫЕ НЕ ДВИГАЮТСЯ ВИЗУАЛЬНО */
    #payment-page,
    #reviews-page, 
    #profile-page,
    #expenses-page {
      transform: none !important;
      transition: none !important;
    }
    
    .swipe-no-transition {
      transition: none !important;
    }
    
    .swipe-back-shadow {
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background: rgba(0, 0, 0, 0.1);
      z-index: 9998;
      opacity: 0;
      transition: opacity ${ANIM_MS}ms ease;
      pointer-events: none;
    }
    
    /* iOS ОПТИМИЗАЦИЯ */
    ${isIOS ? `
    body {
      -webkit-touch-callout: none;
      -webkit-user-select: none;
      -webkit-tap-highlight-color: transparent;
    }
    html, body {
      overscroll-behavior: none;
      -webkit-overflow-scrolling: touch;
    }
    ` : ''}
  `;
  if (!document.getElementById('magic-swipe-styles')) {
    const styleEl = document.createElement('style');
    styleEl.id = 'magic-swipe-styles';
    styleEl.textContent = swipeStyles;
    document.head.appendChild(styleEl);
  }
  // ===== ОБЩИЕ ФУНКЦИИ =====
  function getCurrentPage() {
    const pages = ['main-page', 'cabinet-page', 'storage-page', 'payment-page', 'reviews-page', 'profile-page', 'expenses-page'];
    for (const pageId of pages) {
      const page = document.getElementById(pageId);
      if (page && getComputedStyle(page).display !== 'none') {
        return page;
      }
    }
    return document.getElementById('main-page');
  }
  function getCurrentPageId() {
    const page = getCurrentPage();
    return page ? page.id : null;
  }
  function canSwipeFromPage(pageId, direction) {
    
    const catalog = document.getElementById('products-page');
    if (catalog && (productsPageVisible || (catalog.style.display !== 'none' && !catalog.classList.contains('catalog-hidden')))) {
      return false;
    }
    
    
    if (MAGIC_PAGES.includes(pageId)) {
      return direction === 'right';
    }
    
    const swipeRules = {
      'main-page': { 'left': true, 'right': true },
      'cabinet-page': { 'right': true, 'left': false },
      'storage-page': { 'left': true, 'right': false }
    };
    return swipeRules[pageId]?.[direction] || false;
  }
  function getNextPageId(currentPageId, direction) {
    const pageMap = {
      'main-page': { 'left': 'cabinet-page', 'right': 'storage-page' },
      'cabinet-page': { 'right': 'main-page' },
      'storage-page': { 'left': 'main-page' },
      'payment-page': { 'right': 'cabinet-page' },
      'reviews-page': { 'right': 'cabinet-page' },
      'profile-page': { 'right': 'cabinet-page' },
      'expenses-page': { 'right': 'cabinet-page' }
    };
    return pageMap[currentPageId]?.[direction];
  }
  function updateBottomNav() {
    const currentPage = getCurrentPage();
    if (!currentPage) return;
    
    const treasureNav = document.getElementById('treasure-nav-item');
    if (!treasureNav) return;
    
    const arrowIcon = treasureNav.querySelector('.down-arrow-icon');
    const follenshaidText = treasureNav.querySelector('.follenshaid-text');
    const label = treasureNav.querySelector('.label');
    
    if (currentPage.id === 'main-page') {
      if (arrowIcon) arrowIcon.style.display = 'block';
      if (follenshaidText) follenshaidText.style.display = 'none';
      if (label) label.style.display = 'block';
    } else {
      if (arrowIcon) arrowIcon.style.display = 'none';
      if (follenshaidText) follenshaidText.style.display = 'block';
      if (label) label.style.display = 'none';
    }
    
    const navItems = document.querySelectorAll('.nav-item');
    navItems.forEach(item => {
      item.classList.remove('active');
      const indicator = item.querySelector('.active-indicator');
      if (indicator) indicator.remove();
    });
    
    const pageToNavMap = {
      'main-page': 'treasure-nav-item',
      'cabinet-page': 'cabinet-nav-item', 
      'storage-page': 'storage-nav-item'
    };
    
    const navId = pageToNavMap[currentPage.id];
    if (navId) {
      const activeNav = document.getElementById(navId);
      if (activeNav) {
        activeNav.classList.add('active');
      }
    }
  }
function showPage(pageId) {
    if (!pageId) return;
    const targetPage = typeof pageId === 'string' ? document.getElementById(pageId) : pageId;
    if (!targetPage) return;

    animatePageChange(targetPage);

    if (pageId === 'storage-page' || targetPage.id === 'storage-page') {
      if (typeof loadStorageCart === 'function') setTimeout(() => loadStorageCart(), 120);
      if (typeof renderStorageCart === 'function') setTimeout(() => renderStorageCart(), 120);
    }

    setTimeout(updateBottomNav, 80);

    if (typeof updateNavigationIcon === 'function') {
      setTimeout(() => updateNavigationIcon(targetPage.id), 100);
    }
    if (typeof updateCartIconCount === 'function') setTimeout(() => updateCartIconCount(), 140);
    if (typeof updateStorageBadge === 'function') setTimeout(() => updateStorageBadge(), 140);
    if (typeof triggerVibration === 'function') setTimeout(() => triggerVibration(), 180);
}
(function() {
  function setHiddenForHeaders(hide) {
    const headers = Array.from(document.querySelectorAll('.header, [id$="Header"]'));
    headers.forEach(h => {
      
      if (h.closest && h.closest('#storage-page')) return;
      if (hide) {
        if (h.dataset._origStyles === undefined) {
          h.dataset._origStyles = JSON.stringify({
            display: h.style.display || '',
            visibility: h.style.visibility || '',
            height: h.style.height || '',
            overflow: h.style.overflow || ''
          });
        }
        h.style.display = 'none';
        h.style.visibility = 'hidden';
        h.style.height = '0';
        h.style.overflow = 'hidden';
      } else {
        try {
          const orig = JSON.parse(h.dataset._origStyles || '{}');
          h.style.display = orig.display || '';
          h.style.visibility = orig.visibility || '';
          h.style.height = orig.height || '';
          h.style.overflow = orig.overflow || '';
        } catch (e) {
          h.style.display = '';
          h.style.visibility = '';
          h.style.height = '';
          h.style.overflow = '';
        }
        delete h.dataset._origStyles;
      }
    });
    
    if (hide) {
      if (!document.body.dataset._origPaddingTop) {
        document.body.dataset._origPaddingTop = document.body.style.paddingTop || getComputedStyle(document.body).paddingTop || '';
      }
      document.body.style.paddingTop = '0px';
    } else {
      document.body.style.paddingTop = document.body.dataset._origPaddingTop || '';
      delete document.body.dataset._origPaddingTop;
    }
    
    const tabsEls = document.querySelectorAll('.tabs-container, .tabs');
    tabsEls.forEach(el => {
      if (hide) {
        if (!el.dataset._origTop) el.dataset._origTop = el.style.top || getComputedStyle(el).top || '';
        el.style.top = '0';
      } else {
        el.style.top = el.dataset._origTop || '';
        delete el.dataset._origTop;
      }
    });
  }
  function shouldHideForPage(pageId) {
    
    if (pageId === 'storage-page' || pageId === 'storagePage') return true;
    const storage = document.getElementById('storage-page');
    if (storage && getComputedStyle(storage).display !== 'none') return true;
    return false;
  }
  function updateHeaderVisibility(pageId) {
    const hide = shouldHideForPage(pageId);
    setHiddenForHeaders(hide);
  }
  
  if (typeof window.showPage === 'function') {
    const orig = window.showPage;
    window.showPage = function(pageId) {
      try { orig(pageId); } catch (e) { console.error('Ошибка в оригинальной showPage:', e); }
      
      setTimeout(function() { updateHeaderVisibility(pageId); }, 30);
    };
  }
  
  document.addEventListener('DOMContentLoaded', function() {
    const current = (typeof getCurrentPageId === 'function') ? getCurrentPageId() : null;
    updateHeaderVisibility(current);
  });
  
  const observer = new MutationObserver(function() {
    const current = (typeof getCurrentPageId === 'function') ? getCurrentPageId() : null;
    updateHeaderVisibility(current);
  });
  observer.observe(document.body, { attributes: true, subtree: true, childList: true });
})(); 
  
  function handleTouchStart(e) {
    if (isSwiping || e.touches.length !== 1) return;
    if (e.target.closest('input, textarea, select, button, a, .no-swipe')) return;
    if (window.catalogOpened) return;
    if (typeof productsPageVisible !== 'undefined' && productsPageVisible) return;
    const catalog = document.getElementById('products-page');
    if (catalog) {
      const catalogVisible = getComputedStyle(catalog).display !== 'none' && !catalog.classList.contains('catalog-hidden');
      if (catalogVisible) {
        // Проверка: если каталог открыт недавно и нет прокрутки - блокируем обработку жестов
        const timeSinceOpen = Date.now() - (window.catalogOpenTime || 0);
        const feed = document.getElementById('productsFeed');
        const feedScroll = feed ? Math.round(feed.scrollTop || 0) : 0;
        const hasScrolled = window.catalogHasScrolled !== undefined ? window.catalogHasScrolled : false;
        
        if (timeSinceOpen < CATALOG_OPEN_PROTECTION_TIME && feedScroll <= 1 && !hasScrolled) {
          const protectedSelectors = [
            '.search-input', '.search-container', '.filter-chip', '.category-item',
            '.filters-compact', '.catalog-nav', '.product-card', '.product-card-ios',
            '.shop-card', 'button', 'input', 'select', 'a', 'label', '#searchInputProducts'
          ];
          const isProtected = protectedSelectors.some(sel => e.target.closest(sel));
          
          if (!isProtected) {
            console.log("🚫 Блокируем обработку жестов в handleTouchStart - каталог недавно открыт");
            return;
          }
        }
        return;
      }
    }
    const t = e.touches[0];
    startX = t.clientX;
    startY = t.clientY;
    currentX = startX;
    currentY = startY;
    
    // сброс предыдущих трансформаций, чтобы не дёргало
    if (currentPage) {
      currentPage.style.transform = '';
      currentPage.style.transition = '';
    }
    if (nextPage) {
      nextPage.style.transform = '';
      nextPage.style.transition = '';
      nextPage.style.display = 'none';
    }
    
    currentPage = getCurrentPage();
    if (!currentPage) return;
    const currentPageId = currentPage.id;
    
    if (MAGIC_PAGES.includes(currentPageId)) {
      activeSwipeType = 'magic';
      currentPage.classList.add('swipe-no-transition');
    } else if (['main-page', 'cabinet-page', 'storage-page'].includes(currentPageId)) {
      activeSwipeType = 'navigation';
      currentPage.classList.add('swipe-no-transition');
    } else {
      activeSwipeType = null;
      return;
    }
    isSwiping = true;
    swipeDirection = null;
    nextPage = null;
    isHorizontalSwipe = false;
  }
  function handleTouchMove(e) {
    if (!isSwiping || !currentPage || !activeSwipeType) return;
    if (window.catalogOpened) {
      isSwiping = false;
      return;
    }
    if (typeof productsPageVisible !== 'undefined' && productsPageVisible) {
      isSwiping = false;
      return;
    }
    const catalog = document.getElementById('products-page');
    if (catalog) {
      const catalogVisible = getComputedStyle(catalog).display !== 'none' && !catalog.classList.contains('catalog-hidden');
      if (catalogVisible) {
        isSwiping = false;
        return;
      }
    }
    const t = e.touches[0];
    currentX = t.clientX;
    currentY = t.clientY;
    
    const dx = currentX - startX;
    const dy = currentY - startY;
    if (!isHorizontalSwipe && Math.abs(dx) > SWIPE_THRESHOLD && Math.abs(dx) > Math.abs(dy)) {
      isHorizontalSwipe = true;
      swipeDirection = dx > 0 ? 'right' : 'left';
      
      if (!canSwipeFromPage(currentPage.id, swipeDirection)) {
                isSwiping = false;
                currentPage.style.transform = '';
                if (nextPage) {
                    nextPage.style.transform = '';
                    nextPage.style.display = 'none';
                }
                return;
      }
      
      const nextPageId = getNextPageId(currentPage.id, swipeDirection);
      if (nextPageId && activeSwipeType === 'navigation') {
        nextPage = document.getElementById(nextPageId);
        if (nextPage) {
          nextPage.classList.add('swipe-no-transition');
          nextPage.style.display = 'block';
          nextPage.style.transition = 'none';
          nextPage.classList.add('swipe-no-transition');
          nextPage.style.transform = swipeDirection === 'right' ? 'translate3d(-100%, 0, 0)' : 'translate3d(100%, 0, 0)';
        }
      }
    }
    if (isHorizontalSwipe && swipeDirection) {
      e.preventDefault();
      
      if (activeSwipeType === 'navigation') {
        currentPage.style.transform = `translate3d(${dx}px, 0, 0)`;
        if (nextPage) {
          const nextPageOffset = swipeDirection === 'right' ? dx - window.innerWidth : dx + window.innerWidth;
          nextPage.style.transform = `translate3d(${nextPageOffset}px, 0, 0)`;
        }
      } else if (activeSwipeType === 'magic') {
        
      }
    }
  }
  function handleTouchEnd(e) {
    if (!isSwiping || !currentPage || !activeSwipeType) return;
    if (window.catalogOpened) {
      resetSwipe(document.querySelector('.swipe-back-shadow'));
      return;
    }
    if (typeof productsPageVisible !== 'undefined' && productsPageVisible) {
      resetSwipe(document.querySelector('.swipe-back-shadow'));
      return;
    }
    const catalog = document.getElementById('products-page');
    if (catalog) {
      const catalogVisible = getComputedStyle(catalog).display !== 'none' && !catalog.classList.contains('catalog-hidden');
      if (catalogVisible) {
        resetSwipe(document.querySelector('.swipe-back-shadow'));
        return;
      }
    }
    const dx = currentX - startX;
    const shadow = document.querySelector('.swipe-back-shadow');
    const fromPageId = currentPage ? currentPage.id : null;
    const direction = swipeDirection;

    function finishNavigation(nextPageId) {
      if (!nextPageId) {
        resetSwipe(shadow);
        return;
      }

      // если это навигационные страницы — переключаем мгновенно, без page-transition
      if (activeSwipeType === 'navigation' && NAV_PAGE_IDS.includes(nextPageId)) {
        const target = document.getElementById(nextPageId);
        const navPages = NAV_PAGE_IDS.map(id => document.getElementById(id)).filter(Boolean);
        navPages.forEach(p => {
          p.classList.remove('page-enter', 'page-enter-active', 'page-leave', 'page-leave-active', 'swipe-no-transition');
          p.style.display = p.id === nextPageId ? 'block' : 'none';
          p.style.transform = '';
          p.style.opacity = '';
          p.style.transition = '';
          p.style.transitionDuration = '';
          p.style.transitionTimingFunction = '';
          p.style.zIndex = '';
        });
        currentPage = target || currentPage;
        updateActiveNavForPage(nextPageId);
        skipNextPageAnimation = false;
        isPageAnimating = false;
        queuedPage = null;
        if (typeof updateNavigationIcon === 'function') setTimeout(() => updateNavigationIcon(nextPageId), 60);
        if (typeof updateCartIconCount === 'function') setTimeout(() => updateCartIconCount(), 80);
        if (typeof updateStorageBadge === 'function') setTimeout(() => updateStorageBadge(), 80);
        if (typeof triggerVibration === 'function') setTimeout(() => triggerVibration(), 100);
        setTimeout(updateBottomNav, 60);
        // обнуляем nextPage, чтобы resetSwipe не прятал целевую страницу
        nextPage = null;
        resetSwipe(shadow);
        return;
      }

      // отключаем вторую анимацию (page-transition) для остальных свайпов
      skipNextPageAnimation = true;
      isPageAnimating = false;
      queuedPage = null;

      const fromPage = fromPageId ? document.getElementById(fromPageId) : null;
      const targetPage = document.getElementById(nextPageId);
      if (!fromPage || !targetPage) { showPage(nextPageId); return; }

      // гарантируем, что цель видима на время дотяжки
      targetPage.style.display = 'block';
      targetPage.style.zIndex = '101';
      fromPage.style.zIndex = '100';

      fromPage.classList.remove('swipe-no-transition');
      targetPage.classList.remove('swipe-no-transition');
      fromPage.style.transition = `transform ${ANIM_MS}ms ease`;
      targetPage.style.transition = `transform ${ANIM_MS}ms ease`;

      let completed = false;
      const cleanup = () => {
        if (completed) return;
        completed = true;
        skipNextPageAnimation = true;
        showPage(nextPageId);
        fromPage.style.transform = '';
        targetPage.style.transform = '';
        targetPage.style.zIndex = '';
        fromPage.style.zIndex = '';
        fromPage.classList.remove('swipe-no-transition');
        targetPage.classList.remove('swipe-no-transition');
        fromPage.style.transition = '';
        targetPage.style.transition = '';
      };

      const onceOpts = { once: true };
      fromPage.addEventListener('transitionend', cleanup, onceOpts);
      targetPage.addEventListener('transitionend', cleanup, onceOpts);

      // Двойной rAF, чтобы дать время снять no-transition перед анимацией
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          fromPage.style.transform = direction === 'right' ? 'translate3d(100%, 0, 0)' : 'translate3d(-100%, 0, 0)';
          targetPage.style.transform = 'translate3d(0, 0, 0)';
        });
      });

      setTimeout(cleanup, ANIM_MS + 80);
    }
    
    if (isHorizontalSwipe && swipeDirection && Math.abs(dx) > MIN_SWIPE_DISTANCE) {
      if (activeSwipeType === 'navigation') {
        const nextPageId = getNextPageId(currentPage.id, swipeDirection);
        if (nextPageId) {
          nextPage = document.getElementById(nextPageId);
          if (nextPage) {
            nextPage.style.display = 'block';
            nextPage.style.transition = 'none';
            nextPage.style.transform = swipeDirection === 'right' ? 'translate3d(-100%, 0, 0)' : 'translate3d(100%, 0, 0)';
          }
          finishNavigation(nextPageId);
        } else {
          resetSwipe(shadow);
        }
      } else if (activeSwipeType === 'magic' && swipeDirection === 'right' && dx > SWIPE_BACK_THRESHOLD) {
        
        if (currentPage.id === 'payment-page' && typeof hidePaymentPage === 'function') hidePaymentPage();
        if (currentPage.id === 'reviews-page' && typeof hideReviewsPage === 'function') hideReviewsPage();
        if (currentPage.id === 'profile-page' && typeof hideProfilePage === 'function') hideProfilePage();
        if (currentPage.id === 'expenses-page' && typeof hideExpensesPage === 'function') hideExpensesPage();
        
        if (typeof triggerVibration === 'function') triggerVibration(40);
      } else {
        resetSwipe(shadow);
      }
    } else {
      resetSwipe(shadow);
    }
    
    isSwiping = false;
    swipeDirection = null;
    currentPage = null;
    nextPage = null;
    isHorizontalSwipe = false;
    activeSwipeType = null;
  }
  function resetSwipe(shadow) {
    if (currentPage) {
      currentPage.style.transform = '';
      currentPage.classList.remove('swipe-no-transition');
      currentPage.style.transition = '';
    }
    if (nextPage && (!NAV_PAGE_IDS.includes(nextPage.id))) {
      nextPage.style.display = 'none';
      nextPage.classList.remove('swipe-no-transition');
      nextPage.style.transform = '';
      nextPage.style.transition = '';
    }
    if (shadow) shadow.style.opacity = '0';
  }
  
  function initMagicSwipes() {
    const shadow = document.createElement('div');
    shadow.className = 'swipe-back-shadow';
    document.body.appendChild(shadow);
    
    ['main-page', 'cabinet-page', 'storage-page', 'payment-page', 'reviews-page', 'profile-page', 'expenses-page'].forEach(pageId => {
      const page = document.getElementById(pageId);
      if (page) page.classList.add('swipe-page');
    });
    
    document.addEventListener('touchstart', handleTouchStart, { passive: true });
    document.addEventListener('touchmove', handleTouchMove, { passive: false });
    document.addEventListener('touchend', handleTouchEnd, { passive: true });
    document.addEventListener('touchcancel', handleTouchEnd, { passive: true });
    
    console.log("✅ Magic swipe system with Expenses - 4 fixed pages! iOS: " + isIOS);
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initMagicSwipes);
  } else {
    initMagicSwipes();
  }
})();
function isIOS() {
    return /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
}
function startBubbleVibration() {
    if (window.Telegram?.WebApp?.HapticFeedback) {
        setTimeout(() => {
            const duration = 2000;
            const endTime = Date.now() + duration;
            (function bubblePop() {
                if (Date.now() < endTime) {
                    const type = Math.random() > 0.5 ? 'light' : 'medium';
                    Telegram.WebApp.HapticFeedback.impactOccurred(type);
                    const nextDelay = Math.random() * (150 - 30) + 30;
                    setTimeout(bubblePop, nextDelay);
                }
            })();
        }, 1000);
    }
}
function initMainApplication() {
    console.log("🚀 Запуск основного приложения");
    
    
    setTimeout(() => {
        try {
            if (typeof initUserData === 'function') initUserData();
            if (typeof initSwipeHandlers === 'function') initSwipeHandlers();
            if (typeof initPaymentPage === 'function') initPaymentPage();
            
           
            if (document.getElementById('storage-page') && typeof initStoragePage === 'function') {
                initStoragePage();
            }
            
        } catch (error) {
            console.log("Некоторые функции не найдены:", error);
        }
    }, 100);
}
function hideLoading() {
    const loadingContainer = document.getElementById('loadingContainer');
    if (!loadingContainer) return;
    
    loadingContainer.style.opacity = '0';
    
    setTimeout(() => {
        loadingContainer.style.display = 'none';
        initMainApplication();
    }, 800);
}
function initVideoLoading() {
    const video = document.getElementById('loadingVideo');
    const fallback = document.getElementById('iosFallback');
    
    if (!video) {
        setTimeout(hideLoading, 2000);
        return;
    }
    
    if (isIOS()) {
        video.setAttribute('autoplay', '');
        video.setAttribute('playsinline', '');
        video.setAttribute('webkit-playsinline', '');
    }
    video.addEventListener('loadeddata', function() {
        console.log("✅ Видео загружено");
        
        video.play()
            .then(() => {
                console.log("▶️ Видео запущено");
                startBubbleVibration();
            })
            .catch(error => {
                console.log("⚠️ Автозапуск заблокирован");
                if (fallback) fallback.style.display = 'block';
                startBubbleVibration();
                setTimeout(hideLoading, 3000);
            });
    });
    video.addEventListener('ended', hideLoading);
    
    video.addEventListener('error', function() {
        console.log("❌ Ошибка видео");
        if (fallback) fallback.style.display = 'block';
        startBubbleVibration();
        setTimeout(hideLoading, 2500);
    });
    
    video.load();
    
    
    setTimeout(hideLoading, 8000);
}
document.addEventListener('DOMContentLoaded', function() {
    console.log("📱 Инициализация загрузки");
    
    if (window.Telegram?.WebApp) {
        Telegram.WebApp.ready();
        Telegram.WebApp.expand();
    }
    
    setTimeout(initVideoLoading, 100);
});
setTimeout(() => {
    const loadingContainer = document.getElementById('loadingContainer');
    if (loadingContainer && loadingContainer.style.display !== 'none') {
        console.log("🔄 Аварийный запуск приложения");
        loadingContainer.style.display = 'none';
        initMainApplication();
    }
}, 9000);
  const tg = window.Telegram.WebApp;
  tg.expand();
  
  if (tg.disableVerticalSwipes) {
    tg.disableVerticalSwipes();
    console.log("✅ Swipe-to-close disabled, scrolling still works");
  }
  
  document.addEventListener("copy", e => e.preventDefault());
  document.addEventListener("cut", e => e.preventDefault());
  document.addEventListener("contextmenu", e => e.preventDefault());
  
  document.addEventListener("gesturestart", e => e.preventDefault());
  document.addEventListener("gesturechange", e => e.preventDefault());
  document.addEventListener("gestureend", e => e.preventDefault());
  document.addEventListener("dblclick", e => e.preventDefault());
  async function loadCatalog() {
    console.log("🔄 Updating catalog...");
    
    const res = await fetch("https://telegram-app-18-va0x.onrender.com/catalog"); 
    const data = await res.json();
    renderCatalog(data.products); 
  }
  
  window.addEventListener("load", loadCatalog);
  
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") {
      loadCatalog();
    }
  });
let currentPaymentId = null;
let pollInterval = null;
document.addEventListener("DOMContentLoaded", () => {
  const continueBtn = document.getElementById("continueBtn");
  if (continueBtn) {
    continueBtn.addEventListener("click", processPayment);
  }
  
  updateBalance();
});
async function processPayment() {
  try {
    const amount = parseFloat(document.getElementById("amountInput").value);
    if (!amount || amount <= 0) {
      alert("Введи сумму, братишка ⚓️");
      return;
    }
    const tgUser = Telegram.WebApp.initDataUnsafe.user;
    if (!tgUser) {
      alert("Не удалось определить пользователя Telegram");
      return;
    }
    const payload = {
      telegramId: String(tgUser.id),
      amount: amount
    };
    const res = await fetch(`${(window.BACKEND_URL || BACKEND_URL)}/payments/create`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    console.log("📡 Backend response:", data);
    if (data.success && data.paymentUrl) {
      currentPaymentId = data.paymentId;
      
      if (Telegram.WebApp && Telegram.WebApp.openLink) {
        Telegram.WebApp.openLink(data.paymentUrl);
      } else {
        window.open(data.paymentUrl, "_blank");
      }
      
      startPollingStatus(payload.telegramId, amount);
    } else {
      alert("Ошибка при создании платежа: " + (data.error || "unknown"));
    }
  } catch (err) {
    console.error("❌ Payment error:", err);
    alert("Ошибка при обработке платежа");
  }
}
function startPollingStatus(telegramId, amount) {
  if (pollInterval) clearInterval(pollInterval);
  pollInterval = setInterval(async () => {
    try {
      const res = await fetch(`${(window.BACKEND_URL || BACKEND_URL)}/users/${telegramId}/balance`);
      const data = await res.json();
      if (data.success) {
        
        const balanceElement = document.getElementById("userBalance");
        if (balanceElement) {
          balanceElement.textContent = data.balance + " ₽";
        }
        console.log("💰 Новый баланс:", data.balance);
        
        clearInterval(pollInterval);
      }
    } catch (err) {
      console.error("❌ Error polling status:", err);
    }
  }, 5000);
}
async function updateBalance() {
  try {
    const tgUser = Telegram.WebApp.initDataUnsafe.user;
    if (!tgUser) return;
    const res = await fetch(`${(window.BACKEND_URL || BACKEND_URL)}/users/${tgUser.id}/balance`);
    const data = await res.json();
    if (data.success) {
      const balanceElement = document.getElementById("userBalance");
      if (balanceElement) {
        balanceElement.textContent = data.balance + " ₽";
      }
    }
  } catch (err) {
    console.error("❌ Balance update error:", err);
  }
}
document.addEventListener('touchstart', function(e) {
    
    const categoryButton = e.target.closest('.category-item') || 
                          e.target.closest('[data-category]') ||
                          e.target.closest('.segment-btn') ||
                          e.target.closest('.segment-button') ||
                          e.target.closest('.tab-item') ||
                          e.target.closest('.filter-btn') ||
                          e.target.closest('#sortSelect') ||
                          e.target.closest('#searchInputProducts');
    if (categoryButton) {
        console.log("🛑 Блокируем свайп на кнопке:", categoryButton.className);
        
        
        const blockSwipe = function(event) {
            
            
        };
        
        
        categoryButton.addEventListener('touchmove', blockSwipe, { passive: false });
        categoryButton.addEventListener('touchend', blockSwipe, { passive: false });
        
        
        
        
    }
}, true);
document.addEventListener('touchstart', function(e) {
    const productsPage = document.getElementById('products-page');
    if (!productsPage || productsPage.style.display !== 'block') return;
    
    
    const interactiveElements = [
        '.category-item', '[data-category]', '.segment-btn', '.filter-btn',
        '#sortSelect', '#searchInputProducts', 'button', 'select', 'input'
    ];
    
    const isInteractive = interactiveElements.some(selector => 
        e.target.closest(selector)
    );
    
    if (isInteractive) {
        console.log("🔒 Блокируем свайп для интерактивного элемента");
        
    }
}, true);
function showProductsPage() {
    console.log("📱 Opening products page");
    
    const productsPage = document.getElementById('products-page');
    
    if (!productsPage || !isMainPageActive() || !canOpenShopFromMain()) return;
    
    productsPage.classList.remove('catalog-hidden');
    productsPage.classList.add('catalog-anim');
    productsPage.style.setProperty('--catalog-anim-duration', `${CATALOG_ANIM_MS}ms`);
    productsPage.style.setProperty('--catalog-anim-ease', CATALOG_ANIM_EASE);
    productsPage.style.display = 'block';
    productsPage.classList.remove('open');
    productsPage.getBoundingClientRect();
    
    requestAnimationFrame(() => {
        productsPage.classList.add('open');
        
        
        loadProductsData();
        
        
        setTimeout(() => {
            initFilters();
            
            
            const chips = document.querySelectorAll('.filter-chip');
            console.log("✅ Filters ready, count:", chips.length);
            
        }, 200);
        
    });
    
    triggerVibration(40);
}
async function loadProductsData(category = 'all', searchQuery = '') {
    console.log("🔄 Loading products with filters:", { 
        category: category, 
        searchQuery: searchQuery 
    });
    
    const productsFeed = document.getElementById('productsFeed');
    if (!productsFeed) return;
   
    productsFeed.innerHTML = 
        `<div style="grid-column:1/-1; text-align:center; padding:40px;">
            <div style="font-size:48px; margin-bottom:16px;">⏳</div>
            <p>Загрузка товаров...</p>
        </div>`;
    try {
        
        let productsToShow = [];
        
        try {
            const response = await fetch(`${(window.BACKEND_URL || BACKEND_URL)}/products`);
            if (response.ok) {
                const backendProducts = await response.json();
                productsToShow = backendProducts;
                console.log("✅ Products from backend:", productsToShow.length);
            } else {
                throw new Error("Backend not available");
            }
        } catch (error) {
            console.log("⚠️ Using local products data");
            productsToShow = window.productsData || getDefaultProducts();
        }
        
        allProducts = productsToShow;
        
        
        let filteredProducts = [...productsToShow];
        
 
    if (category !== 'all') {
        const beforeFilter = filteredProducts.length;
        filteredProducts = filteredProducts.filter(product => 
            product.category === category
        );
        console.log(`📁 Category filter: ${beforeFilter} → ${filteredProducts.length} items`);
    }
        
        if (category !== 'all') {
            filteredProducts = filteredProducts.filter(product => 
                product.category === category
            );
            console.log(`📁 After category filter (${category}):`, filteredProducts.length);
        }
        
        
        if (searchQuery && searchQuery.trim() !== '') {
            const query = searchQuery.toLowerCase().trim();
            filteredProducts = filteredProducts.filter(product =>
                product.title.toLowerCase().includes(query) || 
                (product.description && product.description.toLowerCase().includes(query)) ||
                (product.category && product.category.toLowerCase().includes(query))
            );
            console.log(`🔍 After search (${query}):`, filteredProducts.length);
        }
        
        renderProductsIOS(filteredProducts);
        
    } catch (error) {
        console.error("❌ Error loading products:", error);
        productsFeed.innerHTML = 
            `<div style="grid-column:1/-1; text-align:center; padding:40px; color:#8E8E93;">
                <div style="font-size:48px; margin-bottom:16px;">😕</div>
                <h3>Ошибка загрузки</h3>
                <button onclick="loadProductsData()" style="margin-top:16px; padding:10px 20px; background:#007AFF; border:none; border-radius:10px; color:white;">
                    Повторить
                </button>
            </div>`;
    }
}
function renderProductsIOS(productsList) {
    const productsFeed = document.getElementById('productsFeed');
    if (!productsFeed) return;
    
    
    productsFeed.innerHTML = '';
    
    if (!productsList || productsList.length === 0) {
        productsFeed.innerHTML = `
            <div style="grid-column:1/-1; text-align:center; padding:60px 20px; color:#8E8E93;">
                <div style="font-size:48px; margin-bottom:16px; opacity:0.5;">🔍</div>
                <h3>Товары не найдены</h3>
                <p>Попробуйте изменить поиск или категорию</p>
                <button onclick="resetFilters()" style="margin-top:16px; padding:10px 20px; background:#007AFF; border:none; border-radius:10px; color:white;">
                    Сбросить фильтры
                </button>
            </div>
        ;
        return;
    }
    
    
    const gridContainer = document.createElement('div');
    gridContainer.style.cssText = 
        display: grid;
        grid-template-columns: repeat(2, 1fr);
        gap: 12px;
        padding: 16px;
        width: 100%;
    ;
    
    productsList.forEach((product, index) => {
        const cartItem = window.cart && window.cart.find(item => item.productId == product.id);
        const inCart = cartItem && cartItem.quantity > 0;
        
        const productCard = document.createElement('div');
        productCard.className = 'product-card-ios';
        productCard.style.cssText = 
            background: rgba(255,255,255,0.05);
            border: 0.5px solid rgba(255,255,255,0.2);
            border-radius: 14px;
            overflow: hidden;
            transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
        `;
        
        productCard.innerHTML = `
            <div style="position: relative;">
                <img src="${product.image}"
                     style="width: 100%; height: 140px; object-fit: cover; background: #1a1a1a;"
                     onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';">
                <div style="display: none; width: 100%; height: 140px; background: #2a2a2a; align-items: center; justify-content: center; color: #666; font-size: 14px;">
                    📷 Нет фото
                </div>
                ${inCart ?
                    `<div style="position: absolute; top: 8px; right: 8px; background: #d4af37; color: white; padding: 4px 8px; border-radius: 10px; font-size: 12px; font-weight: 500;">
                        ${cartItem.quantity} в складе
                    </div>`
                 : ''}
            </div>
            <div style="padding: 12px;">
                <div style="font-size: 15px; font-weight: 600; line-height: 1.3; margin-bottom: 6px; color: white;
                           overflow: hidden; text-overflow: ellipsis; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical;">
                    ${product.title}
                </div>
                <div style="font-size: 17px; font-weight: 700; color: white; margin-bottom: 10px;">
                    ${(product.price || 0).toLocaleString()} ₽
                </div>
                <div style="display: flex; justify-content: space-between; align-items: center; font-size: 13px; color: #8E8E93; margin-bottom: 10px;">
                    <span>★ ${product.rating || 4.5}</span>
                    <span>${product.reviews || 0} отзывов</span>
                </div>
                <button class="add-to-cart-btn-ios ${inCart ? 'in-cart' : ''}" 
                        style="width: 100%; height: 32px; background: ${inCart ? '#d4af37' : '#007AFF'}; border: none; border-radius: 8px; color: white; font-weight: 600; font-size: 14px; transition: all 0.3s;">
                    ${inCart ? '✓ В складе' : 'В склад'}
                </button>
            </div>
        `;
        
        productCard.addEventListener('click', function(e) {
            if (!e.target.classList.contains('add-to-cart-btn-ios')) {
                showProductModal(product.id);
            }
        });
        
        const addToCartBtn = productCard.querySelector('.add-to-cart-btn-ios');
        if (addToCartBtn) {
            addToCartBtn.addEventListener('click', function(e) {
                e.stopPropagation();
                addToCart(product.id);
                
                this.textContent = '✓ В складе';
                this.style.background = '#d4af37';
            });
        }
        
        
        productCard.style.opacity = '0';
        productCard.style.transform = 'translateY(20px)';
        gridContainer.appendChild(productCard);
        
        setTimeout(() => {
            productCard.style.opacity = '1';
            productCard.style.transform = 'translateY(0)';
        }, index * 100);
    };
    
    productsFeed.appendChild(gridContainer);
}
function showProductModal(productId) {
    console.log("🔄 Opening product modal for:", productId);
    
    const product = productsData.find(p => p.id == productId);
    if (!product) {
        showToast('Товар не найден');
        return;
    }
    
    
    let modal = document.getElementById('productModal');
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'productModal';
        modal.className = 'ios-modal';
        modal.innerHTML = `
            <div class="modal-content">
                <div class="modal-scrollable">
                    <div class="product-modal-content">
                        <div class="product-gallery">
                            <img src="" class="product-main-image" id="modalImage">
                            <div class="image-dots">
                                <div class="image-dot active"></div>
                                <div class="image-dot"></div>
                                <div class="image-dot"></div>
                            </div>
                        </div>
                        
                        <div class="product-info">
                            <h2 id="modalTitle">Название товара</h2>
                            <div class="product-price-large" id="modalPrice">0 ₽</div>
                            <p class="product-description" id="modalDescription">Описание товара...</p>
                        </div>
                        
                        <div class="store-preview">
                            <div class="store-header">
                                <div class="store-avatar">M</div>
                                <div class="store-info">
                                    <h4>Магазин Premium</h4>
                                    <div class="store-rating">★ 4.8 (124 отзыва)</div>
                                </div>
                        </div>
                        
                        <div class="modal-actions">
                            <button class="modal-btn btn-primary" onclick="addToCartFromModal()">
                                📦 Добавить в склад
                            </button>
                            <button class="modal-btn btn-secondary" onclick="checkoutProduct()">
                                ⚡ Быстрый заказ
                            </button>
                            <button class="modal-btn btn-outline" onclick="openReviews()">
                                💬 Смотреть отзывы
                            </button>
                            <button class="modal-btn btn-outline" onclick="closeProductModal()" style="margin-top: 10px;">
                                ✕ Закрыть
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `;
        document.body.appendChild(modal);
        
        
        const modalStyles = `
            .ios-modal {
                position: fixed;
                top: 0;
                left: 0;
                width: 100%;
                height: 100%;
                background: rgba(0,0,0,0.8);
                z-index: 2000;
                display: none;
                align-items: center;
                justify-content: center;
                padding: 20px;
            }
            
            .ios-modal.active {
                display: flex;
                animation: modalFadeIn 0.3s ease;
            }
            
            .modal-content {
                background: #1a1a1a;
                width: 100%;
                max-width: 400px;
                max-height: 80vh;
                border-radius: 20px;
                border: 1px solid rgba(255,255,255,0.2);
                transform: scale(0.9);
                opacity: 0;
                transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
            }
            
            .ios-modal.active .modal-content {
                transform: scale(1);
                opacity: 1;
            }
            
            .modal-scrollable {
                max-height: 60vh;
                overflow-y: auto;
                -webkit-overflow-scrolling: touch;
            }
            
            .product-modal-content {
                padding: 20px;
            }
            
            .product-gallery {
                position: relative;
                margin-bottom: 20px;
            }
            
            .product-main-image {
                width: 100%;
                height: 200px;
                object-fit: cover;
                border-radius: 12px;
                background: #2a2a2a;
            }
            
            .image-dots {
                position: absolute;
                bottom: 12px;
                left: 50%;
                transform: translateX(-50%);
                display: flex;
                gap: 6px;
            }
            
            .image-dot {
                width: 6px;
                height: 6px;
                background: rgba(255,255,255,0.4);
                border-radius: 50%;
                transition: all 0.3s ease;
            }
            
            .image-dot.active {
                background: white;
                width: 20px;
            }
            
            .product-info h2 {
                font-size: 22px;
                font-weight: 700;
                margin-bottom: 8px;
                color: white;
            }
            
            .product-price-large {
                font-size: 24px;
                font-weight: 700;
                margin-bottom: 12px;
                color: white;
            }
            
            .product-description {
                color: #8E8E93;
                line-height: 1.4;
                margin-bottom: 20px;
            }
            
            .store-preview {
                background: rgba(255,255,255,0.05);
                border-radius: 12px;
                padding: 12px;
                margin-bottom: 20px;
                transition: all 0.3s ease;
            }
            
            .store-preview:active {
                background: rgba(255,255,255,0.08);
            }
            
            .store-header {
                display: flex;
                align-items: center;
                gap: 12px;
            }
            
            .store-avatar {
                width: 40px;
                height: 40px;
                border-radius: 10px;
                background: #007AFF;
                display: flex;
                align-items: center;
                justify-content: center;
                font-weight: 600;
                color: white;
            }
            
            .store-info h4 {
                font-size: 16px;
                font-weight: 600;
                margin-bottom: 2px;
                color: white;
            }
            
            .store-rating {
                font-size: 14px;
                color: #8E8E93;
            }
            
            .modal-actions {
                display: flex;
                flex-direction: column;
                gap: 8px;
            }
            
            .modal-btn {
                height: 44px;
                border: none;
                border-radius: 12px;
                font-weight: 600;
                font-size: 16px;
                transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
            }
            
            .modal-btn:active {
                transform: scale(0.98);
            }
            
            .btn-primary {
                background: #007AFF;
                color: white;
            }
            
            .btn-secondary {
                background: rgba(255,255,255,0.1);
                color: white;
            }
            
            .btn-outline {
                background: transparent;
                border: 1px solid rgba(255,255,255,0.2);
                color: white;
            }
            
            @keyframes modalFadeIn {
                from { opacity: 0; }
                to { opacity: 1; }
            }
        `;
        
        const styleSheet = document.createElement('style');
        styleSheet.textContent = modalStyles;
        document.head.appendChild(styleSheet);
        
        
        modal.addEventListener('click', function(e) {
            if (e.target === this) {
                closeProductModal();
            }
        });
    }
    
    
    // Генерируем 3 изображения для товара
    const getProductImages = (product) => {
        const baseImage = product.image || '';
        const images = [];
        
        if (baseImage.includes('picsum.photos')) {
            const randomMatch = baseImage.match(/random=(\d+)/);
            const baseRandom = randomMatch ? parseInt(randomMatch[1]) : product.id;
            images.push(`https://picsum.photos/400/400?random=${baseRandom}`);
            images.push(`https://picsum.photos/400/400?random=${baseRandom + 100}`);
            images.push(`https://picsum.photos/400/400?random=${baseRandom + 200}`);
        } else {
            images.push(baseImage);
            images.push(baseImage);
            images.push(baseImage);
        }
        
        return images;
    };
    
    const productImages = getProductImages(product);
    const gallery = modal.querySelector('.product-gallery');
    
    // Обновляем галерею с каруселью
    gallery.innerHTML = `
        <div class="product-image-carousel-modal" style="position: relative; width: 100%; height: 250px; display: flex; overflow: hidden;">
            ${productImages.map((img, index) => `
                <img src="${img}" 
                     class="carousel-image-modal ${index === 0 ? 'active' : ''}"
                     data-index="${index}"
                     style="width: 100%; height: 250px; object-fit: cover; flex-shrink: 0; display: ${index === 0 ? 'block' : 'none'}; background: #1a1a1a;"
                     onerror="this.style.display='none';">
            `).join('')}
        </div>
        <div class="image-dots" style="position: absolute; bottom: 12px; left: 50%; transform: translateX(-50%); display: flex; gap: 6px; z-index: 2;">
            <div class="image-dot active" data-dot-index="0" style="width: 6px; height: 6px; background: white; border-radius: 50%; transition: all 0.3s ease; cursor: pointer;"></div>
            <div class="image-dot" data-dot-index="1" style="width: 6px; height: 6px; background: rgba(255,255,255,0.4); border-radius: 50%; transition: all 0.3s ease; cursor: pointer;"></div>
            <div class="image-dot" data-dot-index="2" style="width: 6px; height: 6px; background: rgba(255,255,255,0.4); border-radius: 50%; transition: all 0.3s ease; cursor: pointer;"></div>
        </div>
    `;
    
    // Добавляем обработчики свайпа для карусели
    const carouselContainer = gallery.querySelector('.product-image-carousel-modal');
    let currentIndex = 0;
    let startX = 0;
    let startY = 0;
    let currentX = 0;
    let isDragging = false;
    
    const updateCarousel = (index) => {
        const images = carouselContainer.querySelectorAll('.carousel-image-modal');
        const dots = gallery.querySelectorAll('.image-dot');
        
        images.forEach((img, i) => {
            img.style.display = i === index ? 'block' : 'none';
            img.classList.toggle('active', i === index);
        });
        
        dots.forEach((dot, i) => {
            dot.classList.toggle('active', i === index);
            dot.style.background = i === index ? 'white' : 'rgba(255,255,255,0.4)';
        });
        
        currentIndex = index;
    };
    
    // Touch события для свайпа
    gallery.addEventListener('touchstart', (e) => {
        startX = e.touches[0].clientX;
        startY = e.touches[0].clientY;
        isDragging = true;
        e.stopPropagation();
    }, { passive: true });
    
    gallery.addEventListener('touchmove', (e) => {
        if (!isDragging) return;
        currentX = e.touches[0].clientX;
        const diffX = Math.abs(startX - currentX);
        const diffY = Math.abs(startY - e.touches[0].clientY);
        
        if (diffX > diffY && diffX > 10) {
            e.preventDefault();
            e.stopPropagation();
        }
    }, { passive: false });
    
    gallery.addEventListener('touchend', (e) => {
        if (!isDragging) return;
        isDragging = false;
        
        const diffX = startX - currentX;
        const threshold = 50;
        
        if (Math.abs(diffX) > threshold) {
            e.preventDefault();
            e.stopPropagation();
            
            if (diffX > 0 && currentIndex < productImages.length - 1) {
                updateCarousel(currentIndex + 1);
            } else if (diffX < 0 && currentIndex > 0) {
                updateCarousel(currentIndex - 1);
            }
        }
    }, { passive: false });
    
    // Клик на точки для переключения
    const dots = gallery.querySelectorAll('.image-dot');
    dots.forEach((dot, index) => {
        dot.addEventListener('click', (e) => {
            e.stopPropagation();
            updateCarousel(index);
        });
    });
    
    document.getElementById('modalTitle').textContent = product.title;
    document.getElementById('modalPrice').textContent = product.price.toLocaleString() + ' ₽';
    document.getElementById('modalDescription').textContent = product.description;
    
    
    modal.classList.add('active');
    document.body.style.overflow = 'hidden';
    
    triggerVibration(50);
}
function closeProductModal() {
    const modal = document.getElementById('productModal');
    if (modal) {
        modal.classList.remove('active');
        modal.style.display = 'none';
        document.body.style.overflow = 'auto';
    }
    
    // Убеждаемся, что модальное окно каталога тоже закрыто
    const catalogModal = document.getElementById('catalogProductModal');
    if (catalogModal) {
        catalogModal.style.display = 'none';
        catalogModal.classList.remove('active');
        setTimeout(() => {
            catalogModal.remove();
        }, 100);
    }
}
function addToCartFromModal() {
    const modalTitle = document.getElementById('modalTitle').textContent;
    const product = productsData.find(p => p.title === modalTitle);
    
    if (product) {
        addToCart(product.id);
        closeProductModal();
    }
}
function checkoutProduct() {
    const modalTitle = document.getElementById('modalTitle').textContent;
    showToast(`Быстрый заказ: ${modalTitle}`);
    triggerVibration(60);
}
function openReviews() {
    showReviewsPage();
    closeProductModal();
}
function initFilters() {
    console.log("🎛️ Initializing filters...");
    
    
    setTimeout(() => {
        const filterChips = document.querySelectorAll('.filter-chip');
        console.log("🔍 Found filter chips:", filterChips.length);
        
        if (filterChips.length === 0) {
            console.error("❌ No filter chips found! Creating them...");
            createFilterChips();
            return;
        }
        
        filterChips.forEach(chip => {
            
            chip.replaceWith(chip.cloneNode(true));
        });
        
        
        const updatedChips = document.querySelectorAll('.filter-chip');
        
        updatedChips.forEach(chip => {
            chip.addEventListener('click', function(e) {
                
                console.log("🎯 Filter clicked:", this.dataset.category);
                
                
                updatedChips.forEach(c => {
                    c.classList.remove('active');
                    c.style.background = 'rgba(255,255,255,0.08)';
                    c.style.color = 'white';
                });
                
                
                this.classList.add('active');
                this.style.background = '#007AFF';
                this.style.color = 'white';
                
               
                currentCategory = this.dataset.category;
                
                console.log("📁 Filtering by category:", currentCategory);
                
                
                loadProductsData(currentCategory, currentSearchQuery);
                
                
                triggerVibration(30);
            });
        });
        
        
        const allChip = document.querySelector('.filter-chip[data-category="all"]');
        if (allChip) {
            allChip.classList.add('active');
            allChip.style.background = '#007AFF';
        }
        
    }, 100);
}
function createFilterChips() {
    const filtersContainer = document.querySelector('.filters-compact');
    if (!filtersContainer) {
        console.error("❌ Filters container not found!");
        return;
    }
    
    const categories = [
        { category: 'all', name: 'Все' },
        { category: 'watches', name: 'Часы' },
        { category: 'headphones', name: 'Наушники' },
        { category: 'jewelry', name: 'Украшения' },
        { category: 'tshirts', name: 'Одежда' },
        { category: 'electronics', name: 'Электроника' }
    ];
    
    filtersContainer.innerHTML = '';
    
    categories.forEach(cat => {
        const chip = document.createElement('div');
        chip.className = 'filter-chip';
        chip.dataset.category = cat.category;
        chip.textContent = cat.name;
        chip.style.cssText = `
            background: rgba(255,255,255,0.08);
            border: 0.5px solid rgba(255,255,255,0.2);
            border-radius: 8px;
            padding: 6px 12px;
            font-size: 14px;
            white-space: nowrap;
            color: white;
            transition: all 0.3s;
            cursor: pointer;
        `;
        
        filtersContainer.appendChild(chip);
    });
    
    console.log("✅ Filter chips created");
    initFilters();
}
function resetFilters() {
    console.log("🔄 Resetting filters");
    
    
    currentCategory = 'all';
    currentSearchQuery = '';
    
    
    const filterChips = document.querySelectorAll('.filter-chip');
    filterChips.forEach(c => c.classList.remove('active'));
    const allChip = document.querySelector('.filter-chip[data-category="all"]');
    if (allChip) allChip.classList.add('active');
    
    
    const searchInput = document.getElementById('searchInputProducts');
    if (searchInput) searchInput.value = '';
    
    
    loadProductsData();
    
    triggerVibration(40);
}
function initSwipeHandlers() {
    let startY = 0;
    let currentY = 0;
    let isSwiping = false;
    
   
    document.addEventListener('touchstart', function(e) {
        if (window.scrollY <= 0 && e.touches.length === 1) {
            startY = e.touches[0].clientY;
            isSwiping = true;
        }
    });
    
    document.addEventListener('touchmove', function(e) {
        if (!isSwiping) return;
        
        currentY = e.touches[0].clientY;
        const deltaY = startY - currentY;
        
        if (deltaY > 50) {
            e.preventDefault();
            showProductsPage();
            isSwiping = false;
        }
    });
    
    
    // Обработчики свайпа для закрытия каталога отключены - каталог закрывается только через кнопку
    // const productsPage = document.getElementById('products-page');
    // if (productsPage) {
    //     let productsStartY = 0;
    //     let productsCurrentY = 0;
    //     let isProductsSwiping = false;
    //     
    //     productsPage.addEventListener('touchstart', function(e) {
    //         if (this.scrollTop <= 10) {
    //             productsStartY = e.touches[0].clientY;
    //             isProductsSwiping = true;
    //         }
    //     });
    //     
    //     productsPage.addEventListener('touchmove', function(e) {
    //         if (!isProductsSwiping) return;
    //         
    //         productsCurrentY = e.touches[0].clientY;
    //         const deltaY = productsCurrentY - productsStartY;
    //         
    //         if (this.scrollTop <= 10 && deltaY > 0) {
    //             e.preventDefault();
    //             this.style.opacity = String(1 - deltaY / 300);
    //         }
    //     });
    //     
    //     productsPage.addEventListener('touchend', function() {
    //         if (!isProductsSwiping) return;
    //         
    //         const deltaY = productsCurrentY - productsStartY;
    //         
    //         if (this.scrollTop <= 10 && deltaY > 100) {
    //             hideProductsPage();
    //         } else {
    //             this.style.opacity = '1';
    //         }
    //         
    //         isProductsSwiping = false;
    //     });
    // }
}
document.addEventListener('DOMContentLoaded', function() {
    console.log("🎯 Initializing new catalog system");
    
     
    setTimeout(initFilters, 500);
    
    const catalogStyles = `
        #products-page {
            background: #000000;
            color: #FFFFFF;
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            z-index: 1000;
            transform: translateY(100%);
            transition: transform 0.4s cubic-bezier(0.28, 0.11, 0.32, 1);
            border-radius: 20px 20px 0 0;
            overflow: hidden;
        }
        
        .catalog-header {
            background: rgba(0,0,0,0.9);
            padding: 12px 16px;
            border-bottom: 0.5px solid rgba(255,255,255,0.1);
position: sticky;
            top: 0;
            z-index: 100;
        }
        
        .catalog-nav {
            display: flex;
            align-items: center;
            justify-content: space-between;
            margin-bottom: 12px;
        }
        
        .catalog-title {
            font-size: 22px;
            font-weight: 700;
            letter-spacing: -0.5px;
            color: white;
        }
      
        
        .search-container-compact {
            position: relative;
            margin: 8px 0;
        }
        
        .search-input-compact {
            width: 100%;
            height: 36px;
            background: rgba(255,255,255,0.08);
            border: 0.5px solid rgba(255,255,255,0.2);
            border-radius: 10px;
            padding: 0 36px 0 12px;
            color: white;
            font-size: 16px;
        }
        
        .search-icon-compact {
            position: absolute;
            right: 12px;
            top: 50%;
            transform: translateY(-50%);
            color: #8E8E93;
            font-size: 16px;
        }
        
        .filters-compact {
            display: flex;
            gap: 8px;
            margin: 12px 0;
            overflow-x: auto;
            padding-bottom: 4px;
        }
        
        .filter-chip {
            background: rgba(255,255,255,0.08);
            border: 0.5px solid rgba(255,255,255,0.2);
            border-radius: 8px;
            padding: 6px 12px;
            font-size: 14px;
            white-space: nowrap;
            color: white;
            transition: all 0.3s;
        }
        
        .filter-chip.active {
            background: #007AFF;
            border-color: #007AFF;
        }
    `;
    
    const styleSheet = document.createElement('style');
    styleSheet.textContent = catalogStyles;
    document.head.appendChild(styleSheet);
    
    
    initSwipeHandlers();
    
    console.log("✅ New catalog system ready");
});
 
function openProductModal(product) {
  const modal = document.getElementById("productModal");
  
  document.getElementById("modalImage").src = product.image;
  document.getElementById("modalTitle").textContent = product.title;
  document.getElementById("modalPrice").textContent = product.price + " ₽";
  document.getElementById("modalDescription").textContent = product.description || "Описание отсутствует";
  
  modal.style.display = "flex";
  
  modal.classList.add("active");
}
function closeProductModal() {
  const modal = document.getElementById("productModal");
  if (modal) {
    modal.style.display = "none";
    modal.classList.remove("active");
  }
  
  // Убеждаемся, что модальное окно каталога тоже закрыто
  const catalogModal = document.getElementById("catalogProductModal");
  if (catalogModal) {
    catalogModal.style.display = "none";
    catalogModal.classList.remove("active");
    setTimeout(() => {
      catalogModal.remove();
    }, 100);
  }
}
document.addEventListener("DOMContentLoaded", () => {
  const modal = document.getElementById("productModal");
  
  modal.addEventListener("click", (e) => {
    if (e.target === modal) closeProductModal();
  });
  
  if (!modal.querySelector(".close-btn")) {
    const closeBtn = document.createElement("div");
    closeBtn.classList.add("close-btn");
    closeBtn.innerHTML = "&times;";
    closeBtn.addEventListener("click", closeProductModal);
    modal.querySelector(".modal-content").appendChild(closeBtn);
  }
});
document.querySelectorAll('.blur-background').forEach(el => {
  el.remove(); 
});
  
(function(){
  function hideHeavyOverlays() {
  
    const selectors = [
      '#career-popup-overlay',
      '#career-popup',
      '.toast',
      '.toast-container',
      '.swipe-back-shadow',
      '.modal-overlay'
    ];
    const els = [];
    selectors.forEach(sel => {
      document.querySelectorAll(sel).forEach(el => {
        
        el.dataset.__prevDisplay = el.style.display || '';
        el.dataset.__prevPointer = el.style.pointerEvents || '';
        el.style.display = 'none';
        el.style.pointerEvents = 'none';
        els.push(el);
      });
    });
    return els;
  }
  function restoreOverlays(els) {
    if (!els || !els.forEach) return;
    els.forEach(el => {
      if (!el) return;
      el.style.display = el.dataset.__prevDisplay || '';
      el.style.pointerEvents = el.dataset.__prevPointer || '';
      delete el.dataset.__prevDisplay;
      delete el.dataset.__prevPointer;
    });
  }
 
  const originalShow = window.showProductModal;
  const originalClose = window.closeProductModal;
  window.__modal_hidden_overlays = window.__modal_hidden_overlays || null;
  window.showProductModal = function(product) {
    if (typeof originalShow === 'function') {
      originalShow(product);
    } else {
      
      const modal = document.getElementById('productModal');
      if (modal) {
        document.getElementById('modalImage') && (document.getElementById('modalImage').src = product?.image || '');
        document.getElementById('modalTitle') && (document.getElementById('modalTitle').textContent = product?.title || '');
        document.getElementById('modalPrice') && (document.getElementById('modalPrice').textContent = (product?.price || '') + ' ₽');
        document.getElementById('modalDescription') && (document.getElementById('modalDescription').textContent = product?.description || '');
      }
    }
    const modal = document.getElementById('productModal');
    if (!modal) return;
    
    window.__modal_hidden_overlays = hideHeavyOverlays();
    
    modal.style.zIndex = '2147483647'; 
    if (!document.getElementById('force-modal-top-styles')) {
      const s = document.createElement('style');
      s.id = 'force-modal-top-styles';
      s.textContent = `
        .ios-modal.active { display: flex !important; z-index: 2147483647 !important; }
        .ios-modal { z-index: 2147483647 !important; }
      `;
      document.head.appendChild(s);
    }
    
    const content = modal.querySelector('.modal-content');
    if (content && !content.dataset.__stopAttached) {
      content.addEventListener('click', function(ev){  }, { passive: false });
      content.dataset.__stopAttached = '1';
    }
    
    modal.classList.add('active');
    modal.style.display = 'flex'; 
    document.body.style.overflow = 'hidden';
  };
  window.closeProductModal = function() {
    const modal = document.getElementById('productModal');
    if (!modal) return;
    modal.classList.remove('active');
    modal.style.display = 'none';
    document.body.style.overflow = '';
    
    // Убеждаемся, что модальное окно каталога тоже закрыто
    const catalogModal = document.getElementById('catalogProductModal');
    if (catalogModal) {
        catalogModal.style.display = 'none';
        catalogModal.classList.remove('active');
        setTimeout(() => {
            catalogModal.remove();
        }, 100);
    }
    
    if (Array.isArray(window.__modal_hidden_overlays)) {
      restoreOverlays(window.__modal_hidden_overlays);
      window.__modal_hidden_overlays = null;
    }
    if (typeof originalClose === 'function') {
      try { originalClose(); } catch(e){  }
    }
  };
})();
(function(){
  'use strict';
  const POLL_INTERVAL = 300; 
  const THROTTLE_MS = 250;
  let lastSnapshot = null;
  let lastUpdateTs = 0;
  const DEBUG = false;
  function log(...a){ if (DEBUG) console.log('[safe-storage-updater]', ...a); }
  
  function getCartArray(){
    try {
      if (Array.isArray(window.cart)) return window.cart;
      if (Array.isArray(window.storageCart)) return window.storageCart;
      if (Array.isArray(window.storage)) return window.storage;
      
      const keys = ['cart','storageCart','storage','myCart'];
      for (const k of keys){
        const raw = localStorage.getItem(k);
        if (!raw) continue;
        try {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) return parsed;
        } catch(e){}
      }
    } catch(e){ log('getCartArray error', e); }
    return null;
  }
  
  function computeSnapshot(cartArr){
    try {
      if (!Array.isArray(cartArr)) return {count:0,total:0,hash:''};
      let count = 0;
      let total = 0;
      const parts = [];
      for (const it of cartArr){
        const qty = Number(it.quantity ?? it.q ?? it.count ?? it.qty ?? 1) || 0;
        const price = Number(it.price ?? it.amount ?? it.cost ?? 0) || 0;
        const id = (it.productId ?? it.id ?? it.product_id ?? it.sku ?? '').toString();
        count += qty;
        total += price * qty;
        parts.push(`${id}:${qty}:${price}`);
      }
      parts.sort();
      return {count, total, hash: parts.join('|')};
    } catch(e){ log('computeSnapshot error', e); return {count:0,total:0,hash:''}; }
  }
  function equalsSnapshot(a,b){
    if (!a || !b) return false;
    return a.hash === b.hash && a.count === b.count && Math.abs(a.total - b.total) < 1e-6;
  }
  
  function callIfExists(fnName){
    try {
      const fn = window[fnName];
      if (typeof fn === 'function'){
        try { fn(); log('called', fnName); return true; } catch(e){ log(fnName,'threw', e); return false; }
      }
    } catch(e){ log('callIfExists', e); }
    return false;
  }
  
  function fallbackUpdateDOM(snapshot){
    try {
      const itemsCountEl = document.getElementById('items-count');
      const subtotalEl = document.getElementById('subtotal-value');
      const totalEl = document.getElementById('total-value');
      const storageBadge = document.getElementById('storageCount');
      const cartBadge = document.querySelector('.cart-badge') || document.getElementById('cart-count') || document.querySelector('.cart-count');
      if (itemsCountEl) itemsCountEl.textContent = (snapshot.count || 0);
      if (subtotalEl) subtotalEl.textContent = (snapshot.total || 0).toLocaleString() + ' ₽';
      if (totalEl) totalEl.textContent = (snapshot.total || 0).toLocaleString() + ' ₽';
      if (storageBadge) {
        storageBadge.textContent = snapshot.count > 0 ? snapshot.count : '';
        storageBadge.style.display = snapshot.count > 0 ? 'flex' : 'none';
      }
      if (cartBadge) {
        cartBadge.textContent = snapshot.count > 0 ? snapshot.count : '';
        cartBadge.style.display = snapshot.count > 0 ? 'flex' : 'none';
      }
    } catch(e){ log('fallbackUpdateDOM', e); }
  }
  
  function doUpdate(snapshot){
    const now = Date.now();
    if (now - lastUpdateTs < THROTTLE_MS){
      log('update throttled');
      return;
    }
    lastUpdateTs = now;
    
    const candidates = ['updateStorageTotal','updateStoragePage','updateCartIconCount','updateStorageBadge','updateCartBadge','updateCartCount'];
    let calledAny = false;
    for (const name of candidates){
      if (callIfExists(name)) calledAny = true;
    }
    
    if (!calledAny){
      fallbackUpdateDOM(snapshot);
    } else {
      
      setTimeout(()=> fallbackUpdateDOM(snapshot), 120);
    }
  }
  
  function pollOnce(){
    try {
      const cartArr = getCartArray();
      if (!cartArr) return;
      const snapshot = computeSnapshot(cartArr);
      if (!lastSnapshot || !equalsSnapshot(lastSnapshot, snapshot)){
        log('cart changed', lastSnapshot, snapshot);
        lastSnapshot = snapshot;
        doUpdate(snapshot);
      }
    } catch(e){ log('pollOnce error', e); }
  }
  let pollIntervalId = null;
  function startPoll(){
    if (pollIntervalId) return;
    pollOnce(); 
    pollIntervalId = setInterval(pollOnce, POLL_INTERVAL);
    log('poll started', POLL_INTERVAL);
  }
  function stopPoll(){
    if (pollIntervalId){ clearInterval(pollIntervalId); pollIntervalId = null; log('poll stopped'); }
  }
  
  window.forceUpdateStorageUI = function forceUpdateStorageUI(){
    try {
      const cartArr = getCartArray() || [];
      const snapshot = computeSnapshot(cartArr);
      lastSnapshot = snapshot;
      doUpdate(snapshot);
    } catch(e){ log('forceUpdateStorageUI', e); }
  };
  
  window.__safeStorageUpdater = { start: startPoll, stop: stopPoll, force: window.forceUpdateStorageUI };
  
  if (document.readyState === 'complete' || document.readyState === 'interactive'){
    setTimeout(startPoll, 50);
  } else {
    document.addEventListener('DOMContentLoaded', startPoll);
  }
  
  setTimeout(pollOnce, 120);
})();
  function showStorageProductModal(productId) {
    console.log("🔄 Opening storage product modal for:", productId);
    
    const product = window.cart.find(item => item.productId == productId);
    if (!product) {
        showToast('Товар не найден в складе');
        return;
    }
    
    let modal = document.getElementById('storageProductModal');
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'storageProductModal';
        modal.className = 'ios-modal storage-modal';
        modal.innerHTML = `
            <div class="modal-content">
                <div class="modal-scrollable">
                    <div class="product-modal-content">
                        <div class="product-gallery">
                            <img src="" class="product-main-image" id="storageModalImage">
                            <div class="image-dots">
                                <div class="image-dot active"></div>
                                <div class="image-dot"></div>
                                <div class="image-dot"></div>
                            </div>
                        </div>
                        
                        <div class="product-info">
                            <h2 id="storageModalTitle">Название товара</h2>
                            <div class="product-price-large" id="storageModalPrice">0 ₽</div>
                            <div class="in-storage-badge">✓ В вашем складе</div>
                            <p class="product-description" id="storageModalDescription">Описание товара...</p>
                        </div>
                        
                        <div class="store-preview">
                            <div class="store-header">
                                <div class="store-avatar">M</div>
                                <div class="store-info">
                                    <h4>Магазин Premium</h4>
                                    <div class="store-rating">★ 4.8 (124 отзыва)</div>
                                </div>
                            </div>
                        </div>
                        
                        <div class="modal-actions">
                            <button class="modal-btn btn-primary" onclick="buyNowFromStorageModal()">
                                🛒 Купить сейчас
                            </button>
                            <button class="modal-btn btn-outline" onclick="removeFromStorageModal()">
                                🗑️ Удалить из склада
                            </button>
                            <button class="modal-btn btn-outline" onclick="closeStorageProductModal()" style="margin-top: 10px;">
                                ✕ Закрыть
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `;
        document.body.appendChild(modal);
        
        
        const storageModalStyles = `
            
            .storage-modal {
                background: #000000 !important;
            }
            
            .storage-modal .modal-content {
                background: #000000 !important;
                border: 1px solid rgba(255,255,255,0.2) !important;
            }
            
            .storage-modal .in-storage-badge {
                background: #d4af37;
                color: white;
                padding: 6px 12px;
                border-radius: 8px;
                font-size: 14px;
                font-weight: 600;
                display: inline-block;
                margin-bottom: 12px;
            }
            
            .storage-modal .product-info h2 {
                color: white !important;
                }
            
            .storage-modal .product-price-large {
                color: white !important;
            }
            
            .storage-modal .product-description {
                color: #8E8E93 !important;
            }
            
            .storage-modal .store-preview {
                background: rgba(255,255,255,0.05) !important;
            }
            
            .storage-modal .store-info h4 {
                color: white !important;
            }
            
            .storage-modal .store-rating {
                color: #8E8E93 !important;
            }
            
            .storage-modal .modal-actions {
                display: flex;
                flex-direction: column;
                gap: 8px;
            }
            
            .storage-modal .btn-primary {
                background: #007AFF !important;
                color: white !important;
                border: none !important;
            }
            
            .storage-modal .btn-outline {
                background: transparent !important;
                border: 1px solid rgba(255,255,255,0.2) !important;
                color: white !important;
            }
            
            .storage-modal .modal-btn {
                height: 44px;
                border: none;
                border-radius: 12px;
                font-weight: 600;
                font-size: 16px;
                transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
            }
            
            .storage-modal .modal-btn:active {
                transform: scale(0.98);
            }
        `;
        
        const styleSheet = document.createElement('style');
        styleSheet.textContent = storageModalStyles;
        document.head.appendChild(styleSheet);
        
        modal.addEventListener('click', function(e) {
            if (e.target === this) {
                closeStorageProductModal();
            }
        });
    }
    
    
    document.getElementById('storageModalImage').src = product.image || '';
    document.getElementById('storageModalTitle').textContent = product.name || product.title || 'Товар';
    document.getElementById('storageModalPrice').textContent = (product.price || 0).toLocaleString() + ' ₽';
    document.getElementById('storageModalDescription').textContent = product.description || 'Описание товара отсутствует';
    
    modal.classList.add('active');
    document.body.style.overflow = 'hidden';
    modal.dataset.productId = productId;
    
    triggerVibration(50);
}
function closeStorageProductModal() {
    const modal = document.getElementById('storageProductModal');
    if (modal) {
        modal.classList.remove('active');
        document.body.style.overflow = 'auto';
        delete modal.dataset.productId;
    }
}
function buyNowFromStorageModal() {
    const modal = document.getElementById('storageProductModal');
    if (!modal) return;
    
    const productId = modal.dataset.productId;
    const product = window.cart.find(item => item.productId == productId);
    
    if (product) {
        showToast(`Покупка: ${product.name || product.title}`);
        
        checkout(); 
        closeStorageProductModal();
    }
    
    triggerVibration(60);
}
function removeFromStorageModal() {
    const modal = document.getElementById('storageProductModal');
    if (!modal) return;
    
    const productId = modal.dataset.productId;
    
    if (productId) {
        removeFromCart(productId); 
        closeStorageProductModal();
    }
    
    triggerVibration(40);
}
function renderStorageCart() {
  const container = document.getElementById('cart-items');
  if (!container) return;
  container.innerHTML = '';
  if (!window.cart || window.cart.length === 0) {
    container.innerHTML = '<div class="empty-cart">Склад пуст</div>';
    return;
  }
  const grid = document.createElement('div');
  grid.className = 'storage-cards-grid';
  window.cart.forEach(item => {
    const card = document.createElement('div');
    card.className = 'storage-card';
    card.dataset.productId = item.productId;
    
    const topRow = document.createElement('div');
    topRow.className = 'card-top';
    const imgWrap = document.createElement('div');
    imgWrap.className = 'storage-image';
    const img = document.createElement('img');
    img.src = item.image || '';
    img.alt = item.name || 'Товар';
    imgWrap.appendChild(img);
    topRow.appendChild(imgWrap);
    const info = document.createElement('div');
    info.className = 'info-block';
    
    const title = document.createElement('div');
    title.className = 'title';
    title.textContent = item.name || item.title || 'Без названия';
    
const price = document.createElement('div');
price.className = 'price';
price.textContent = (item.price || 0).toLocaleString('ru-RU') + ' ₽';
const desc = document.createElement('div');
desc.className = 'desc';
desc.textContent = item.description || '🔹 Пример описания — проверка вывода';
    info.appendChild(title);
    info.appendChild(price);
    info.appendChild(desc);
    topRow.appendChild(info);
    card.appendChild(topRow);
    
    const actions = document.createElement('div');
    actions.className = 'actions-row';
    actions.innerHTML = `
      <button class="icon-btn" title="Удалить">🗑</button>
      <button class="icon-btn" title="Поделиться">🔗</button>
      <div class="qty-control">
        <button class="qty-btn">−</button>
        <div class="qty-val">${item.quantity || 1}</div>
        <button class="qty-btn">+</button>
      </div>
      <button class="buy-btn">Купить</button>
    `;
    
    const removeBtn = actions.querySelector('.icon-btn[title="Удалить"]');
    if (removeBtn) removeBtn.onclick = (e) => {
      e.stopPropagation();
      if (typeof removeFromCart === 'function') removeFromCart(item.productId);
    };
    const minus = actions.querySelector('.qty-btn:first-child');
    const plus = actions.querySelector('.qty-btn:last-child');
    if (minus) minus.onclick = (e) => {
      e.stopPropagation();
      if (typeof changeQuantity === 'function') changeQuantity(item.productId, -1);
    };
    if (plus) plus.onclick = (e) => {
      e.stopPropagation();
      if (typeof changeQuantity === 'function') changeQuantity(item.productId, 1);
    };
    
    const buyBtn = actions.querySelector('.buy-btn');
    if (buyBtn) {
      buyBtn.onclick = (e) => e.stopPropagation();
    }
    card.appendChild(actions);
    grid.appendChild(card);
  });
  container.appendChild(grid);
  
  requestAnimationFrame(() => {
    const cards = container.querySelectorAll('.storage-card');
    cards.forEach((c, i) => {
      c.style.opacity = '0';
      c.style.transform = 'translateY(10px)';
      setTimeout(() => {
        c.style.transition = 'opacity .35s ease, transform .35s cubic-bezier(.2,.8,.2,1)';
        c.style.opacity = '1';
        c.style.transform = '';
      }, 40 + i * 60);
    });
  });
}
(function(){
    function hideHeavyOverlaysForStorage() {
        const selectors = [
            '#career-popup-overlay',
            '#career-popup',
            '.toast',
            '.toast-container',
            '.swipe-back-shadow',
            '.modal-overlay',
            '#productModal'
        ];
        const els = [];
        selectors.forEach(sel => {
            document.querySelectorAll(sel).forEach(el => {
                el.dataset.__prevDisplay = el.style.display || '';
                el.dataset.__prevPointer = el.style.pointerEvents || '';
                el.style.display = 'none';
                el.style.pointerEvents = 'none';
                els.push(el);
            });
        });
        return els;
    }
    const originalShowStorage = window.showStorageProductModal;
    const originalCloseStorage = window.closeStorageProductModal;
    window.__storage_modal_hidden_overlays = null;
    window.showStorageProductModal = function(productId) {
        if (typeof originalShowStorage === 'function') {
            originalShowStorage(productId);
        }
        const modal = document.getElementById('storageProductModal');
        if (!modal) return;
        window.__storage_modal_hidden_overlays = hideHeavyOverlaysForStorage();
        modal.style.zIndex = '2147483646'; 
        modal.classList.add('active');
        modal.style.display = 'flex';
        document.body.style.overflow = 'hidden';
    };
    window.closeStorageProductModal = function() {
        const modal = document.getElementById('storageProductModal');
        if (!modal) return;
        modal.classList.remove('active');
        modal.style.display = 'none';
        document.body.style.overflow = '';
        
        if (Array.isArray(window.__storage_modal_hidden_overlays)) {
            window.__storage_modal_hidden_overlays.forEach(el => {
                if (el) {
                    el.style.display = el.dataset.__prevDisplay || '';
                    el.style.pointerEvents = el.dataset.__prevPointer || '';
                    delete el.dataset.__prevDisplay;
                    delete el.dataset.__prevPointer;
                }
            });
            window.__storage_modal_hidden_overlays = null;
        }
        if (typeof originalCloseStorage === 'function') {
            try { originalCloseStorage(); } catch(e){}
        }
    };
})();
function attachStorageEvents() {
  document.querySelectorAll('.cart-item').forEach(item => {
    item.addEventListener('click', () => {
      const productId = item.dataset.id;
      if (productId) {
        openProductModal(parseInt(productId)); 
      }
    });
  });
}
window.deliveryCost = window.deliveryCost || 0;
window.selectedDelivery = window.selectedDelivery || 'standard';
function initDeliverySystem() {
    console.log("🚚 Инициализация системы доставки");
    
    
    selectDelivery('standard');
    
    
    setupReliableDeliveryHandlers();
    
    
    setTimeout(() => {
        updateDeliveryDisplay();
        updateStorageTotal();
    }, 500);
}
function setupReliableDeliveryHandlers() {
    
    document.addEventListener('click', function(e) {
        handleDeliveryClickUniversal(e);
    });
    
    
    setTimeout(() => {
        attachHandlersToAllDeliveryElements();
    }, 1000);
}
function handleDeliveryClickUniversal(e) {
    let target = e.target;
    
    
    while (target && target !== document.body) {
        const text = target.textContent || '';
        
        
        if (text.includes('Экспресс') || text.includes('экспресс') || text.includes('490') || 
            target.classList.contains('express') || target.getAttribute('data-delivery') === 'express') {
            console.log("🎯 Нажата экспресс доставка");
            selectDelivery('express');
            e.preventDefault();
            
            return;
        }
        
        
        if (text.includes('Стандарт') || text.includes('стандарт') || text.includes('Бесплат') || 
            target.classList.contains('standard') || target.getAttribute('data-delivery') === 'standard') {
            console.log("🎯 Нажата стандартная доставка");
            selectDelivery('standard');
            e.preventDefault();
            
            return;
        }
        
        target = target.parentElement;
    }
}
function attachHandlersToAllDeliveryElements() {
    
    const allSelectors = [
        '.shipping-option',
        '.delivery-option',
        '[data-delivery]',
        '.option-select',
        '.option-price', 
        '.option-title',
        '.option-info',
        '.delivery-item',
        '.shipping-item'
    ];
    
    allSelectors.forEach(selector => {
        const elements = document.querySelectorAll(selector);
        elements.forEach(element => {
            
            element.removeEventListener('click', handleDirectDeliveryClick);
            element.addEventListener('click', handleDirectDeliveryClick, true);
        });
    });
    
    console.log(`✅ Обработчики добавлены на ${document.querySelectorAll(allSelectors.join(',')).length} элементов`);
}
function handleDirectDeliveryClick(e) {
    const element = e.currentTarget;
    const text = element.textContent || '';
    
    if (text.includes('Экспресс') || text.includes('экспресс') || text.includes('490') || 
        element.classList.contains('express') || element.getAttribute('data-delivery') === 'express') {
        console.log("🖱 Прямой клик: экспресс доставка");
        selectDelivery('express');
    } else if (text.includes('Стандарт') || text.includes('стандарт') || text.includes('Бесплат') ||
               element.classList.contains('standard') || element.getAttribute('data-delivery') === 'standard') {
        console.log("🖱 Прямой клик: стандартная доставка");
        selectDelivery('standard');
    }
    
    e.preventDefault();
    
}
function selectDelivery(type) {
    console.log(`📦 Выбор доставки: ${type}`);
    
    
    if (type === 'express') {
        window.deliveryCost = 490;
        window.storageDeliveryCost = 490;
        window.selectedDelivery = 'express';
        console.log("✅ Выбрана экспресс доставка за 490 руб");
    } else {
        window.deliveryCost = 0;
        window.storageDeliveryCost = 0;
        window.selectedDelivery = 'standard';
        console.log("✅ Выбрана стандартная доставка (бесплатно)");
    }
    
    
    updateSingleDeliveryIndicator();
    
    
    updateDeliveryDisplay();
    updateStorageTotal();
    
    
    showToast(`Доставка: ${type === 'express' ? 'Экспресс (490 ₽)' : 'Стандартная (бесплатно)'}`);
    
    triggerVibration(30);
}
function updateSingleDeliveryIndicator() {
    
    const existingCircles = document.querySelectorAll('.delivery-blue-circle');
    existingCircles.forEach(circle => circle.remove());
    
    
    const standardContainer = findDeliveryContainer('standard');
    const expressContainer = findDeliveryContainer('express');
    
    
    const blueCircle = document.createElement('div');
    blueCircle.className = 'delivery-blue-circle';
    blueCircle.style.cssText = `
        width: 12px;
        height: 12px;
        background-color: #007AFF;
        border-radius: 50%;
        position: absolute;
        left: 50%;
        top: 50%;
        transform: translate(-50%, -50%);
        z-index: 2;
    `;
    
    
    const selectedDelivery = window.selectedDelivery || 'standard';
    if (selectedDelivery === 'express' && expressContainer) {
        const indicator = expressContainer.querySelector('.option-select, [class*="select"], [class*="indicator"]');
        if (indicator) {
            indicator.style.position = 'relative';
            indicator.appendChild(blueCircle);
            console.log("🔵 Синий кружок перемещен в экспресс доставку");
        }
    } else if (standardContainer) {
        const indicator = standardContainer.querySelector('.option-select, [class*="select"], [class*="indicator"]');
        if (indicator) {
            indicator.style.position = 'relative';
            indicator.appendChild(blueCircle);
            console.log("🔵 Синий кружок перемещен в стандартную доставку");
        }
    }
}
function findDeliveryContainer(type) {
    
    const selectors = {
        'standard': [
            '[data-delivery="standard"]',
            '.shipping-option.standard', 
            '.delivery-option.standard',
            '.standard.shipping-option',
            '.standard.delivery-option'
        ],
        'express': [
            '[data-delivery="express"]',
            '.shipping-option.express',
            '.delivery-option.express', 
            '.express.shipping-option',
            '.express.delivery-option'
        ]
    };
    
    for (const selector of selectors[type]) {
        const element = document.querySelector(selector);
        if (element) {
            console.log(`📍 Найден контейнер ${type}: ${selector}`);
            return element;
        }
    }
    
    
    const allOptions = document.querySelectorAll('.shipping-option, .delivery-option, [data-delivery]');
    for (const option of allOptions) {
        const text = option.textContent || '';
        if (type === 'express' && (text.includes('Экспресс') || text.includes('490'))) {
            console.log(`📍 Найден контейнер express по тексту`);
            return option;
        }
        if (type === 'standard' && (text.includes('Стандарт') || text.includes('Бесплат'))) {
            console.log(`📍 Найден контейнер standard по тексту`);
            return option;
        }
    }
    
    console.log(`❌ Не найден контейнер для ${type}`);
    return null;
}
function updateDeliveryDisplay() {
    const deliveryCost = window.storageDeliveryCost || 0;
    const selectedDelivery = window.selectedDelivery || 'standard';
    
    const deliveryValueSelectors = [
        '#delivery-value',
        '.delivery-cost',
        '.shipping-cost',
        '.delivery-price',
        '[data-delivery-cost]'
    ];
    
    deliveryValueSelectors.forEach(selector => {
        const elements = document.querySelectorAll(selector);
        elements.forEach(element => {
            if (deliveryCost === 0) {
                element.textContent = 'Бесплатно';
            } else {
                element.textContent = deliveryCost.toLocaleString() + ' ₽';
            }
        });
    });
    
    console.log(`🔄 Обновлено отображение доставки: ${selectedDelivery}, ${deliveryCost} руб`);
}
function updateStorageTotal() {
    try {
        const cart = window.cart || [];
        const deliveryCost = window.storageDeliveryCost || 0;
        const subtotal = cart.reduce((sum, item) => sum + ((item.price || 0) * (item.quantity || 1)), 0);
        const totalItems = cart.reduce((sum, item) => sum + (item.quantity || 1), 0);
        const total = subtotal + deliveryCost;
        
        console.log(`🧮 Расчет суммы: товары ${subtotal} руб + доставка ${deliveryCost} руб = ${total} руб`);
        
        
        const totalElements = [
            { id: 'items-count', value: totalItems },
            { id: 'subtotal-value', value: subtotal.toLocaleString() + ' ₽' },
            { id: 'delivery-value', value: deliveryCost === 0 ? 'Бесплатно' : deliveryCost.toLocaleString() + ' ₽' },
            { id: 'total-value', value: total.toLocaleString() + ' ₽' }
        ];
        
        totalElements.forEach(({ id, value }) => {
            const element = document.getElementById(id);
            if (element) {
                element.textContent = value;
            }
        });
        
        
        const checkoutBtn = document.getElementById('checkout-btn');
        if (checkoutBtn) {
            checkoutBtn.disabled = totalItems === 0;
        }
        
    } catch (error) {
        console.error('❌ Ошибка обновления суммы корзины:', error);
    }
}
function debugDeliveryContainers() {
    console.log('=== ДЕБАГ КОНТЕЙНЕРОВ ДОСТАВКИ ===');
    
    const standard = findDeliveryContainer('standard');
    const express = findDeliveryContainer('express');
    
    console.log('Стандартная доставка:', standard);
    console.log('Экспресс доставка:', express);
    const selectedDelivery = window.selectedDelivery || 'standard';
    console.log('Текущий выбор:', selectedDelivery);
}
function forceExpressDelivery() {
    console.log('🔄 Принудительный выбор экспресс доставки');
    selectDelivery('express');
}
function forceStandardDelivery() {
    console.log('🔄 Принудительный выбор стандартной доставки');
    selectDelivery('standard');
}
document.addEventListener('DOMContentLoaded', function() {
    console.log("📦 Загрузка системы доставки с одним кружком...");
    
    
    setTimeout(() => {
        initDeliverySystem();
        console.log("✅ Система доставки с одним кружком активирована");
    }, 1500);
});
const originalInitStoragePage = window.initStoragePage;
window.initStoragePage = function() {
    if (originalInitStoragePage) originalInitStoragePage();
    console.log("📦 Инициализация склада с доставкой и одним кружком");
    initDeliverySystem();
};
window.selectDelivery = selectDelivery;
window.initDeliverySystem = initDeliverySystem;
window.updateStorageTotal = updateStorageTotal;
window.debugDeliveryContainers = debugDeliveryContainers;
window.forceExpressDelivery = forceExpressDelivery;
window.forceStandardDelivery = forceStandardDelivery;
console.log("🚀 Система доставки с одним синим кружком загружена!");
(function() {
    'use strict';
    
    console.log("🚀 ЗАПУСКАЕМ СИСТЕМУ ПОИСКА...");
    
    
    setTimeout(() => {
        console.log("🔧 Начинаем настройку поиска...");
        setupSearch();
        setupFilters();
    }, 2000);
    
    
    setInterval(() => {
        setupSearch();
        setupFilters();
    }, 60000);
    
    function setupSearch() {
        const searchInput = document.getElementById('searchInputProducts');
        if (!searchInput) return;
        
        
        const newInput = searchInput.cloneNode(true);
        searchInput.parentNode.replaceChild(newInput, searchInput);
        
        newInput.oninput = function(e) {
            const query = e.target.value.toLowerCase().trim();
            console.log("🔍 ПОИСК:", query);
            filterAllProducts(query, getCurrentFilter());
        };
        
        console.log("✅ Поисковая строка настроена");
    }
    
    function setupFilters() {
        const filters = document.querySelectorAll('.filter-chip');
        if (filters.length === 0) return;
        
        filters.forEach(filter => {
            
            const newFilter = filter.cloneNode(true);
            filter.parentNode.replaceChild(newFilter, filter);
            
            newFilter.onclick = function(e) {
                
                
                
                document.querySelectorAll('.filter-chip').forEach(f => {
                    f.classList.remove('active');
                    f.style.background = '';
                });
                
                
                this.classList.add('active');
                this.style.background = '#007AFF';
                
                const category = this.dataset.category || 'all';
                console.log("🎯 ФИЛЬТР:", category);
                
                filterAllProducts(getCurrentSearch(), category);
                
                
                if (typeof triggerVibration === 'function') {
                    triggerVibration(30);
                }
            };
        });
        
        console.log(`✅ ${filters.length} фильтров настроено`);
    }
    
    function getCurrentSearch() {
        const searchInput = document.getElementById('searchInputProducts');
        return searchInput ? searchInput.value.toLowerCase().trim() : '';
    }
    
    function getCurrentFilter() {
        const activeFilter = document.querySelector('.filter-chip.active');
        return activeFilter ? (activeFilter.dataset.category || 'all') : 'all';
    }
    
    function filterAllProducts(searchQuery, category) {
        console.log(`🔄 ФИЛЬТРУЕМ: "${searchQuery}" в категории "${category}"`);
        
        
        const allProducts = window.productsData || [];
        console.log(`📦 Всего товаров: ${allProducts.length}`);
        
        let filtered = allProducts.filter(product => {
            
            if (category !== 'all') {
                const productCategory = (product.category || '').toLowerCase();
                if (productCategory !== category.toLowerCase()) {
                    return false;
                }
            }
            
            
            if (searchQuery) {
                const title = (product.title || '').toLowerCase();
                const desc = (product.description || '').toLowerCase();
                const name = (product.name || '').toLowerCase();
                
                return title.includes(searchQuery) || 
                       desc.includes(searchQuery) || 
                       name.includes(searchQuery);
            }
            
            return true;
        });
        
        console.log(`✅ Осталось товаров: ${filtered.length}`);
        
        
        if (typeof renderProductsIOS === 'function') {
            console.log("🎨 Вызываем renderProductsIOS...");
            renderProductsIOS(filtered);
        } else {
            console.log("⚠️ renderProductsIOS не найдена, пробуем loadProductsData...");
            if (typeof loadProductsData === 'function') {
                loadProductsData(category, searchQuery);
            }
        }
    }
    
    
    const originalShow = window.showProductsPage;
    window.showProductsPage = function() {
        console.log("📱 ОТКРЫВАЕМ КАТАЛОГ...");
        if (originalShow) originalShow();
        
        
        setTimeout(() => {
            setupSearch();
            setupFilters();
            console.log("🎯 Поиск включен при открытии каталога");
        }, 500);
    };
    
    
    window.testSearch = function(query) {
        console.log("🧪 ТЕСТИРУЕМ ПОИСК:", query);
        filterAllProducts(query, 'all');
    };
    
    console.log("🎉 СИСТЕМА ПОИСКА ЗАПУЩЕНА!");
    
})();
(function() {
    'use strict';
    
    console.log("🎨 Fixing invisible products issue...");
    
    
    const oldStyles = document.querySelector('style[data-shop-cards]');
    if (oldStyles) oldStyles.remove();
    
    
    const shopStyles = `
        
        .product-card {
            background: linear-gradient(180deg, rgba(255,255,255,0.02), rgba(255,255,255,0.01)) !important;
            border-radius: 12px !important;
            overflow: hidden !important;
            border: 1px solid rgba(255,255,255,0.03) !important;
            box-shadow: 0 18px 38px rgba(0,0,0,0.4) !important;
            opacity: 1 !important;
            transform: none !important;
            display: flex !important;
            flex-direction: column !important;
        }
        
        .product-card:hover {
            box-shadow: 0 28px 48px rgba(0,0,0,0.5) !important;
            transform: translateY(-2px) !important;
        }
        
        
        .product-image-container {
            height: 140px !important;
            background: #111 !important;
            position: relative !important;
            overflow: hidden !important;
        }
        
        .product-card:hover .product-image-container {
            transform: translateY(-4px) !important;
        }
        
        
        .product-image {
            width: 100% !important;
            height: 100% !important;
            object-fit: cover !important;
            display: block !important;
        }
        
        .product-card:hover .product-image {
            transform: scale(1.04) !important;
        }
        
        
        .add-to-cart-btn {
            position: absolute !important;
            right: 8px !important;
            bottom: 8px !important;
            background: rgba(0,0,0,0.36) !important;
            color: #FFFFFF !important;
            border: none !important;
            padding: 8px !important;
            border-radius: 8px !important;
            font-weight: 700 !important;
            backdrop-filter: blur(4px) !important;
            cursor: pointer !important;
            transition: transform .15s ease !important;
            font-size: 12px !important;
            z-index: 10 !important;
        }
        
        .add-to-cart-btn:active {
            transform: scale(1.08) !important;
        }
        
        .add-to-cart-btn.in-cart {
            background: rgba(212, 175, 55, 0.9) !important;
            color: #000000 !important;
        }
        
        
        .product-content {
            padding: 10px !important;
            background: transparent !important;
            flex-grow: 1 !important;
            display: flex !important;
            flex-direction: column !important;
        }
        
        .product-title {
            font-weight: 800 !important;
            font-size: 14px !important;
            color: #FFFFFF !important;
            margin: 0 !important;
            line-height: 1.3 !important;
        }
        
        .product-description {
            font-size: 12px !important;
            color: #9aa0a6 !important;
            margin-top: 6px !important;
            line-height: 1.3 !important;
        }
        
        .product-price {
            margin-top: 8px !important;
            color: #d4af37 !important;
            font-weight: 800 !important;
            font-size: 14px !important;
        }
        
        
        #productsFeed {
            grid-template-columns: repeat(2, 1fr) !important;
            gap: 12px !important;
            padding: 16px !important;
            display: grid !important;
        }
        
        
        @media (max-width: 420px) {
            .product-image-container {
                height: 120px !important;
            }
        }
        
        @media (max-width: 380px) {
            #productsFeed {
                grid-template-columns: 1fr !important;
            }
        }
    `;
    
    const styleElement = document.createElement('style');
    styleElement.setAttribute('data-shop-cards', 'true');
    styleElement.textContent = shopStyles;
    document.head.appendChild(styleElement);
    
    
    function ensureCardsVisible() {
        const productCards = document.querySelectorAll('.product-card');
        
        productCards.forEach(card => {
            
            card.style.opacity = '1';
            card.style.transform = 'none';
            card.style.display = 'flex';
            card.style.visibility = 'visible';
            
            
            card.classList.remove('show'); 
            
            
            const content = card.querySelector('.product-content');
            if (content) {
                content.style.display = 'flex';
                content.style.visibility = 'visible';
            }
            
            
            const imageContainer = card.querySelector('.product-image-container');
            if (imageContainer) {
                imageContainer.style.display = 'block';
                imageContainer.style.visibility = 'visible';
            }
        });
        
        console.log(`✅ Ensured ${productCards.length} cards are visible`);
    }
    
    
    function updateButtons() {
        const buttons = document.querySelectorAll('.add-to-cart-btn');
        
        buttons.forEach(button => {
            
            if (!button.classList.contains('in-cart')) {
                button.textContent = 'В СКЛАД';
            } else {
                button.textContent = '✓ В СКЛАДЕ';
            }
            
            
            button.style.display = 'block';
            button.style.visibility = 'visible';
            button.style.opacity = '1';
            
            
            const imageContainer = button.closest('.product-image-container');
            if (!imageContainer) {
                const card = button.closest('.product-card');
                const imageContainer = card?.querySelector('.product-image-container');
                if (imageContainer) {
                    imageContainer.appendChild(button);
                }
            }
        });
    }
    
    
    function initializeShopStyle() {
        ensureCardsVisible();
        updateButtons();
        
        
        setTimeout(ensureCardsVisible, 50);
        setTimeout(ensureCardsVisible, 200);
    }
    
    
    initializeShopStyle();
    
    
    const originalShowProductsPage = window.showProductsPage;
    if (originalShowProductsPage) {
        window.showProductsPage = function() {
            originalShowProductsPage();
            setTimeout(initializeShopStyle, 100);
            setTimeout(initializeShopStyle, 500);
        };
    }
    
    const originalRenderProducts = window.renderProductsIOS;
    if (originalRenderProducts) {
        window.renderProductsIOS = function(productsList) {
            originalRenderProducts(productsList);
            setTimeout(initializeShopStyle, 50);
            setTimeout(initializeShopStyle, 300);
        };
    }
    
    const originalLoadProducts = window.loadProductsData;
    if (originalLoadProducts) {
        window.loadProductsData = function(category, searchQuery) {
            originalLoadProducts(category, searchQuery);
            setTimeout(initializeShopStyle, 100);
            setTimeout(initializeShopStyle, 400);
        };
    }
    
    
    const originalAddToCart = window.addToCart;
    if (originalAddToCart) {
        window.addToCart = function(productId) {
            originalAddToCart(productId);
            setTimeout(updateButtons, 50);
        };
    }
    
    
    const observer = new MutationObserver(function(mutations) {
        mutations.forEach(function(mutation) {
            if (mutation.type === 'childList') {
                mutation.addedNodes.forEach(function(node) {
                    if (node.nodeType === 1 && (node.classList.contains('product-card') || node.querySelector('.product-card'))) {
                        setTimeout(initializeShopStyle, 10);
                    }
                });
            }
        });
    });
    
    observer.observe(document.body, {
        childList: true,
        subtree: true
    });
    
    console.log("🎉 Fixed invisible products issue!");
    
})();
    const header = document.getElementById('header');
    const tabsContainer = document.getElementById('tabsContainer');
    const scrollTopBtn = document.getElementById('scrollTop');
    const tabsEl = document.getElementById('tabs');
    const cardsContainer = document.getElementById('cardsContainer');
    const tabs = Array.from(tabsEl.querySelectorAll('.tab'));
    
    let lastActiveIndex = 0;
    let lastScrollY = window.scrollY;
    let scrollDirection = 'down';
    let isScrolling = false;
    let scrollTimeout;
    
    window.addEventListener('scroll', () => {
      if (!isScrolling) {
        window.requestAnimationFrame(() => {
          const currentScrollY = window.scrollY;
          
          
          scrollDirection = currentScrollY > lastScrollY ? 'down' : 'up';
          lastScrollY = currentScrollY;
          
          
          if (currentScrollY > 300) {
            scrollTopBtn.classList.add('show');
          } else {
            scrollTopBtn.classList.remove('show');
          }
          
          
          if (scrollDirection === 'up' && currentScrollY > 80) {
            header.classList.add('shrink');
          } 
          
          else if (scrollDirection === 'down' && currentScrollY <= 60) {
            header.classList.remove('shrink');
          }
          
          isScrolling = false;
        });
        
        isScrolling = true;
      }
      
      
      clearTimeout(scrollTimeout);
      scrollTimeout = setTimeout(() => {
        isScrolling = false;
      }, 100);
    });
    
    scrollTopBtn.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      
      setTimeout(() => {
        header.classList.remove('shrink');
      }, 300);
    });
    
    tabs.forEach((tab, index) => {
      tab.addEventListener('click', () => {
        if (tab.classList.contains('active')) return;
        const prevIndex = lastActiveIndex;
        const diff = Math.abs(index - prevIndex);
        tabs.forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        
        animateTabSwitch(tabs[prevIndex], tab, diff);
        const section = tab.dataset.section;
        const allCards = document.querySelectorAll('.card');
        
        
        allCards.forEach(card => {
          if (section === 'all' || card.dataset.section === section) {
            if (!card.classList.contains('show')) {
              card.style.display = 'block';
              setTimeout(() => {
                card.classList.remove('hiding');
                card.classList.add('show');
              }, 50);
            }
          } else {
            if (card.classList.contains('show')) {
              card.classList.remove('show');
              card.classList.add('hiding');
              setTimeout(() => {
                card.style.display = 'none';
                card.classList.remove('hiding');
              }, 300);
            }
          }
        });
        lastActiveIndex = index;
      });
    });
    function animateTabSwitch(prevTab, nextTab, diff) {
      const prevRect = prevTab.getBoundingClientRect();
      const nextRect = nextTab.getBoundingClientRect();
      const tabsRect = tabsEl.getBoundingClientRect();
      const clone = document.createElement('div');
      clone.classList.add('tab-clone');
      
      
      const styles = window.getComputedStyle(prevTab);
      clone.style.background = styles.background;
      clone.style.color = styles.color;
      clone.style.fontWeight = styles.fontWeight;
      clone.style.fontSize = styles.fontSize;
      clone.style.padding = styles.padding;
      
      clone.style.left = prevRect.left + 'px';
      clone.style.top = prevRect.top + 'px';
      clone.style.width = prevRect.width + 'px';
      clone.style.height = prevRect.height + 'px';
      
      document.body.appendChild(clone);
      
      const animation = clone.animate([
        { 
          left: prevRect.left + 'px', 
          top: prevRect.top + 'px',
          width: prevRect.width + 'px',
          borderRadius: '20px'
        },
        { 
          left: (prevRect.left + nextRect.left) / 2 + 'px', 
          top: tabsRect.top + (tabsRect.height / 2 - prevRect.height / 2) + 'px',
          width: Math.max(prevRect.width, nextRect.width) + 10 + 'px',
          borderRadius: '15px'
        },
        { 
          left: nextRect.left + 'px', 
          top: nextRect.top + 'px',
          width: nextRect.width + 'px',
          borderRadius: '20px'
        }
      ], {
        duration: 500,
        easing: 'cubic-bezier(0.28, 0.84, 0.42, 1)'
      });
      animation.onfinish = () => {
        clone.remove();
      };
    }
    
    window.addEventListener('load', () => {
      const cards = document.querySelectorAll('.card');
      cards.forEach((card, index) => {
        setTimeout(() => {
          card.classList.add('show');
        }, index * 100);
      });
    });
     function openShop1() {
    document.querySelector('.main-page').style.display = 'none'; 
    document.getElementById('shop1Page').style.display = 'block'; 
  }
  function closeShop1() {
    document.getElementById('shop1Page').style.display = 'none';
    document.querySelector('.main-page').style.display = 'block'; 
  }
  function openShop1() {
    document.querySelector('.main-page').style.display = 'none'; 
    document.getElementById('shop1Page').style.display = 'block'; 
    document.querySelector('.bottom-nav').style.display = 'none'; 
    
    document.body.classList.add('no-swipe');
  }
  function closeShop1() {
    document.
    getElementById('shop1Page').style.display = 'none';
    document.querySelector('.main-page').style.display = 'block'; 
    document.querySelector('.bottom-nav').style.display = 'flex'; 
    
    document.body.classList.remove('no-swipe');
  }
  let touchEndX = 0;
  const shopPage = document.getElementById('shop1Page');
  shopPage.addEventListener('touchstart', function(e) {
    touchStartX = e.changedTouches[0].screenX;
  }, {passive: true});
  shopPage.addEventListener('touchend', function(e) {
    touchEndX = e.changedTouches[0].screenX;
    handleSwipe();
  }, {passive: true});
  function handleSwipe() {
    const swipeDistance = touchEndX - touchStartX;
    const minSwipe = 50; 
    if (swipeDistance > minSwipe) {
      
      closeShop1();  
    }
  }
  function openShop1() {
    document.querySelector('.main-page').style.display = 'none';
    shopPage.style.display = 'block';
    document.querySelector('.bottom-nav').style.display = 'none';
    document.body.classList.add('no-swipe');
  }
  function closeShop1() {
    shopPage.style.display = 'none';
    document.querySelector('.main-page').style.display = 'block';
    document.querySelector('.bottom-nav').style.display = 'flex';
    document.body.classList.remove('no-swipe');
  }
function openShop1() {
  if (!canOpenShopFromMain()) {
    if (typeof showToast === 'function') showToast('Открывать товары можно только с главной');
    return;
  }
  document.querySelector('.main-page').style.display = 'none'; 
  document.getElementById('shop1Page').style.display = 'block'; 
  document.querySelector('.bottom-nav').style.display = 'none'; 
  document.body.classList.add('no-swipe');
  initShop('shop1');
}
function openShop2() {
  if (!canOpenShopFromMain()) {
    if (typeof showToast === 'function') showToast('Открывать товары можно только с главной');
    return;
  }
  document.querySelector('.main-page').style.display = 'none'; 
  document.getElementById('shop2Page').style.display = 'block'; 
  document.querySelector('.bottom-nav').style.display = 'none'; 
  document.body.classList.add('no-swipe');
  initShop('shop2');
}
function openShop3() {
  if (!canOpenShopFromMain()) {
    if (typeof showToast === 'function') showToast('Открывать товары можно только с главной');
    return;
  }
  document.querySelector('.main-page').style.display = 'none'; 
  document.getElementById('shop3Page').style.display = 'block'; 
  document.querySelector('.bottom-nav').style.display = 'none'; 
  document.body.classList.add('no-swipe');
  initShop('shop3');
}
function openShop4() {
  if (!canOpenShopFromMain()) {
    if (typeof showToast === 'function') showToast('Открывать товары можно только с главной');
    return;
  }
  document.querySelector('.main-page').style.display = 'none'; 
  document.getElementById('shop4Page').style.display = 'block'; 
  document.querySelector('.bottom-nav').style.display = 'none'; 
  document.body.classList.add('no-swipe');
  initShop('shop4');
}
function closeShop1() {
  document.getElementById('shop1Page').style.display = 'none';
  document.querySelector('.main-page').style.display = 'block'; 
  document.querySelector('.bottom-nav').style.display = 'flex'; 
  document.body.classList.remove('no-swipe');
}
function closeShop2() {
  document.getElementById('shop2Page').style.display = 'none';
  document.querySelector('.main-page').style.display = 'block'; 
  document.querySelector('.bottom-nav').style.display = 'flex'; 
  document.body.classList.remove('no-swipe');
}
function closeShop3() {
  document.getElementById('shop3Page').style.display = 'none';
  document.querySelector('.main-page').style.display = 'block'; 
  document.querySelector('.bottom-nav').style.display = 'flex'; 
  document.body.classList.remove('no-swipe');
}
function closeShop4() {
  document.getElementById('shop4Page').style.display = 'none';
  document.querySelector('.main-page').style.display = 'block'; 
  document.querySelector('.bottom-nav').style.display = 'flex'; 
  document.body.classList.remove('no-swipe');
}
function initShop(shopId) {
  const header = document.getElementById(shopId + 'Header');
  const tabsContainer = document.getElementById(shopId + 'TabsContainer');
  const scrollTopBtn = document.getElementById(shopId + 'ScrollTop');
  const tabsEl = document.getElementById(shopId + 'Tabs');
  const cardsContainer = document.getElementById(shopId + 'CardsContainer');
  const tabs = Array.from(tabsEl.querySelectorAll('.tab'));
  
  let lastActiveIndex = 0;
  let lastScrollY = window.scrollY;
  let isScrolling = false;
  let scrollTimeout;
  
  window.addEventListener('scroll', () => {
    if (!isScrolling) {
      window.requestAnimationFrame(() => {
        const currentScrollY = window.scrollY;
        
        
        if (currentScrollY > 300) {
          scrollTopBtn.classList.add('show');
        } else {
          scrollTopBtn.classList.remove('show');
        }
        
        
        if (currentScrollY > lastScrollY && currentScrollY > 80) {
          header.classList.add('shrink');
        } else if (currentScrollY <= 60) {
          header.classList.remove('shrink');
        }
        
        lastScrollY = currentScrollY;
        isScrolling = false;
      });
      
      isScrolling = true;
    }
    
    clearTimeout(scrollTimeout);
    scrollTimeout = setTimeout(() => {
      isScrolling = false;
    }, 100);
  });
  
  scrollTopBtn.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setTimeout(() => {
      header.classList.remove('shrink');
    }, 300);
  });
  
  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => {
      if (tab.classList.contains('active')) return;
      const prevIndex = lastActiveIndex;
      const diff = Math.abs(index - prevIndex);
      tabs.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
     
      animateTabSwitch(tabs[prevIndex], tab, diff);
      const section = tab.dataset.section;
      const allCards = cardsContainer.querySelectorAll('.card');
      
      allCards.forEach(card => {
        if (section === 'all' || card.dataset.section === section) {
          if (!card.classList.contains('show')) {
            card.style.display = 'block';
            setTimeout(() => {
              card.classList.remove('hiding');
              card.classList.add('show');
            }, 50);
          }
        } else {
          if (card.classList.contains('show')) {
            card.classList.remove('show');
            card.classList.add('hiding');
            setTimeout(() => {
              card.style.display = 'none';
              card.classList.remove('hiding');
            }, 300);
          }
        }
      });
      lastActiveIndex = index;
    });
  });
  
  setTimeout(() => {
    const cards = cardsContainer.querySelectorAll('.card');
    cards.forEach((card, index) => {
      setTimeout(() => {
        card.classList.add('show');
      }, index * 100);
    });
  }, 100);
}
function animateTabSwitch(prevTab, nextTab, diff) {
  const prevRect = prevTab.getBoundingClientRect();
  const nextRect = nextTab.getBoundingClientRect();
  const tabsRect = prevTab.parentElement.getBoundingClientRect();
  const clone = document.createElement('div');
  clone.classList.add('tab-clone');
  
  const styles = window.getComputedStyle(prevTab);
  clone.style.background = styles.background;
  clone.style.color = styles.color;
  clone.style.fontWeight = styles.fontWeight;
  clone.style.fontSize = styles.fontSize;
  clone.style.padding = styles.padding;
  
  clone.style.left = prevRect.left + 'px';
  clone.style.top = prevRect.top + 'px';
  clone.style.width = prevRect.width + 'px';
  clone.style.height = prevRect.height + 'px';
  
  document.body.appendChild(clone);
  const animation = clone.animate([
    { 
      left: prevRect.left + 'px', 
      top: prevRect.top + 'px',
      width: prevRect.width + 'px',
      borderRadius: '20px'
    },
    { 
      left: (prevRect.left + nextRect.left) / 2 + 'px', 
      top: tabsRect.top + (tabsRect.height / 2 - prevRect.height / 2) + 'px',
      width: Math.max(prevRect.width, nextRect.width) + 10 + 'px',
      borderRadius: '15px'
    },
    { 
      left: nextRect.left + 'px', 
      top: nextRect.top + 'px',
      width: nextRect.width + 'px',
      borderRadius: '20px'
    }
  ], {
    duration: 500,
    easing: 'cubic-bezier(0.28, 0.84, 0.42, 1)'
  });
  animation.onfinish = () => {
    clone.remove();
  };
}
document.addEventListener('DOMContentLoaded', () => {
  let touchStartX = 0;
  let touchEndX = 0;
  document.addEventListener('touchstart', function(e) {
    touchStartX = e.changedTouches[0].screenX;
  }, {passive: true});
  document.addEventListener('touchend', function(e) {
    touchEndX = e.changedTouches[0].screenX;
    handleSwipe();
  }, {passive: true});
  function handleSwipe() {
    const swipeDistance = touchEndX - touchStartX;
    const minSwipe = 50;
    if (swipeDistance > minSwipe) {
      
      if (document.getElementById('shop1Page').style.display === 'block') closeShop1();
      else if (document.getElementById('shop2Page').style.display === 'block') closeShop2();
      else if (document.getElementById('shop3Page').style.display === 'block') closeShop3();
      else if (document.getElementById('shop4Page').style.display === 'block') closeShop4();
    }
  }
});
  
function animateFilterSwitch(activeFilter) {
    const allFilters = document.querySelectorAll('.filter-chip');
    
    allFilters.forEach(filter => {
        filter.classList.remove('active');
        filter.style.transform = 'scale(1)';
    });
    
    activeFilter.classList.add('active');
    
    
    activeFilter.style.transform = 'scale(1.05)';
    setTimeout(() => {
        activeFilter.style.transform = 'scale(1)';
    }, 150);
}
function setupFilters() {
    const filters = document.querySelectorAll('.filter-chip');
    
    filters.forEach(filter => {
        filter.addEventListener('click', function(e) {
            
            
            
            animateFilterSwitch(this);
            
            const category = this.dataset.category || 'all';
            console.log("🎯 ФИЛЬТР:", category);
            
            filterAllProducts(getCurrentSearch(), category);
            
            if (typeof triggerVibration === 'function') {
                triggerVibration(30);
            }
        });
    });
}
  
function pushCatalogDown() {
    const productsPage = document.getElementById('products-page');
    if (productsPage) {
        productsPage.style.paddingTop = '120px';
    }
    
    const productsFeed = document.getElementById('productsFeed');
    if (productsFeed) {
        productsFeed.style.paddingTop = '120px';
    }
}
setTimeout(pushCatalogDown, 100);
const shopsConfig = {
  shop1: {
    id: 'shop1',
    name: 'FOLLEN & SHAID',
    categories: ['all', 'clothes', 'shoes', 'accessories'],
    filterProducts: (products) => products.filter(p => p.shop === 'FOLLEN & SHAID'),
    cardsContainerId: 'cardsContainer', 
    tabsId: 'tabs' 
  },
  shop2: {
    id: 'shop2', 
    name: 'STREET WEAR STORE',
    categories: ['all', 'hoodies', 'pants', 'caps'],
    filterProducts: (products) => products.filter(p => p.shop === 'STREET WEAR STORE')
  },
  shop3: {
    id: 'shop3',
    name: 'PREMIUM BRAND',
    categories: ['all', 'jackets', 'shoes', 'accessories'],
    filterProducts: (products) => products.filter(p => p.shop === 'PREMIUM BRAND')
  },
  shop4: {
    id: 'shop4',
    name: 'SPORTS GEAR',
    categories: ['all', 'sportswear', 'equipment', 'nutrition'],
    filterProducts: (products) => products.filter(p => p.shop === 'SPORTS GEAR')
  }
};
const allProductsData = [
  // Магазин 1: FOLLEN & SHAID
  { id: 101, title: "Футболка Oversize", image: "https://i.ibb.co/WNLgRmcH/photo-2025-06-05-14-28-31-2.jpg", description: "Стильная оверсайз футболка премиум качества", price: 2500, category: "clothes", rating: 4.8, reviews: 24, shop: "FOLLEN & SHAID" },
  { id: 102, title: "Куртка Streetwear", image: "https://picsum.photos/400/400?random=12", description: "Уличная куртка с современным дизайном", price: 6900, category: "clothes", rating: 4.7, reviews: 18, shop: "FOLLEN & SHAID" },
  { id: 103, title: "Кроссовки Runner", image: "https://picsum.photos/400/400?random=13", description: "Спортивные кроссовки для бега и повседневной носки", price: 7500, category: "shoes", rating: 4.6, reviews: 32, shop: "FOLLEN & SHAID" },
  { id: 104, title: "Сумка City Bag", image: "https://picsum.photos/400/400?random=14", description: "Городская сумка через плечо", price: 3200, category: "accessories", rating: 4.5, reviews: 15, shop: "FOLLEN & SHAID" },
  { id: 105, title: "Часы Classic", image: "https://picsum.photos/400/400?random=15", description: "Классические наручные часы премиум класса", price: 12900, category: "accessories", rating: 4.9, reviews: 28, shop: "FOLLEN & SHAID" },
  { id: 106, title: "Джинсы Slim", image: "https://picsum.photos/400/400?random=16", description: "Облегающие джинсы slim fit", price: 4200, category: "clothes", rating: 4.4, reviews: 22, shop: "FOLLEN & SHAID" },
  { id: 107, title: "Кеды Urban", image: "https://picsum.photos/400/400?random=17", description: "Городские кеды для повседневной носки", price: 5500, category: "shoes", rating: 4.3, reviews: 19, shop: "FOLLEN & SHAID" },
  { id: 108, title: "Ремень Leather", image: "https://picsum.photos/400/400?random=18", description: "Кожаный ремень классического дизайна", price: 1900, category: "accessories", rating: 4.7, reviews: 14, shop: "FOLLEN & SHAID" },
  // Магазин 2: STREET WEAR STORE
  { id: 201, title: "Худи Black", image: "https://picsum.photos/400/400?random=21", description: "Черное худи уличного стиля", price: 4500, category: "hoodies", rating: 4.6, reviews: 31, shop: "STREET WEAR STORE" },
  { id: 202, title: "Худи Gray", image: "https://picsum.photos/400/400?random=22", description: "Серое худи премиум качества", price: 4200, category: "hoodies", rating: 4.5, reviews: 25, shop: "STREET WEAR STORE" },
  { id: 203, title: "Джоггеры", image: "https://picsum.photos/400/400?random=23", description: "Спортивные джоггеры для комфорта", price: 3800, category: "pants", rating: 4.4, reviews: 18, shop: "STREET WEAR STORE" },
  { id: 204, title: "Штаны Cargo", image: "https://picsum.photos/400/400?random=24", description: "Штаны карго с функциональными карманами", price: 5200, category: "pants", rating: 4.7, reviews: 22, shop: "STREET WEAR STORE" },
  { id: 205, title: "Кепка Snapback", image: "https://picsum.photos/400/400?random=25", description: "Бейсболка snapback с регулировкой", price: 1800, category: "caps", rating: 4.3, reviews: 16, shop: "STREET WEAR STORE" },
  { id: 206, title: "Бейсболка", image: "https://picsum.photos/400/400?random=26", description: "Классическая бейсболка", price: 1500, category: "caps", rating: 4.2, reviews: 12, shop: "STREET WEAR STORE" },
  { id: 207, title: "Шуба", image: "https://picsum.photos/400/400?random=27", description: "Классическая шуба", price: 15000, category: "caps", rating: 3.2, reviews: 1, shop: "STREET WEAR STORE" },
  // Магазин 3: PREMIUM BRAND
  { id: 301, title: "Кожаная куртка", image: "https://picsum.photos/400/400?random=31", description: "Премиальная кожаная куртка ручной работы", price: 18900, category: "jackets", rating: 4.9, reviews: 42, shop: "PREMIUM BRAND" },
  { id: 302, title: "Пальто Wool", image: "https://picsum.photos/400/400?random=32", description: "Шерстяное пальто премиум качества", price: 24500, category: "jackets", rating: 4.8, reviews: 35, shop: "PREMIUM BRAND" },
  { id: 303, title: "Кроссовки Limited", image: "https://picsum.photos/400/400?random=33", description: "Лимитированные кроссовки премиум класса", price: 15600, category: "shoes", rating: 4.7, reviews: 28, shop: "PREMIUM BRAND" },
  { id: 304, title: "Портмоне", image: "https://picsum.photos/400/400?random=34", description: "Кожаное портмоне ручной работы", price: 8900, category: "accessories", rating: 4.6, reviews: 19, shop: "PREMIUM BRAND" },
  { id: 305, title: "Ремень Premium", image: "https://picsum.photos/400/400?random=35", description: "Премиальный кожаный ремень", price: 6200, category: "accessories", rating: 4.5, reviews: 15, shop: "PREMIUM BRAND" },
  { id: 306, title: "Пор", image: "https://picsum.photos/400/400?random=34", description: "Кожаное портручной работы", price: 80900, category: "accessories", rating: 4.6, reviews: 19, shop: "PREMIUM BRAND" },
  // Магазин 4: SPORTS GEAR
  { id: 401, title: "Спортивные штаны", image: "https://picsum.photos/400/400?random=41", description: "Комфортные спортивные штаны для тренировок", price: 3200, category: "sportswear", rating: 4.4, reviews: 26, shop: "SPORTS GEAR" },
  { id: 402, title: "Футболка Dry-Fit", image: "https://picsum.photos/400/400?random=42", description: "Спортивная футболка с технологией Dry-Fit", price: 2800, category: "sportswear", rating: 4.3, reviews: 21, shop: "SPORTS GEAR" },
  { id: 403, title: "Гантели 5кг", image: "https://picsum.photos/400/400?random=43", description: "Набор гантелей для домашних тренировок", price: 1500, category: "equipment", rating: 4.6, reviews: 33, shop: "SPORTS GEAR" },
  { id: 404, title: "Йога-мат", image: "https://picsum.photos/400/400?random=44", description: "Профессиональный коврик для йоги", price: 2100, category: "equipment", rating: 4.5, reviews: 29, shop: "SPORTS GEAR" },
  { id: 405, title: "Протеин", image: "https://picsum.photos/400/400?random=45", description: "Сывороточный протеин для спортивного питания", price: 3900, category: "nutrition", rating: 4.7, reviews: 45, shop: "SPORTS GEAR" },
  { id: 406, title: "BCAA", image: "https://picsum.photos/400/400?random=46", description: "Аминокислоты BCAA для восстановления", price: 2500, category: "nutrition", rating: 4.4, reviews: 38, shop: "SPORTS GEAR" }
];
let currentCategory = 'all';
let currentSearchQuery = '';
if (!window.cart) window.cart = [];
window.productsData = allProductsData;
const shopCardStyles = `
    
    .shop-card {
        background: linear-gradient(180deg, rgba(255,255,255,0.08), rgba(255,255,255,0.03));
        border: 1px solid rgba(255,255,255,0.15);
        border-radius: 16px;
        overflow: hidden;
        transition: all 0.3s ease;
        display: flex;
        flex-direction: column;
        backdrop-filter: blur(20px);
        width: 100%;
    }
    
    .shop-card:hover {
        transform: translateY(-5px);
        box-shadow: 0 10px 30px rgba(0,0,0,0.3);
    }
    
    .shop-card img {
        width: 100%;
        height: 200px;
        object-fit: cover;
        display: block;
    }
    
    .shop-card-body {
        padding: 16px;
        display: flex;
        flex-direction: column;
        flex: 1;
        gap: 8px;
    }
    
    .shop-card-title {
        font-size: 16px;
        font-weight: 700;
        color: white;
        line-height: 1.3;
        margin: 0;
        display: -webkit-box;
        -webkit-line-clamp: 2;
        -webkit-box-orient: vertical;
        overflow: hidden;
        min-height: 42px;
    }
    
    .shop-card-description {
        font-size: 13px;
        color: #8E8E93;
        line-height: 1.3;
        margin: 0;
        display: -webkit-box;
        -webkit-line-clamp: 2;
        -webkit-box-orient: vertical;
        overflow: hidden;
    }
    
    .shop-card-price {
        font-size: 18px;
        font-weight: 800;
        color: #d4af37;
        margin: 0;
    }
    
    .shop-card-rating {
        display: flex;
        justify-content: space-between;
        align-items: center;
        font-size: 12px;
        color: #8E8E93;
    }
    
    .shop-card-btn {
        background: #007AFF;
        border: none;
        border-radius: 10px;
        padding: 12px 16px;
        color: white;
        font-weight: 600;
        font-size: 14px;
        cursor: pointer;
        transition: all 0.3s ease;
        width: 100%;
        margin-top: auto;
    }
    
    .shop-card-btn:hover {
        background: #0056CC;
        transform: scale(1.02);
    }
    
    .shop-card-btn.in-cart {
        background: #d4af37;
    }
    
    .shop-badge {
        position: absolute;
        top: 8px;
        left: 8px;
        background: rgba(0,0,0,0.8);
        color: white;
        padding: 4px 8px;
        border-radius: 8px;
        font-size: 10px;
        font-weight: 600;
        backdrop-filter: blur(10px);
    }
    
    .cart-badge {
        position: absolute;
        top: 8px;
        right: 8px;
        background: #d4af37;
        color: white;
        padding: 4px 8px;
        border-radius: 10px;
        font-size: 11px;
        font-weight: 500;
    }
    
    /* СЕТКА ДЛЯ МАГАЗИНОВ */
    .shop-cards-grid {
        display: grid;
        grid-template-columns: repeat(2, 1fr);
        gap: 16px;
        padding: 16px;
        width: 100%;
    }
    
    @media (max-width: 380px) {
        .shop-cards-grid {
            grid-template-columns: 1fr;
            gap: 12px;
            padding: 12px;
        }
    }
    
    @media (min-width: 768px) {
        .shop-cards-grid {
            grid-template-columns: repeat(3, 1fr);
            gap: 20px;
            padding: 20px;
        }
    }
`;
function createProductCard(product, options = {}) {
    const cartItem = window.cart.find(item => item.productId == product.id);
    const quantityInCart = cartItem ? cartItem.quantity : 0;
    const inCart = quantityInCart > 0;
    
    const card = document.createElement('div');
    card.className = 'shop-card';
    card.dataset.productId = product.id;
    card.dataset.category = product.category;
    
    card.innerHTML = `
        <div style="position: relative;">
            <img src="${product.image}" 
                 alt="${product.title}"
                 onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';">
            <div style="display: none; width: 100%; height: 200px; background: linear-gradient(135deg, #2a2a2a, #1a1a1a); align-items: center; justify-content: center; color: #666; font-size: 14px; flex-direction: column;">
                <div style="font-size: 24px; margin-bottom: 8px;">📷</div>
                Нет фото
            </div>
            
            ${options.hideShopBadge ? '' : `
                <div class="shop-badge">${product.shop}</div>
            `}
            
            ${quantityInCart > 0 ? `
                <div class="cart-badge">${quantityInCart} в складе</div>
            ` : ''}
        </div>
        <div class="shop-card-body">
            <h3 class="shop-card-title">${product.title}</h3>
            <p class="shop-card-description">${product.description || 'Описание товара'}</p>
            
            <div class="shop-card-rating">
                <span>★ ${product.rating || 4.5}</span>
                <span>${product.reviews || 0} отзывов</span>
            </div>
            
            <div class="shop-card-price">${(product.price || 0).toLocaleString()} ₽</div>
            
            <button class="shop-card-btn ${inCart ? 'in-cart' : ''}" 
                    onclick=" addToCart(${product.id})">
                ${inCart ? '✓ В складе' : 'В склад'}
            </button>
        </div>
    `;
    
    
    card.addEventListener('click', function(e) {
        if (!e.target.classList.contains('shop-card-btn')) {
            showProductModal(product.id);
        }
    });
    
    return card;
}
function renderCatalogProducts(productsList) {
    const productsFeed = document.getElementById('productsFeed');
    if (!productsFeed) return;
    
    productsFeed.innerHTML = '';
    
    if (!productsList || productsList.length === 0) {
        productsFeed.innerHTML = `
            <div style="grid-column:1/-1; text-align:center; padding:60px 20px; color:#8E8E93;">
                <div style="font-size:48px; margin-bottom:16px;">🔍</div>
                <h3>Товары не найдены</h3>
                <p>Попробуйте изменить поиск или категорию</p>
            </div>
        `;
        return;
    }
    
    const gridContainer = document.createElement('div');
    gridContainer.className = 'shop-cards-grid';
    
    productsList.forEach((product, index) => {
        const card = createProductCard(product);
        
        
        card.style.opacity = '0';
        card.style.transform = 'translateY(20px)';
        gridContainer.appendChild(card);
        
        setTimeout(() => {
            card.style.opacity = '1';
            card.style.transform = 'translateY(0)';
        }, index * 50);
    });
    
    productsFeed.appendChild(gridContainer);
}
function renderShopProducts(shopId, productsList) {
    
    const cardsContainerId = shopsConfig[shopId].cardsContainerId || (shopId + 'CardsContainer');
    const cardsContainer = document.getElementById(cardsContainerId);
    
    if (!cardsContainer) {
        console.log(`❌ Container not found: ${cardsContainerId} for shop ${shopId}`);
        return;
    }
    
    cardsContainer.innerHTML = '';
    
    if (!productsList || productsList.length === 0) {
        cardsContainer.innerHTML = `
            <div style="text-align:center; padding:60px 20px; color:#8E8E93;">
                <div style="font-size:48px; margin-bottom:16px;">😔</div>
                <h3>Товары не найдены</h3>
                <p>Попробуйте другую категорию</p>
            </div>
        `;
        return;
    }
    
    const gridContainer = document.createElement('div');
    gridContainer.className = 'shop-cards-grid';
    
    productsList.forEach((product, index) => {
        const card = createProductCard(product, { hideShopBadge: true }); 
        
        
        card.style.opacity = '0';
        card.style.transform = 'translateY(20px)';
        gridContainer.appendChild(card);
        
        setTimeout(() => {
            card.style.opacity = '1';
            card.style.transform = 'translateY(0)';
        }, index * 50);
    });
    
    cardsContainer.appendChild(gridContainer);
}
function initShop(shopId) {
    const shopConfig = shopsConfig[shopId];
    if (!shopConfig) return;
    
    console.log(`🏪 Initializing shop: ${shopConfig.name}`);
    
    
    const shopProducts = shopConfig.filterProducts(allProductsData);
    
    
    renderShopProducts(shopId, shopProducts);
    
    
    setupShopTabs(shopId, shopConfig, shopProducts);
    
    
    setupScrollTop(shopId);
}
function setupShopTabs(shopId, shopConfig, products) {
   
    const tabsId = shopConfig.tabsId || (shopId + 'Tabs');
    const tabsContainer = document.getElementById(tabsId);
    
    if (!tabsContainer) {
        console.log(`❌ Tabs not found: ${tabsId} for shop ${shopId}`);
        return;
    }
    
    
    const newTabs = tabsContainer.cloneNode(true);
    tabsContainer.parentNode.replaceChild(newTabs, tabsContainer);
    
    const tabs = newTabs.querySelectorAll('.tab');
    
    tabs.forEach(tab => {
        tab.addEventListener('click', function() {
            
            tabs.forEach(t => t.classList.remove('active'));
            
            this.classList.add('active');
            
            const section = this.dataset.section;
            let filteredProducts = products;
            
            
            if (section !== 'all') {
                filteredProducts = products.filter(product => product.category === section);
            }
            
            
            renderShopProducts(shopId, filteredProducts);
            
            if (typeof triggerVibration === 'function') {
                triggerVibration(30);
            }
        });
    });
}
function setupScrollTop(shopId) {
    
    const scrollTopId = shopId === 'shop1' ? 'scrollTop' : (shopId + 'ScrollTop');
    const scrollTopBtn = document.getElementById(scrollTopId);
    
    if (!scrollTopBtn) return;
    
    scrollTopBtn.addEventListener('click', function() {
        window.scrollTo({ top: 0, behavior: 'smooth' });
    });
    
    
    window.addEventListener('scroll', function() {
        if (window.scrollY > 300) {
            scrollTopBtn.classList.add('show');
        } else {
            scrollTopBtn.classList.remove('show');
        }
    });
}
function openShop(shopId) {
    
    if (!canOpenShopFromMain()) {
        if (typeof showToast === 'function') showToast('Открывать товары можно только с главной');
        return;
    }
    
    document.querySelectorAll('.page').forEach(page => {
        page.style.display = 'none';
    });
    
    
    const bottomNav = document.querySelector('.bottom-nav');
    if (bottomNav) bottomNav.style.display = 'none';
    
    
    const shopPage = document.getElementById(shopId + 'Page');
    if (shopPage) {
        shopPage.style.display = 'block';
        initShop(shopId);
    }
    
    document.body.classList.add('no-swipe');
    
    if (typeof triggerVibration === 'function') {
        triggerVibration(40);
    }
}
function closeShop() {
   
    Object.keys(shopsConfig).forEach(shopId => {
        const shopPage = document.getElementById(shopId + 'Page');
        if (shopPage) shopPage.style.display = 'none';
    });
    
    
    const mainPage = document.querySelector('.main-page');
    if (mainPage) mainPage.style.display = 'block';
    
    
    const bottomNav = document.querySelector('.bottom-nav');
    if (bottomNav) bottomNav.style.display = 'flex';
    
    document.body.classList.remove('no-swipe');
    
    if (typeof triggerVibration === 'function') {
        triggerVibration(40);
    }
}
async function loadProductsData(category = 'all', searchQuery = '') {
    const productsFeed = document.getElementById('productsFeed');
    if (!productsFeed) return;
    
    try {
        let productsToShow = [];
        
        
        try {
            const response = await fetch(`${(window.BACKEND_URL || BACKEND_URL)}/products`);
            if (response.ok) {
                productsToShow = await response.json();
            } else {
                throw new Error("Backend not available");
            }
        } catch (error) {
            
            productsToShow = allProductsData;
        }
        
        
        let filteredProducts = [...productsToShow];
        
        if (category !== 'all') {
            filteredProducts = filteredProducts.filter(product => product.category === category);
        }
        
        if (searchQuery) {
            const query = searchQuery.toLowerCase().trim();
            filteredProducts = filteredProducts.filter(product =>
                product.title.toLowerCase().includes(query) || 
                (product.description && product.description.toLowerCase().includes(query))
            );
        }
        
       
        renderCatalogProducts(filteredProducts);
        
    } catch (error) {
        console.error("❌ Error loading products:", error);
    }
}
async function addToCart(productId) {
    try {
        const user = Telegram.WebApp.initDataUnsafe?.user;
        if (!user) {
            showToast('❌ Нет пользователя');
            return;
        }
        const product = allProductsData.find(p => p.id === productId);
        if (!product) {
            showToast('❌ Товар не найден');
            return;
        }
        const telegramId = user.id.toString();
        const response = await fetch(`${(window.BACKEND_URL || BACKEND_URL)}/cart/add`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                telegramId: telegramId,
                productId: product.id,
                name: product.title,
                title: product.title,
                price: product.price,
                image: product.image,
                description: product.description,
                category: product.category,
                quantity: 1
            })
        });
        if (!response.ok) throw new Error("Ошибка добавления товара");
        await loadCartFromBackend();
        showToast('Товар добавлен в склад!');
    } catch (error) {
        console.error("❌ Ошибка добавления в склад:", error);
        showToast('Ошибка добавления');
    }
}
async function loadCartFromBackend(telegramId = null) {
    try {
        if (!telegramId) {
            const user = window.Telegram?.WebApp?.initDataUnsafe?.user;
            if (!user) return;
            telegramId = user.id.toString();
        }
        const response = await fetch(`${(window.BACKEND_URL || BACKEND_URL)}/cart/get?telegramId=${telegramId}`);
        if (response.ok) {
            const data = await response.json();
            window.cart = data.cart || [];
            updateCartUI();
        }
    } catch (error) {
        console.error("❌ Ошибка загрузки корзины:", error);
    }
}
function updateCartUI() {
    updateCartIconCount();
    
    if (typeof loadProductsData === 'function') loadProductsData();
}
function initializeShopSystem() {
    console.log("🏪 Initializing shop system...");
    
   
    const styleElement = document.createElement('style');
    styleElement.textContent = shopCardStyles;
    document.head.appendChild(styleElement);
    
    
    window.openShop = openShop;
    window.closeShop = closeShop;
    window.renderCatalogProducts = renderCatalogProducts;
    
    
    if (window.renderProductsIOS) {
        window.renderProductsIOS = renderCatalogProducts;
    } else {
        window.renderProductsIOS = renderCatalogProducts;
    }
    
    console.log("✅ Shop system ready with", Object.keys(shopsConfig).length, "shops");
}
document.addEventListener('DOMContentLoaded', function() {
    initializeShopSystem();
    
    
    const user = window.Telegram?.WebApp?.initDataUnsafe?.user;
    if (user) {
        setTimeout(loadCartFromBackend, 1000);
    }
});
function showToast(message) {
    console.log('Toast:', message);
}
function triggerVibration(duration = 50) {
    if (navigator.vibrate) {
        navigator.vibrate(duration);
    }
}
function updateCartIconCount() {
    try {
        const totalItems = window.cart.reduce((total, item) => total + (item.quantity || 1), 0);
        
        const cartIcon = document.getElementById('cartIcon');
        if (cartIcon) {
            let badge = cartIcon.querySelector('.cart-badge');
            if (!badge) {
                badge = document.createElement('div');
                badge.className = 'cart-badge';
                badge.style.cssText = 'position: absolute; top: -5px; right: -5px; background: #ff3b30; color: white; border-radius: 50%; width: 18px; height: 18px; display: flex; align-items: center; justify-content: center; font-size: 12px; font-weight: bold;';
                cartIcon.appendChild(badge);
            }
            badge.textContent = totalItems > 0 ? totalItems : '';
            badge.style.display = totalItems > 0 ? 'flex' : 'none';
        }
    } catch (error) {
        console.error('❌ Ошибка обновления счетчика корзины:', error);
    }
}
const beautifulCardStyles = `
    
    #productsFeed {
        display: grid !important;
        grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)) !important;
        gap: 15px !important;
        padding: 15px !important;
        width: 100% !important;
        max-width: 100% !important;
    }
    
    
    .product-card-ios {
        width: 100% !important;
        background: white !important;
        border-radius: 12px !important;
        overflow: hidden !important;
        box-shadow: 0 2px 10px rgba(0,0,0,0.1) !important;
        transition: transform 0.2s ease !important;
    }
    
    .product-card-ios:hover {
        transform: translateY(-2px) !important;
        box-shadow: 0 4px 15px rgba(0,0,0,0.15) !important;
    }
    
    
    .product-card-ios img {
        width: 100% !important;
        height: 180px !important;
        object-fit: cover !important;
        display: block !important;
    }
    
    
    .product-card-ios > div:last-child {
        padding: 15px !important;
        display: flex !important;
        flex-direction: column !important;
        gap: 8px !important;
    }
    
    
    .product-card-ios h3 {
        font-size: 16px !important;
        font-weight: 600 !important;
        color: #333 !important;
        margin: 0 !important;
        line-height: 1.3 !important;
    }
    
    
    .product-card-ios .product-price {
        font-size: 18px !important;
        font-weight: 700 !important;
        color: #007AFF !important;
        margin: 0 !important;
    }
    
    
    .add-to-cart-btn-ios {
        background: #007AFF !important;
        border: none !important;
        border-radius: 8px !important;
        padding: 12px !important;
        color: white !important;
        font-weight: 600 !important;
        cursor: pointer !important;
        transition: background 0.2s ease !important;
        width: 100% !important;
        margin-top: 10px !important;
    }
    
    .add-to-cart-btn-ios:hover {
        background: #0056CC !important;
    }
    
    
    @media (max-width: 768px) {
        #productsFeed {
            grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)) !important;
            gap: 12px !important;
            padding: 12px !important;
        }
        
        .product-card-ios img {
            height: 140px !important;
        }
        
        .product-card-ios > div:last-child {
            padding: 12px !important;
        }
    }
`;
function applyBeautifulCardStyles() {
    console.log("🎨 Applying simple card styles...");
    
    
    const oldStyles = document.getElementById('beautiful-card-styles');
    if (oldStyles) oldStyles.remove();
    
    
    const styleElement = document.createElement('style');
    styleElement.id = 'beautiful-card-styles';
    styleElement.textContent = beautifulCardStyles;
    document.head.appendChild(styleElement);
}
function renderBeautifulCards(productsList) {
    const productsFeed = document.getElementById('productsFeed');
    if (!productsFeed) return;
    
    
    productsFeed.style.display = 'grid';
    productsFeed.style.gridTemplateColumns = 'repeat(auto-fit, minmax(250px, 1fr))';
    productsFeed.style.gap = '15px';
    productsFeed.style.padding = '15px';
    productsFeed.style.width = '100%';
    
    productsFeed.innerHTML = '';
    
    if (!productsList || productsList.length === 0) {
        productsFeed.innerHTML = '<div style="text-align:center; padding:40px; color:#666;">Товары не найдены</div>';
        return;
    }
    
    productsList.forEach((product, index) => {
        const cartItem = window.cart && window.cart.find(item => item.productId == product.id);
        const inCart = cartItem && cartItem.quantity > 0;
        
        const productCard = document.createElement('div');
        productCard.className = 'product-card-ios';
        
        productCard.innerHTML = `
            <img src="${product.image}" alt="${product.title}" 
                 onerror="this.src='data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjE4MCIgdmlld0JveD0iMCAwIDIwMCAxODAiIGZpbGw9Im5vbmUiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PHJlY3Qgd2lkdGg9IjIwMCIgaGVpZ2h0PSIxODAiIGZpbGw9IiNGMEYwRjAiLz48dGV4dCB4PSIxMDAiIHk9IjkwIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmaWxsPSIjOTk5IiBmb250LWZhbWlseT0iQXJpYWwiIGZvbnQtc2l6ZT0iMTQiPk5ldCBmb3RvPC90ZXh0Pjwvc3ZnPg=='">
            <div>
                <h3>${product.title}</h3>
                <div style="font-size:18px; font-weight:bold; color:#007AFF;">${(product.price || 0).toLocaleString()} ₽</div>
                <button class="add-to-cart-btn-ios" onclick=" addToCart(${product.id})">
                    ${inCart ? '✓ В корзине' : 'В корзину'}
                </button>
            </div>
        `;
        
        productsFeed.appendChild(productCard);
    });
}
if (window.renderProductsIOS) {
    const originalRender = window.renderProductsIOS;
    window.renderProductsIOS = function(productsList) {
        renderBeautifulCards(productsList);
    };
} else {
    window.renderProductsIOS = renderBeautifulCards;
}
document.addEventListener('DOMContentLoaded', function() {
    applyBeautifulCardStyles();
});
setTimeout(applyBeautifulCardStyles, 100);
console.log("✅ Simple card system ready!");
const shopStyles = `
    /* КОНТЕЙНЕРЫ ВСЕХ МАГАЗИНОВ */
    #cardsContainer,
    #shop2CardsContainer,
    #shop3CardsContainer, 
    #shop4CardsContainer {
        display: grid !important;
        grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)) !important;
        gap: 20px !important;
        padding: 20px !important;
        width: 100% !important;
        max-width: 100% !important;
    }
    
    /* КАРТОЧКИ ВО ВСЕХ МАГАЗИНАХ */
    #cardsContainer .card,
    #shop2CardsContainer .card,
    #shop3CardsContainer .card,
    #shop4CardsContainer .card {
        width: 100% !important;
        background: white !important;
        border-radius: 16px !important;
        overflow: hidden !important;
        box-shadow: 0 4px 20px rgba(0,0,0,0.1) !important;
        border: 1px solid #e9ecef !important;
        transition: all 0.3s ease !important;
    }
    
    #cardsContainer .card:hover,
    #shop2CardsContainer .card:hover,
    #shop3CardsContainer .card:hover,
    #shop4CardsContainer .card:hover {
        transform: translateY(-5px) !important;
        box-shadow: 0 8px 30px rgba(0,0,0,0.15) !important;
    }
    
    
    #cardsContainer .card img,
    #shop2CardsContainer .card img,
    #shop3CardsContainer .card img,
    #shop4CardsContainer .card img {
        width: 100% !important;
        height: 200px !important;
        object-fit: cover !important;
        display: block !important;
    }
    
    
    #cardsContainer .card-body,
    #shop2CardsContainer .card-body,
    #shop3CardsContainer .card-body,
    #shop4CardsContainer .card-body {
        padding: 20px !important;
        display: flex !important;
        flex-direction: column !important;
        gap: 12px !important;
    }
    
   
    #cardsContainer .card-body h3,
    #shop2CardsContainer .card-body h3,
    #shop3CardsContainer .card-body h3,
    #shop4CardsContainer .card-body h3 {
        font-size: 16px !important;
        font-weight: 600 !important;
        color: #333 !important;
        margin: 0 !important;
        line-height: 1.4 !important;
        min-height: 44px !important;
    }
    
   
    #cardsContainer .card-body .price,
    #shop2CardsContainer .card-body .price,
    #shop3CardsContainer .card-body .price,
    #shop4CardsContainer .card-body .price {
        font-size: 20px !important;
        font-weight: 700 !important;
        color: #007AFF !important;
        margin: 0 !important;
    }
    
    
    #cardsContainer .card-body .btn,
    #shop2CardsContainer .card-body .btn,
    #shop3CardsContainer .card-body .btn,
    #shop4CardsContainer .card-body .btn {
        background: #007AFF !important;
        border: none !important;
        border-radius: 8px !important;
        padding: 12px !important;
        color: white !important;
        font-weight: 600 !important;
        cursor: pointer !important;
        transition: background 0.2s ease !important;
        width: 100% !important;
        margin-top: auto !important;
    }
    
    #cardsContainer .card-body .btn:hover,
    #shop2CardsContainer .card-body .btn:hover,
    #shop3CardsContainer .card-body .btn:hover,
    #shop4CardsContainer .card-body .btn:hover {
        background: #0056CC !important;
    }
    
    
    @media (max-width: 768px) {
        #cardsContainer,
        #shop2CardsContainer,
        #shop3CardsContainer,
        #shop4CardsContainer {
            grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)) !important;
            gap: 15px !important;
            padding: 15px !important;
        }
    }
    
    @media (max-width: 480px) {
        #cardsContainer,
        #shop2CardsContainer,
        #shop3CardsContainer,
        #shop4CardsContainer {
            grid-template-columns: 1fr !important;
        }
    }
`;
function applyShopStyles() {
    console.log("🎨 Applying styles to ALL shops...");
    
   
    const oldStyle = document.getElementById('all-shops-styles');
    if (oldStyle) oldStyle.remove();
    
    
    const styleElement = document.createElement('style');
    styleElement.id = 'all-shops-styles';
    styleElement.textContent = shopStyles;
    document.head.appendChild(styleElement);
    
    
    const shopContainers = [
        'cardsContainer',
        'shop2CardsContainer', 
        'shop3CardsContainer',
        'shop4CardsContainer'
    ];
    
    shopContainers.forEach(containerId => {
        const container = document.getElementById(containerId);
        if (container) {
            container.style.display = 'grid';
            container.style.gridTemplateColumns = 'repeat(auto-fit, minmax(280px, 1fr))';
            container.style.gap = '20px';
            container.style.padding = '20px';
            container.style.width = '100%';
            
            
            const cards = container.querySelectorAll('.card');
            cards.forEach(card => {
                card.style.width = '100%';
                card.style.background = 'white';
                card.style.borderRadius = '16px';
                card.style.overflow = 'hidden';
                card.style.boxShadow = '0 4px 20px rgba(0,0,0,0.1)';
                card.style.border = '1px solid #e9ecef';
            });
            
            console.log("✅ Styled", cards.length, "cards in", containerId);
        }
    });
}
function interceptShopFunctions() {
    
    const originalShowPage = window.showPage;
    if (originalShowPage) {
        window.showPage = function(pageId) {
            originalShowPage(pageId);
            if (pageId.includes('shop')) {
                setTimeout(applyShopStyles, 100);
            }
        };
    }
    
    
    const originalOpenShop = window.openShop;
    if (originalOpenShop) {
        window.openShop = function(shopId) {
            originalOpenShop(shopId);
            setTimeout(applyShopStyles, 100);
        };
    }
}
document.addEventListener('DOMContentLoaded', function() {
    interceptShopFunctions();
    setTimeout(applyShopStyles, 500);
});
setTimeout(applyShopStyles, 1000);
setTimeout(applyShopStyles, 2000);
const observer = new MutationObserver(function(mutations) {
    mutations.forEach(function(mutation) {
        if (mutation.type === 'childList') {
            mutation.addedNodes.forEach(function(node) {
                if (node.nodeType === 1 && (
                    node.id === 'cardsContainer' || 
                    node.id === 'shop2CardsContainer' ||
                    node.id === 'shop3CardsContainer' || 
                    node.id === 'shop4CardsContainer'
                )) {
                    setTimeout(applyShopStyles, 100);
                }
            });
        }
    });
});
observer.observe(document.body, {
    childList: true,
    subtree: true
});
console.log("🛍️ ALL SHOPS STYLER LOADED!");
  
(function() {
    'use strict';
    
    console.log("🔄 Интеграция категорий из магазинов в каталог...");
    
    
    const allShopCategories = {
        
        'clothes': 'Одежда',
        'shoes': 'Обувь', 
        'accessories': 'Аксессуары',
        
        
        'hoodies': 'Худи',
        'pants': 'Штаны',
        'caps': 'Кепки',
        
        
        'jackets': 'Куртки',
        'shoes': 'Обувь',
        
        
        'sportswear': 'Спорт',
        'equipment': 'Оборудование',
        'nutrition': 'Питание'
    };
    
    
    const uniqueCategories = [
        { category: 'all', name: 'Все' },
        { category: 'clothes', name: 'Одежда' },
        { category: 'shoes', name: 'Обувь' },
        { category: 'accessories', name: 'Аксессуары' },
        { category: 'hoodies', name: 'Худи' },
        { category: 'pants', name: 'Штаны' },
        { category: 'caps', name: 'Кепки' },
        { category: 'jackets', name: 'Куртки' },
        { category: 'sportswear', name: 'Спорт' },
        { category: 'equipment', name: 'Оборудование' },
        { category: 'nutrition', name: 'Питание' }
    ];
    
    
    let currentCategory = 'all';
    let currentSearchQuery = '';
    
    
    function initAllCategories() {
        console.log("🎯 Инициализация всех категорий из магазинов");
        
        
        setTimeout(() => {
            createCategoryFilters();
            setupCategoryHandlers();
            updateProductsFiltering();
        }, 1000);
    }
    
    
    function createCategoryFilters() {
        const filtersContainer = document.querySelector('.filters-compact');
        if (!filtersContainer) {
            console.error("❌ Контейнер фильтров не найден!");
            return;
        }
        
        console.log("🔄 Создание КРУГЛЫХ фильтров категорий...");
        
        
        filtersContainer.innerHTML = '';
        
        
        uniqueCategories.forEach(cat => {
            const chip = document.createElement('div');
            chip.className = 'filter-chip';
            chip.dataset.category = cat.category;
            chip.textContent = cat.name;
            
            
            chip.style.cssText = `
                background: ${cat.category === 'all' ? '#007AFF' : 'rgba(255,255,255,0.08)'};
                border: 0.5px solid rgba(255,255,255,0.2);
                border-radius: 20px !important; /* КРУГЛЫЕ УГЛЫ */
                padding: 8px 16px;
                font-size: 14px;
                font-weight: 500;
                white-space: nowrap;
                color: ${cat.category === 'all' ? 'white' : 'white'};
                transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
                cursor: pointer;
                user-select: none;
                backdrop-filter: blur(20px);
                flex-shrink: 0;
            `;
            
            if (cat.category === 'all') {
                chip.classList.add('active');
            }
            
            filtersContainer.appendChild(chip);
        });
        
        console.log(`✅ Создано ${uniqueCategories.length} КРУГЛЫХ категорий`);
    }
    
    
    function setupCategoryHandlers() {
        const filterChips = document.querySelectorAll('.filter-chip');
        
        console.log(`🎯 Настройка обработчиков для ${filterChips.length} фильтров`);
        
        filterChips.forEach(chip => {
            
            const newChip = chip.cloneNode(true);
            chip.parentNode.replaceChild(newChip, chip);
            
            newChip.addEventListener('click', function(e) {
                
                handleCategorySelect(this);
            });
        });
    }
    
    
    function handleCategorySelect(selectedChip) {
        const category = selectedChip.dataset.category;
        
        console.log(`🎯 Выбрана категория: ${category}`);
        
        
        document.querySelectorAll('.filter-chip').forEach(chip => {
            chip.classList.remove('active');
            chip.style.background = 'rgba(255,255,255,0.08)';
            chip.style.color = 'white';
            chip.style.borderRadius = '20px'; 
        });
        
        
        selectedChip.classList.add('active');
        selectedChip.style.background = '#007AFF';
        selectedChip.style.color = 'white';
        selectedChip.style.borderRadius = '20px'; 
        
        
        currentCategory = category;
        
        
        applyCategoryFiltering();
        
        
        if (typeof triggerVibration === 'function') {
            triggerVibration(30);
        }
    }
    
    
    function applyCategoryFiltering() {
        console.log(`🔍 Фильтрация: категория="${currentCategory}", поиск="${currentSearchQuery}"`);
        
        
        const allProducts = window.productsData || [];
        
        let filteredProducts = [...allProducts];
        
        
        if (currentCategory !== 'all') {
            filteredProducts = filteredProducts.filter(product => {
                const productCategory = (product.category || '').toLowerCase();
                const selectedCategory = currentCategory.toLowerCase();
                
                
                if (selectedCategory === 'shoes') {
                    return productCategory === 'shoes' || 
                           product.title.toLowerCase().includes('кроссовки') ||
                           product.title.toLowerCase().includes('кеды') ||
                           product.title.toLowerCase().includes('обувь');
                }
                
                
                if (selectedCategory === 'clothes') {
                    return productCategory === 'clothes' || 
                           productCategory === 'hoodies' ||
                           productCategory === 'jackets' ||
                           product.title.toLowerCase().includes('футболка') ||
                           product.title.toLowerCase().includes('джинсы') ||
                           product.title.toLowerCase().includes('худи') ||
                           product.title.toLowerCase().includes('куртка');
                }
                
                
                return productCategory === selectedCategory;
            });
        }
        
        
        if (currentSearchQuery && currentSearchQuery.trim() !== '') {
            const query = currentSearchQuery.toLowerCase().trim();
            filteredProducts = filteredProducts.filter(product =>
                product.title.toLowerCase().includes(query) ||
                (product.description && product.description.toLowerCase().includes(query)) ||
                (product.category && product.category.toLowerCase().includes(query))
            );
        }
        
        console.log(`📊 Результат: ${filteredProducts.length} товаров`);
        
        
        updateProductsDisplay(filteredProducts);
    }
    
    
    function updateProductsDisplay(products) {
        
        if (typeof renderProductsIOS === 'function') {
            console.log("🎨 Используем renderProductsIOS для оригинального стиля");
            renderProductsIOS(products);
        } else if (typeof renderCatalogProducts === 'function') {
            console.log("🎨 Используем renderCatalogProducts");
            renderCatalogProducts(products);
        } else {
            console.log("⚠️ Используем fallback рендер");
            fallbackRenderWithOriginalStyle(products);
        }
    }
    
    
    function fallbackRenderWithOriginalStyle(products) {
        const productsFeed = document.getElementById('productsFeed');
        if (!productsFeed) return;
        
        
        productsFeed.innerHTML = '';
        productsFeed.style.cssText = `
            display: grid;
            grid-template-columns: repeat(2, 1fr);
            gap: 12px;
            padding: 16px;
            width: 100%;
        `;
        
        if (products.length === 0) {
            productsFeed.innerHTML = `
                <div style="grid-column:1/-1; text-align:center; padding:60px 20px; color:#8E8E93;">
                    <div style="font-size:48px; margin-bottom:16px; opacity:0.5;">🔍</div>
                    <h3>Товары не найдены</h3>
                    <p>Попробуйте изменить поиск или категорию</p>
                    <button onclick="categoryManager.reset()" style="margin-top:16px; padding:10px 20px; background:#007AFF; border:none; border-radius:10px; color:white;">
                        Сбросить фильтры
                    </button>
                </div>
            `;
            return;
        }
        
        products.forEach((product, index) => {
            const cartItem = window.cart && window.cart.find(item => item.productId == product.id);
            const inCart = cartItem && cartItem.quantity > 0;
            
            
            const productCard = document.createElement('div');
            productCard.className = 'product-card-ios';
            productCard.style.cssText = `
                background: rgba(255,255,255,0.05);
                border: 0.5px solid rgba(255,255,255,0.2);
                border-radius: 14px;
                overflow: hidden;
                transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
            `;
            
            productCard.innerHTML = `
                <div style="position: relative;">
                    <img src="${product.image}" 
                         style="width: 100%; height: 140px; object-fit: cover; background: #1a1a1a;"
                         onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';">
                    <div style="display: none; width: 100%; height: 140px; background: #2a2a2a; align-items: center; justify-content: center; color: #666; font-size: 14px;">
                        📷 Нет фото
                    </div>
                    ${inCart ? 
                        `<div style="position: absolute; top: 8px; right: 8px; background: #d4af37; color: white; padding: 4px 8px; border-radius: 10px; font-size: 12px; font-weight: 500;">
                            ${cartItem.quantity} в складе
                        </div>` 
                     : ''}
                </div>
                <div style="padding: 12px;">
                    <div style="font-size: 15px; font-weight: 600; line-height: 1.3; margin-bottom: 6px; color: white; 
                               overflow: hidden; text-overflow: ellipsis; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical;">
                        ${product.title}
                    </div>
                    <div style="font-size: 17px; font-weight: 700; color: white; margin-bottom: 10px;">
                        ${(product.price || 0).toLocaleString()} ₽
                    </div>
                    <div style="display: flex; justify-content: space-between; align-items: center; font-size: 13px; color: #8E8E93; margin-bottom: 10px;">
                        <span>★ ${product.rating || 4.5}</span>
                        <span>${product.reviews || 0} отзывов</span>
                    </div>
                    <button class="add-to-cart-btn-ios ${inCart ? 'in-cart' : ''}" 
                            style="width: 100%; height: 32px; background: ${inCart ? '#d4af37' : '#007AFF'}; border: none; border-radius: 8px; color: white; font-weight: 600; font-size: 14px; transition: all 0.3s;">
                        ${inCart ? '✓ В складе' : 'В склад'}
                    </button>
                </div>
            `;
            
            
            productCard.addEventListener('click', function(e) {
                if (!e.target.classList.contains('add-to-cart-btn-ios')) {
                    if (typeof showProductModal === 'function') {
                        showProductModal(product.id);
                    }
                }
            });
            
            const addToCartBtn = productCard.querySelector('.add-to-cart-btn-ios');
            if (addToCartBtn) {
                addToCartBtn.addEventListener('click', function(e) {
                    
                    if (typeof addToCart === 'function') {
                        addToCart(product.id);
                        this.textContent = '✓ В складе';
                        this.style.background = '#d4af37';
                    }
                });
            }
            
            
            productCard.style.opacity = '0';
            productCard.style.transform = 'translateY(20px)';
            productsFeed.appendChild(productCard);
            
            setTimeout(() => {
                productCard.style.opacity = '1';
                productCard.style.transform = 'translateY(0)';
            }, index * 100);
        });
    }
    
    
    function integrateWithSearch() {
        const searchInput = document.getElementById('searchInputProducts');
        if (!searchInput) return;
        
        
        const newInput = searchInput.cloneNode(true);
        searchInput.parentNode.replaceChild(newInput, searchInput);
        
        newInput.addEventListener('input', function(e) {
            currentSearchQuery = e.target.value.toLowerCase().trim();
            console.log(`🔍 Поиск: "${currentSearchQuery}"`);
            applyCategoryFiltering();
        });
    }
    
    
    function resetAllFilters() {
        console.log("🔄 Сброс всех фильтров");
        
        
        currentCategory = 'all';
        currentSearchQuery = '';
        
        
        document.querySelectorAll('.filter-chip').forEach(chip => {
            chip.classList.remove('active');
            chip.style.background = 'rgba(255,255,255,0.08)';
            chip.style.color = 'white';
            chip.style.borderRadius = '20px'; 
        });
        
        const allChip = document.querySelector('.filter-chip[data-category="all"]');
        if (allChip) {
            allChip.classList.add('active');
            allChip.style.background = '#007AFF';
            allChip.style.color = 'white';
            allChip.style.borderRadius = '20px'; 
        }
        
        
        const searchInput = document.getElementById('searchInputProducts');
        if (searchInput) searchInput.value = '';
        
        
        applyCategoryFiltering();
        
        if (typeof triggerVibration === 'function') {
            triggerVibration(40);
        }
    }
    
    
    function interceptCatalogOpening() {
        const originalShowProductsPage = window.showProductsPage;
        if (originalShowProductsPage) {
            window.showProductsPage = function() {
                originalShowProductsPage();
                console.log("📱 Каталог открыт - инициализация категорий");
                
                
                setTimeout(() => {
                    initAllCategories();
                    integrateWithSearch();
                }, 500);
            };
        }
        
        
        const originalLoadProducts = window.loadProductsData;
        if (originalLoadProducts) {
            window.loadProductsData = function(category = 'all', searchQuery = '') {
                currentCategory = category;
                currentSearchQuery = searchQuery || '';
                originalLoadProducts(category, searchQuery);
            };
        }
    }
    
    
    window.categoryManager = {
        init: initAllCategories,
        reset: resetAllFilters,
        getCurrentCategory: () => currentCategory,
        getCurrentSearch: () => currentSearchQuery,
        applyFilter: applyCategoryFiltering
    };
    
    
    document.addEventListener('DOMContentLoaded', function() {
        console.log("🚀 Загрузка менеджера категорий...");
        interceptCatalogOpening();
    });
    
    console.log("✅ Менеджер категорий из магазинов загружен! (круглые кнопки восстановлены)");
    
})();
const categoryStyles = `
    .filters-compact {
        display: flex;
        gap: 8px;
        padding: 12px 16px;
        overflow-x: auto;
        scrollbar-width: none;
        -ms-overflow-style: none;
        background: rgba(0,0,0,0.3);
        backdrop-filter: blur(20px);
        border-bottom: 0.5px solid rgba(255,255,255,0.1);
    }
    
    .filters-compact::-webkit-scrollbar {
        display: none;
    }
    
    .filter-chip {
        flex-shrink: 0;
        background: rgba(255,255,255,0.08);
        border: 0.5px solid rgba(255,255,255,0.2);
        border-radius: 20px !important; /* КРУГЛЫЕ УГЛЫ */
        padding: 8px 16px;
        font-size: 14px;
        font-weight: 500;
        white-space: nowrap;
        color: white;
        transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
        cursor: pointer;
        user-select: none;
        backdrop-filter: blur(20px);
    }
    
    .filter-chip.active {
        background: #007AFF !important;
        border-color: #007AFF !important;
        color: white !important;
        border-radius: 20px !important; /* КРУГЛЫЕ УГЛЫ ДЛЯ АКТИВНОЙ */
    }
    
    .filter-chip:hover {
        background: rgba(255,255,255,0.12);
        border-radius: 20px !important; /* КРУГЛЫЕ УГЛЫ ПРИ НАВЕДЕНИИ */
    }
    
    .filter-chip.active:hover {
        background: #0056CC !important;
        border-radius: 20px !important; /* КРУГЛЫЕ УГЛЫ ДЛЯ АКТИВНОЙ ПРИ НАВЕДЕНИИ */
    }
`;
const styleElement = document.createElement('style');
styleElement.textContent = categoryStyles;
document.head.appendChild(styleElement);
console.log("🎨 Стили для КРУГЛЫХ кнопок категорий добавлены!");
 
(function() {
    'use strict';
    
    console.log("🎯 Модалки с кликабельным блоком магазина...");
    
    
    const shopMapping = {
        'FOLLEN & SHAID': 'shop1',
        'STREET WEAR STORE': 'shop2', 
        'PREMIUM BRAND': 'shop3',
        'SPORTS GEAR': 'shop4'
    };
    
    
    function openCatalogProductModal(productId) {
        console.log("🔄 Открытие модалки для товара:", productId);
        
        const product = findProductEverywhere(productId);
        if (!product) {
            console.log("❌ Товар не найден:", productId);
            return;
        }
        
        const shopName = product.shop || getShopByCategory(product.category);
        const shopId = shopMapping[shopName] || 'shop1';
        
        showStorageStyleModal(product, shopName, shopId);
        
        if (typeof triggerVibration === 'function') {
            triggerVibration(50);
        }
    }
    
   
    function findProductEverywhere(productId) {
        const sources = [
            window.productsData,
            window.allProductsData,
            window.allProducts,
            window.catalogProducts,
            window.products,
            window.shopProducts
        ];
        
        for (let source of sources) {
            if (source && Array.isArray(source)) {
                const product = source.find(p => p.id == productId || p.productId == productId);
                if (product) return product;
            }
        }
        return null;
    }
    
   
    function showStorageStyleModal(product, shopName, shopId) {
        
        // Генерируем 3 изображения для товара
        const getProductImages = (product) => {
            const baseImage = product.image || '';
            const images = [];
            
            if (baseImage.includes('picsum.photos')) {
                const randomMatch = baseImage.match(/random=(\d+)/);
                const baseRandom = randomMatch ? parseInt(randomMatch[1]) : product.id;
                images.push(`https://picsum.photos/400/400?random=${baseRandom}`);
                images.push(`https://picsum.photos/400/400?random=${baseRandom + 100}`);
                images.push(`https://picsum.photos/400/400?random=${baseRandom + 200}`);
            } else {
                images.push(baseImage);
                images.push(baseImage);
                images.push(baseImage);
            }
            
            return images;
        };
        
        const productImages = getProductImages(product);
        
        const oldModal = document.getElementById('catalogProductModal');
        if (oldModal) oldModal.remove();
        
        const modal = document.createElement('div');
        modal.id = 'catalogProductModal';
        modal.className = 'ios-modal storage-modal';
        modal.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(0,0,0,0.9);
            z-index: 10000;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 20px;
        `;
        
        modal.innerHTML = `
            <div class="modal-content" style="
                background: #000000;
                width: 100%;
                max-width: 400px;
                max-height: 80vh;
                border-radius: 20px;
                border: 1px solid rgba(255,255,255,0.2);
                overflow: hidden;
                position: relative;
            ">
                <div class="modal-scrollable" style="max-height: 70vh; overflow-y: auto;">
                    <div class="product-modal-content" style="padding: 0;">
                        <!-- Галерея товара -->
                        <div class="product-gallery" style="position: relative; overflow: hidden;">
                            <div class="product-image-carousel-modal" style="position: relative; width: 100%; height: 250px; display: flex; overflow: hidden;">
                                ${productImages.map((img, index) => `
                                    <img src="${img}" 
                                         class="carousel-image-modal ${index === 0 ? 'active' : ''}"
                                         data-index="${index}"
                                         style="width: 100%; height: 250px; object-fit: cover; flex-shrink: 0; display: ${index === 0 ? 'block' : 'none'}; background: #1a1a1a;"
                                         onerror="this.style.display='none';">
                                `).join('')}
                            </div>
                            <div style="display: none; width: 100%; height: 250px; background: #2a2a2a; align-items: center; justify-content: center; color: #666; font-size: 14px; flex-direction: column; position: absolute; top: 0; left: 0;">
                                <div style="font-size: 48px; margin-bottom: 8px;">📷</div>
                                Нет фото
                            </div>
                            <div class="image-dots" style="position: absolute; bottom: 12px; left: 50%; transform: translateX(-50%); display: flex; gap: 6px; z-index: 2;">
                                <div class="image-dot active" data-dot-index="0" style="width: 6px; height: 6px; background: white; border-radius: 50%; transition: all 0.3s ease; cursor: pointer;"></div>
                                <div class="image-dot" data-dot-index="1" style="width: 6px; height: 6px; background: rgba(255,255,255,0.4); border-radius: 50%; transition: all 0.3s ease; cursor: pointer;"></div>
                                <div class="image-dot" data-dot-index="2" style="width: 6px; height: 6px; background: rgba(255,255,255,0.4); border-radius: 50%; transition: all 0.3s ease; cursor: pointer;"></div>
                            </div>
                        </div>
                        
                        
                        <div class="product-info" style="padding: 20px; background: #000000;">
                            <h2 style="font-size: 22px; font-weight: 700; margin-bottom: 8px; color: white; line-height: 1.3;">
                                ${product.title}
                            </h2>
                            <div class="product-price-large" style="font-size: 24px; font-weight: 700; margin-bottom: 12px; color: #d4af37;">
                                ${product.price.toLocaleString()} ₽
                            </div>
                            <p class="product-description" style="color: #8E8E93; line-height: 1.4; margin-bottom: 0; font-size: 15px;">
                                ${product.description || 'Описание отсутствует'}
                            </p>
                        </div>
                        
                        
                        <div class="store-preview-clickable" 
                             onclick="goToShopFromCatalogModal('${shopId}', '${shopName}')"
                             style="background: rgba(255,255,255,0.05); margin: 0 20px 20px; border-radius: 12px; padding: 12px; border: 1px solid rgba(255,255,255,0.1); cursor: pointer; transition: all 0.2s;">
                            <div class="store-header" style="display: flex; align-items: center; gap: 12px;">
                                <div class="store-avatar" style="width: 40px; height: 40px; border-radius: 10px; background: ${getShopColor(shopName)}; display: flex; align-items: center; justify-content: center; font-weight: 600; color: white; font-size: 16px;">
                                    ${shopName.charAt(0)}
                                </div>
                                <div class="store-info" style="flex: 1;">
                                    <h4 style="font-size: 15px; font-weight: 600; margin-bottom: 2px; color: white;">${shopName}</h4>
                                    <div class="store-rating" style="font-size: 13px; color: #8E8E93;">★ 4.8 (124 отзыва)</div>
                                </div>
                                <!-- Убрана кнопка "Перейти", теперь весь блок кликабельный -->
                                <div style="color: #8E8E93; font-size: 14px;">
                                    
                                </div>
                            </div>
                        </div>
                        
                        
                        <div class="modal-actions" style="display: flex; flex-direction: column; gap: 8px; padding: 0 20px 20px;">
                            <button class="modal-btn btn-primary" onclick="addToCartFromCatalogModal(${product.id})" 
                                    style="height: 44px; background: #007AFF; border: none; border-radius: 12px; color: white; font-weight: 600; font-size: 16px; cursor: pointer; transition: all 0.2s;">
                                📦 Добавить в склад
                            </button>
                            
                            <button class="modal-btn btn-secondary" onclick="quickOrderFromCatalogModal(${product.id})" 
                                    style="height: 44px; background: rgba(255,255,255,0.1); border: none; border-radius: 12px; color: white; font-weight: 600; font-size: 16px; cursor: pointer; transition: all 0.2s;">
                                ⚡️ Быстрый заказ
                            </button>
                            
                            <button class="modal-btn btn-outline" onclick="openReviewsFromCatalogModal(${product.id})" 
                                    style="height: 44px; background: transparent; border: 1px solid rgba(255,255,255,0.2); border-radius: 12px; color: white; font-weight: 600; font-size: 16px; cursor: pointer; transition: all 0.2s;">
                                💬 Смотреть отзывы
                            </button>
                            
                            <button class="modal-btn btn-outline" onclick="closeCatalogProductModal()" 
                                    style="height: 44px; background: transparent; border: 1px solid rgba(255,255,255,0.2); border-radius: 12px; color: white; font-weight: 600; font-size: 16px; cursor: pointer; transition: all 0.2s; margin-top: 10px;">
                                ✕ Закрыть
                            </button>
                        </div>
                    </div>
                </div>
            </div>
            
            <style>
                
                .store-preview-clickable:hover {
                    background: rgba(255,255,255,0.08) !important;
                    transform: scale(0.99);
                }
                
                .store-preview-clickable:active {
                    background: rgba(255,255,255,0.1) !important;
                    transform: scale(0.98);
                }
            
.storage-cards-grid {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 12px;
  box-sizing: border-box;
}
.storage-card {
  display: flex;
  gap: 12px;
  align-items: stretch;
  background: #0A0A0A;
  color: #fff;
  border-radius: 18px;
  padding: 12px;
  box-shadow: 0 6px 18px rgba(0,0,0,0.6);
  transition: transform .18s cubic-bezier(.2,.8,.2,1), box-shadow .18s;
  overflow: hidden;
}
.storage-card:active,
.storage-card:hover { transform: translateY(-4px); box-shadow: 0 10px 28px rgba(0,0,0,0.7); }
.storage-card .storage-image {
  flex: 0 0 110px;
  width: 110px;
  height: 110px;
  border-radius: 12px;
  overflow: hidden;
  background: #111;
  display: flex;
  align-items: center;
  justify-content: center;
}
.storage-card .storage-image img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
.storage-card .storage-body {
  flex: 1 1 auto;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  min-width: 0;
}
.storage-card .top-row {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 8px;
}
.storage-card .price-main {
  font-size: 18px;
  font-weight: 800;
  color: #ff5470;
  margin-right: 6px;
  white-space: nowrap;
}
.storage-card .price-old {
  font-size: 13px;
  color: rgba(255,255,255,0.38);
  text-decoration: line-through;
  margin-left: 8px;
  white-space: nowrap;
}
.storage-card .title {
  font-size: 15px;
  font-weight: 700;
  color: #fff;
  margin: 4px 0 6px 0;
  line-height: 1.25;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  text-overflow: ellipsis;
  min-height: 38px;
}
.storage-card .vendor {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  font-weight: 600;
  color: #fff;
}
.storage-card .vendor .check {
  width: 18px;
  height: 18px;
  background: #0a84ff;
  border-radius: 5px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-size: 12px;
}
.storage-card .meta-row {
  font-size: 13px;
  color: #fff;
  opacity: 0.95;
  margin-top: 4px;
}
.storage-card .meta-row .free-cancel {
  color: #07b84e;
  font-weight: 700;
  margin-left: 6px;
}
.storage-card .actions {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 8px;
}
.storage-card .icon-btn {
  width: 44px;
  height: 44px;
  border-radius: 12px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: rgba(255,255,255,0.03);
  color: #fff;
  border: none;
  cursor: pointer;
}
.storage-card .qty-control {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  background: rgba(255,255,255,0.02);
  padding: 6px 10px;
  border-radius: 12px;
  min-width: 98px;
  justify-content: center;
  color: #fff;
  font-weight: 700;
}
.storage-card .qty-control button {
  width: 30px;
  height: 30px;
  border-radius: 8px;
  background: rgba(255,255,255,0.04);
  border: none;
  color: #fff;
  font-weight: 700;
  font-size: 18px;
  cursor: pointer;
}
.storage-card .buy-btn {
  margin-left: auto;
  background: linear-gradient(180deg, #222, #111);
  color: #d8d8d8;
  border: 1px solid rgba(255,255,255,0.06);
  padding: 12px 18px;
  border-radius: 18px;
  font-weight: 700;
  min-width: 120px;
  cursor: pointer;
  transition: transform .12s, box-shadow .12s;
}
.storage-card .buy-btn:active,
.storage-card .buy-btn:hover { transform: translateY(-2px); box-shadow: 0 8px 20px rgba(0,0,0,0.6); color: #fff; }
@media (max-width: 420px) {
  .storage-card { padding: 10px; gap: 10px; border-radius: 14px; }
  .storage-card .storage-image { width: 92px; height: 92px; flex: 0 0 92px; }
  .storage-card .price-main { font-size: 16px; }
  .storage-card .buy-btn { min-width: 100px; padding: 10px 14px; border-radius: 16px; }
}
</style>
        `;
        
        document.body.appendChild(modal);
        
        // Добавляем обработчики свайпа для карусели в модальном окне
        const carouselContainer = modal.querySelector('.product-image-carousel-modal');
        const galleryContainer = modal.querySelector('.product-gallery');
        let currentIndex = 0;
        let startX = 0;
        let startY = 0;
        let currentX = 0;
        let isDragging = false;
        
        const updateCarousel = (index) => {
            const images = carouselContainer.querySelectorAll('.carousel-image-modal');
            const dots = modal.querySelectorAll('.image-dot');
            
            images.forEach((img, i) => {
                img.style.display = i === index ? 'block' : 'none';
                img.classList.toggle('active', i === index);
            });
            
            dots.forEach((dot, i) => {
                dot.classList.toggle('active', i === index);
                dot.style.background = i === index ? 'white' : 'rgba(255,255,255,0.4)';
                dot.style.width = i === index ? '20px' : '6px';
            });
            
            currentIndex = index;
        };
        
        // Touch события для свайпа внутри модального окна
        galleryContainer.addEventListener('touchstart', (e) => {
            startX = e.touches[0].clientX;
            startY = e.touches[0].clientY;
            isDragging = true;
            e.stopPropagation();
        }, { passive: true });
        
        galleryContainer.addEventListener('touchmove', (e) => {
            if (!isDragging) return;
            currentX = e.touches[0].clientX;
            const diffX = Math.abs(startX - currentX);
            const diffY = Math.abs(startY - e.touches[0].clientY);
            
            if (diffX > diffY && diffX > 10) {
                e.preventDefault();
                e.stopPropagation();
            }
        }, { passive: false });
        
        galleryContainer.addEventListener('touchend', (e) => {
            if (!isDragging) return;
            isDragging = false;
            
            const diffX = startX - currentX;
            const threshold = 50;
            
            if (Math.abs(diffX) > threshold) {
                e.preventDefault();
                e.stopPropagation();
                
                if (diffX > 0 && currentIndex < productImages.length - 1) {
                    updateCarousel(currentIndex + 1);
                } else if (diffX < 0 && currentIndex > 0) {
                    updateCarousel(currentIndex - 1);
                }
            }
        }, { passive: false });
        
        // Клик на точки для переключения
        const dots = modal.querySelectorAll('.image-dot');
        dots.forEach((dot, index) => {
            dot.addEventListener('click', (e) => {
                e.stopPropagation();
                updateCarousel(index);
            });
        });
        
        setTimeout(() => {
            modal.style.display = 'flex';
            const content = modal.querySelector('.modal-content');
            content.style.transform = 'scale(1)';
            content.style.opacity = '1';
        }, 10);
        
        document.body.style.overflow = 'hidden';
        
        
        modal.addEventListener('click', function(e) {
            if (e.target === this) {
                closeCatalogProductModal();
            }
        });
    }
    
    
    function closeCatalogProductModal() {
        const modal = document.getElementById('catalogProductModal');
        if (modal) {
            modal.style.display = 'none';
            modal.classList.remove('active');
            document.body.style.overflow = 'auto';
            setTimeout(() => {
                modal.remove();
            }, 300);
        }
        
        // Убеждаемся, что старое модальное окно тоже закрыто
        const oldModal = document.getElementById('productModal');
        if (oldModal) {
            oldModal.style.display = 'none';
            oldModal.classList.remove('active');
        }
    }
    
    
    function addToCartFromCatalogModal(productId) {
        if (typeof addToCart === 'function') {
            addToCart(productId);
            showToast('✅ Товар добавлен в склад!');
        }
        closeCatalogProductModal();
    }
    
    
    function quickOrderFromCatalogModal(productId) {
        const product = findProductEverywhere(productId);
        if (product) {
            showToast(`⚡️ Быстрый заказ: ${product.title}`);
            if (typeof checkout === 'function') {
                checkout();
            }
        }
        closeCatalogProductModal();
    }
    
   
    function openReviewsFromCatalogModal(productId) {
        const product = findProductEverywhere(productId);
        if (product) {
            showToast(`💬 Открытие отзывов: ${product.title}`);
            if (typeof showReviewsPage === 'function') {
                showReviewsPage();
            }
        }
        closeCatalogProductModal();
    }
    
    
    function goToShopFromCatalogModal(shopId, shopName) {
        closeCatalogProductModal();
        setTimeout(() => {
            if (typeof openShop === 'function') {
                openShop(shopId);
            } else {
                showToast(`🏪 Переход в магазин: ${shopName}`);
            }
        }, 300);
    }
    
    
    function getShopColor(shopName) {
        const colors = {
            'FOLLEN & SHAID': '#007AFF',
            'STREET WEAR STORE': '#FF3B30', 
            'PREMIUM BRAND': '#5856D6',
            'SPORTS GEAR': '#34C759'
        };
        return colors[shopName] || '#8E8E93';
    }
    
    function getShopByCategory(category) {
        const mapping = {
            'clothes': 'FOLLEN & SHAID',
            'shoes': 'FOLLEN & SHAID',
            'accessories': 'FOLLEN & SHAID',
            'hoodies': 'STREET WEAR STORE',
            'pants': 'STREET WEAR STORE', 
            'caps': 'STREET WEAR STORE',
            'jackets': 'PREMIUM BRAND',
            'sportswear': 'SPORTS GEAR',
            'equipment': 'SPORTS GEAR',
            'nutrition': 'SPORTS GEAR'
        };
        return mapping[category] || 'FOLLEN & SHAID';
    }
    
    function showToast(message) {
        if (typeof window.showToast === 'function') {
            window.showToast(message);
        } else {
            console.log('Toast:', message);
        }
    }
    
    
    function setupCatalogModalHandlers() {
        console.log("🔧 Настройка обработчиков для каталога...");
        
        
        function addHandlersToCatalogCards() {
            const catalogCards = document.querySelectorAll('#productsFeed .product-card-ios, #productsFeed .shop-card');
            
            catalogCards.forEach(card => {
                
                if (!card.hasAttribute('data-catalog-modal-handler')) {
                    card.setAttribute('data-catalog-modal-handler', 'true');
                    
                    card.addEventListener('click', function(e) {
                        
                        if (e.target.classList.contains('add-to-cart-btn-ios') || 
                            e.target.classList.contains('shop-card-btn') ||
                            e.target.closest('.add-to-cart-btn-ios') ||
                            e.target.closest('.shop-card-btn')) {
                            return;
                        }
                        
                        e.preventDefault();
                        
                        
                        
                        const productId = extractProductIdFromCard(this);
                        if (productId) {
                            openCatalogProductModal(productId);
                        }
                    });
                }
            });
            
            if (catalogCards.length > 0) {
                console.log(`✅ Обработчики добавлены к ${catalogCards.length} карточкам каталога`);
            }
        }
        
        
        function extractProductIdFromCard(card) {
            const btn = card.querySelector('[onclick*="addToCart"]');
            if (btn) {
                const match = btn.getAttribute('onclick').match(/addToCart\((\d+)\)/);
                return match ? parseInt(match[1]) : null;
            }
            return null;
        }
        
        
        addHandlersToCatalogCards();
        
        
        const observer = new MutationObserver(function(mutations) {
            mutations.forEach(function(mutation) {
                if (mutation.type === 'childList') {
                    setTimeout(addHandlersToCatalogCards, 100);
                }
            });
        });
        
        observer.observe(document.getElementById('productsFeed'), {
            childList: true,
            subtree: true
        });
        
        
        setInterval(addHandlersToCatalogCards, 2000);
    }
    
    
    window.openCatalogProductModal = openCatalogProductModal;
    window.closeCatalogProductModal = closeCatalogProductModal;
    window.addToCartFromCatalogModal = addToCartFromCatalogModal;
    window.quickOrderFromCatalogModal = quickOrderFromCatalogModal;
    window.openReviewsFromCatalogModal = openReviewsFromCatalogModal;
    window.goToShopFromCatalogModal = goToShopFromCatalogModal;
    
    
    document.addEventListener('DOMContentLoaded', function() {
        console.log("🚀 Инициализация модалок с кликабельным магазином...");
        
       
        setTimeout(setupCatalogModalHandlers, 1000);
        
        
        if (window.showProductsPage) {
            const originalShowProductsPage = window.showProductsPage;
            window.showProductsPage = function() {
                const result = originalShowProductsPage();
                setTimeout(setupCatalogModalHandlers, 500);
                return result;
            };
        }
    });
    
    
    window.testCatalogModal = function() {
        openCatalogProductModal(101);
    };
    
    console.log("✅ Модалки с кликабельным магазином загружены!");
    
})();
  
(function() {
    'use strict';
    
    console.log("🔧 Fixing storage modal with correct shop...");
    
    
    const shopMapping = {
        'FOLLEN & SHAID': 'shop1',
        'STREET WEAR STORE': 'shop2', 
        'PREMIUM BRAND': 'shop3',
        'SPORTS GEAR': 'shop4'
    };
    
    function getShopColor(shopName) {
        const colors = {
            'FOLLEN & SHAID': '#007AFF',
            'STREET WEAR STORE': '#FF3B30', 
            'PREMIUM BRAND': '#5856D6',
            'SPORTS GEAR': '#34C759'
        };
        return colors[shopName] || '#8E8E93';
    }
    
    
    function removeOldModals() {
        const oldModals = [
            'storageProductModal',
            'simpleStorageModal', 
            'storageModalWithShop',
            'storageModal'
        ];
        
        oldModals.forEach(modalId => {
            const modal = document.getElementById(modalId);
            if (modal) {
                modal.remove();
            }
        });
    }
    
   
    const originalAddToCart = window.addToCart;
    if (originalAddToCart) {
        window.addToCart = function(productId) {
            
            const allProducts = window.productsData || window.allProductsData || [];
            const productFromCatalog = allProducts.find(p => p.id == productId);
            const shopName = productFromCatalog?.shop;
            
            console.log("🛒 Adding to cart with shop:", shopName);
            
           
            const result = originalAddToCart(productId);
            
           
            if (shopName && window.cart) {
                const cartItem = window.cart.find(item => item.productId == productId);
                if (cartItem) {
                    cartItem.shop = shopName;
                    console.log("✅ Shop saved in cart item:", shopName);
                }
            }
            
            return result;
        };
    }
    
   
    const originalRenderStorageCart = window.renderStorageCart;
    
    window.renderStorageCart = function() {
        if (originalRenderStorageCart) {
            originalRenderStorageCart();
        }
        
       
        removeOldModals();
        
       
        setTimeout(() => {
            const storageCards = document.querySelectorAll('.storage-card, .cart-item, .product-card');
            
            storageCards.forEach(card => {
                if (!card.hasAttribute('data-modal-handler')) {
                    card.setAttribute('data-modal-handler', 'true');
                    card.style.cursor = 'pointer';
                    
                    card.addEventListener('click', function(e) {
                        if (e.target.classList.contains('remove-btn') || 
                            e.target.closest('.remove-btn') ||
                            e.target.tagName === 'BUTTON') {
                            return;
                        }
                        
                        e.preventDefault();
                        
                        
                        let productId = this.dataset.id || 
                                      this.dataset.productId ||
                                      this.querySelector('[data-product-id]')?.dataset.productId;
                        
                        if (!productId) {
                            const productTitle = this.querySelector('h3')?.textContent;
                            if (productTitle && window.cart) {
                                const product = window.cart.find(item => 
                                    item.name === productTitle || 
                                    item.title === productTitle
                                );
                                productId = product?.productId;
                            }
                        }
                        
                        if (productId) {
                            console.log("🎯 Opening storage modal for:", productId);
                            openStorageModal(productId);
                        }
                    });
                }
            });
        }, 100);
    };
    
    
    function openStorageModal(productId) {
        console.log("🔄 Opening storage modal for:", productId);
        
        const product = window.cart.find(item => item.productId == productId);
        if (!product) {
            console.log("❌ Product not found in cart");
            return;
        }
        
        
        let shopName = product.shop;
        
        
        if (!shopName) {
            const allProducts = window.productsData || window.allProductsData || [];
            const productFromCatalog = allProducts.find(p => p.id == productId);
            shopName = productFromCatalog?.shop;
            console.log("🔍 Found shop from catalog:", shopName);
        }
        
        
        if (!shopName) {
            shopName = 'FOLLEN & SHAID';
            console.log("⚠️ Using default shop");
        }
        
        const shopId = shopMapping[shopName] || 'shop1';
        console.log("🏪 Final shop:", shopName, "ID:", shopId);
        
        
        removeOldModals();
        
        const modal = document.createElement('div');
        modal.id = 'storageModal';
        modal.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(0,0,0,0.9);
            z-index: 10000;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 16px;
        `;
        
        modal.innerHTML = `
            <div style="
                background: #000000;
                width: 100%;
                max-width: 340px;
                border-radius: 14px;
                border: 1px solid rgba(255,255,255,0.2);
                overflow: hidden;
                position: relative;
            ">
                <div style="max-height: 75vh; overflow-y: auto;">
                    <div style="padding: 0;">
                        <!-- Изображение товара -->
                        <div style="position: relative;">
                            <img src="${product.image || ''}" 
                                 style="width: 100%; height: 180px; object-fit: cover; background: #1a1a1a; display: block;"
                                 onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';">
                            <div style="display: none; width: 100%; height: 180px; background: #2a2a2a; align-items: center; justify-content: center; color: #666; font-size: 12px; flex-direction: column;">
                                <div style="font-size: 36px; margin-bottom: 6px;">📷</div>
                                Нет фото
                            </div>
                        </div>
                        
                        
                        <div style="padding: 14px; background: #000000;">
                            <h2 style="font-size: 16px; font-weight: 700; margin-bottom: 4px; color: white; line-height: 1.3;">
                                ${product.title || product.name || 'Товар'}
                            </h2>
                            <div style="font-size: 18px; font-weight: 700; margin-bottom: 6px; color: #d4af37;">
                                ${(product.price || 0).toLocaleString()} ₽
                            </div>
                            <div style="background: white; color: black; padding: 3px 8px; border-radius: 6px; font-size: 12px; font-weight: 600; display: inline-block; margin-bottom: 8px;">
                                ✓ В складе (${product.quantity || 1} шт)
                            </div>
                            <p style="color: #8E8E93; line-height: 1.4; margin-bottom: 0; font-size: 13px;">
                                ${product.description || 'Описание отсутствует'}
                            </p>
                        </div>
                        
                        
                        <div onclick="goToShopFromStorage('${shopId}', '${shopName}')"
                             style="background: rgba(255,255,255,0.05); margin: 0 14px 14px; border-radius: 8px; padding: 8px; border: 1px solid rgba(255,255,255,0.1); cursor: pointer; transition: all 0.2s;">
                            <div style="display: flex; align-items: center; gap: 8px;">
                                <div style="width: 32px; height: 32px; border-radius: 6px; background: ${getShopColor(shopName)}; display: flex; align-items: center; justify-content: center; font-weight: 600; color: white; font-size: 12px;">
                                    ${shopName.charAt(0)}
                                </div>
                                <div style="flex: 1;">
                                    <h4 style="font-size: 13px; font-weight: 600; margin-bottom: 1px; color: white;">${shopName}</h4>
                                    <div style="font-size: 11px; color: #8E8E93;">★ 4.8 (124 отзыва)</div>
                                </div>
                            </div>
                        </div>
                        
                        
                        <div style="display: flex; flex-direction: column; gap: 5px; padding: 0 14px 14px;">
                            <button onclick="buyFromStorageModal(${productId})" 
                                    style="height: 36px; background: white; border: none; border-radius: 8px; color: black; font-weight: 600; font-size: 14px; cursor: pointer; transition: all 0.2s;">
                                🛒 Купить сейчас
                            </button>
                            
                            <button onclick="quickOrderFromStorage(${productId})" 
                                    style="height: 36px; background: rgba(255,255,255,0.1); border: none; border-radius: 8px; color: white; font-weight: 600; font-size: 14px; cursor: pointer; transition: all 0.2s;">
                                ⚡️ Быстрый заказ
                            </button>
                            
                            <button onclick="removeFromStorage(${productId})" 
                                    style="height: 36px; background: transparent; border: 1px solid rgba(255,255,255,0.2); border-radius: 8px; color: white; font-weight: 600; font-size: 14px; cursor: pointer; transition: all 0.2s;">
                                🗑 Удалить из склада
                            </button>
                            
                            <button onclick="closeStorageModal()" 
                                    style="height: 36px; background: transparent; border: 1px solid rgba(255,255,255,0.2); border-radius: 8px; color: white; font-weight: 600; font-size: 14px; cursor: pointer; transition: all 0.2s; margin-top: 6px;">
                                ✕ Закрыть
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `;
        
        document.body.appendChild(modal);
        document.body.style.overflow = 'hidden';
        
        modal.addEventListener('click', function(e) {
            if (e.target === this) {
                closeStorageModal();
            }
        });
        
        if (typeof triggerVibration === 'function') {
            triggerVibration(50);
        }
    }
    
    
    function closeStorageModal() {
        const modal = document.getElementById('storageModal');
        if (modal) {
            modal.remove();
            document.body.style.overflow = '';
        }
    }
    
    function goToShopFromStorage(shopId, shopName) {
        closeStorageModal();
        setTimeout(() => {
            if (typeof openShop === 'function') {
                openShop(shopId);
            } else {
                showToast('🏪 Переход в магазин: ' + shopName);
            }
        }, 300);
    }
    
    function buyFromStorageModal(productId) {
        const product = window.cart.find(item => item.productId == productId);
        if (product) {
            showToast('Покупка: ' + (product.title || product.name));
            if (typeof checkout === 'function') {
                checkout();
            }
        }
        closeStorageModal();
    }
    
    function quickOrderFromStorage(productId) {
        const product = window.cart.find(item => item.productId == productId);
        if (product) {
            showToast('⚡️ Быстрый заказ: ' + (product.title || product.name));
            if (typeof checkout === 'function') {
                checkout();
            }
        }
        closeStorageModal();
    }
    
    function removeFromStorage(productId) {
        if (typeof removeFromCart === 'function') {
            removeFromCart(productId);
        }
        closeStorageModal();
    }
    
    
    window.openStorageModal = openStorageModal;
    window.closeStorageModal = closeStorageModal;
    window.goToShopFromStorage = goToShopFromStorage;
    window.buyFromStorageModal = buyFromStorageModal;
    window.quickOrderFromStorage = quickOrderFromStorage;
    window.removeFromStorage = removeFromStorage;
    
    
    setTimeout(() => {
        if (typeof renderStorageCart === 'function') {
            renderStorageCart();
        }
    }, 1000);
    
    console.log("✅ Storage modal with correct shop ready!");
    
})();
(function() {
    'use strict';
    
    console.log("🔧 Fixing filter buttons and adding scroll...");
    
    function fixFilterButtons() {
        
        const filterContainers = [
            '.filters-compact',
            '.filter-buttons',
            '.tabs',
            '[class*="filter"]',
            '[class*="tab"]'
        ];
        
        filterContainers.forEach(selector => {
            const containers = document.querySelectorAll(selector);
            containers.forEach(container => {
                
                container.style.overflowX = 'auto';
                container.style.overflowY = 'hidden';
                container.style.whiteSpace = 'nowrap';
                container.style.scrollbarWidth = 'none';
                container.style.msOverflowStyle = 'none';
                container.style.webkitOverflowScrolling = 'touch';
                
                
                const scrollStyle = `
                    ${selector}::-webkit-scrollbar {
                        display: none !important;
                    }
                `;
                if (!document.querySelector('#filter-scroll-style')) {
                    const style = document.createElement('style');
                    style.id = 'filter-scroll-style';
                    style.textContent = scrollStyle;
                    document.head.appendChild(style);
                }
                
                
                const buttons = container.querySelectorAll('button, .filter-btn, .filter-chip, .tab');
                buttons.forEach(button => {
                    
                    button.style.pointerEvents = 'auto';
                    button.style.touchAction = 'manipulation';
                    button.style.userSelect = 'none';
                    button.style.webkitUserSelect = 'none';
                    button.style.webkitTapHighlightColor = 'transparent';
                    
                    
                    button.style.display = 'inline-flex';
                    button.style.alignItems = 'center';
                    button.style.justifyContent = 'center';
                    button.style.textAlign = 'center';
                    button.style.padding = '8px 16px';
                    button.style.lineHeight = '1.2';
                    button.style.whiteSpace = 'nowrap';
                    button.style.flexShrink = '0';
                    
                    
                    if (!button.hasAttribute('data-fixed-click')) {
                        button.setAttribute('data-fixed-click', 'true');
                        
                        const originalOnClick = button.onclick;
                        button.onclick = null;
                        
                        button.addEventListener('click', function(e) {
                            
                            e.preventDefault();
                            
                            console.log("🎯 Filter button clicked:", this.textContent);
                            
                            if (originalOnClick) {
                                originalOnClick.call(this, e);
                            }
                            
                           
                            if (typeof triggerVibration === 'function') {
                                triggerVibration(20);
                            }
                        }, { passive: false });
                    }
                });
            });
        });
    }
    
    
    setInterval(fixFilterButtons, 150);
    
    
    const style = document.createElement('style');
    style.textContent = `
        
        .filters-compact,
        .filter-buttons,
        .tabs,
        [class*="filter-container"],
        [class*="tab-container"] {
            overflow-x: auto !important;
            overflow-y: hidden !important;
            white-space: nowrap !important;
            scrollbar-width: none !important;
            -ms-overflow-style: none !important;
            -webkit-overflow-scrolling: touch !important;
            padding-bottom: 5px !important;
        }
        
        .filters-compact::-webkit-scrollbar,
        .filter-buttons::-webkit-scrollbar,
        .tabs::-webkit-scrollbar {
            display: none !important;
        }
        
        
        .filter-btn,
        .filter-chip,
        .tab,
        .category-item {
            pointer-events: auto !important;
            touch-action: manipulation !important;
            user-select: none !important;
            -webkit-user-select: none !important;
            -webkit-tap-highlight-color: transparent !important;
            display: inline-flex !important;
            align-items: center !important;
            justify-content: center !important;
            text-align: center !important;
            padding: 8px 16px !important;
            line-height: 1.2 !important;
            white-space: nowrap !important;
            flex-shrink: 0 !important;
            cursor: pointer !important;
        }
        
        
        .filter-btn:active,
        .filter-chip:active,
        .tab:active {
            transform: scale(0.95) !important;
            transition: transform 0.1s ease !important;
        }
    `;
    document.head.appendChild(style);
    
    console.log("✅ Filter buttons fixed with scroll!");
    
})();
(function() {
    'use strict';
    
    console.log("🎨 Красивая анимация свайпа без влияния на фильтры...");
    
    const SWIPE_ANIMATION_DURATION = 400;
    const SWIPE_THRESHOLD = 80;
    
    let shopSwipeStartX = 0;
    let shopSwipeCurrentX = 0;
    let isSwipingShop = false;
    let currentShopPage = null;
    let mainPagePreview = null;
    
    
    let isShopAnimationActive = false;
    
    function initSwipeWithoutFilterInterference() {
        const shopPages = ['shop1Page', 'shop2Page', 'shop3Page', 'shop4Page'];
        
        shopPages.forEach(shopId => {
            const shopPage = document.getElementById(shopId);
            if (shopPage && !shopPage.hasAttribute('data-swipe-no-interference')) {
                shopPage.setAttribute('data-swipe-no-interference', 'true');
                setupSwipeNoInterference(shopPage, shopId);
            }
        });
    }
    
    function setupSwipeNoInterference(shopPage, shopId) {
        let touchStartTime = 0;
        let isPotentialClick = false;
        
        shopPage.addEventListener('touchstart', function(e) {
            if (e.touches.length !== 1 || isShopAnimationActive) return;
            
            touchStartTime = Date.now();
            const target = e.target;
            
            
            const isFilterButton = target.closest('.filter-chip') || 
                                 target.closest('.tab') || 
                                 target.closest('[class*="filter"]');
            
            if (isFilterButton) {
                isPotentialClick = true;
                return; 
            }
            
            
            isPotentialClick = false;
            shopSwipeStartX = e.touches[0].clientX;
            shopSwipeCurrentX = shopSwipeStartX;
            isSwipingShop = true;
            currentShopPage = shopPage;
            
            
            isShopAnimationActive = true;
            document.body.classList.add('no-swipe');
            
            
            createMainPreview();
            
            
            shopPage.style.transition = 'none';
            shopPage.style.zIndex = '10001';
            
        }, { passive: true });
        
        shopPage.addEventListener('touchmove', function(e) {
            if (!isSwipingShop || e.touches.length !== 1 || !isShopAnimationActive) return;
            
            
            if (isPotentialClick) {
                isSwipingShop = false;
                return;
            }
            
            shopSwipeCurrentX = e.touches[0].clientX;
            const deltaX = shopSwipeCurrentX - shopSwipeStartX;
            const deltaTime = Date.now() - touchStartTime;
            
            
            if (deltaTime > 50 && Math.abs(deltaX) > 10) {
                isPotentialClick = false; 
            }
            
            
            if (deltaX > 0 && !isPotentialClick) {
                e.preventDefault();
                
                
                const progress = Math.min(deltaX / window.innerWidth, 1);
                shopPage.style.transform = `translateX(${deltaX}px)`;
                shopPage.style.opacity = `${1 - progress * 0.7}`;
                
                
                if (mainPagePreview) {
                    const mainProgress = progress * 1.2;
                    mainPagePreview.style.opacity = `${mainProgress}`;
                    mainPagePreview.style.transform = `scale(${0.95 + mainProgress * 0.05}) translateX(${-10 + mainProgress * 10}px)`;
                }
            }
        }, { passive: false });
        
        shopPage.addEventListener('touchend', function(e) {
            if (!isSwipingShop || !isShopAnimationActive) return;
            
            const deltaX = shopSwipeCurrentX - shopSwipeStartX;
            const deltaTime = Date.now() - touchStartTime;
            const swipePercent = deltaX / window.innerWidth;
            
            
            if (deltaTime < 200 && Math.abs(deltaX) < 10) {
                cleanupSwipeAnimation();
                isSwipingShop = false;
                isShopAnimationActive = false;
                document.body.classList.remove('no-swipe');
                return;
            }
            
            
            shopPage.style.transition = `all ${SWIPE_ANIMATION_DURATION}ms cubic-bezier(0.25, 0.46, 0.45, 0.94)`;
            if (mainPagePreview) {
                mainPagePreview.style.transition = `all ${SWIPE_ANIMATION_DURATION}ms cubic-bezier(0.25, 0.46, 0.45, 0.94)`;
            }
            
            if (deltaX > SWIPE_THRESHOLD || swipePercent > 0.3) {
                
                shopPage.style.transform = `translateX(${window.innerWidth}px)`;
                shopPage.style.opacity = '0';
                
                if (mainPagePreview) {
                    mainPagePreview.style.opacity = '1';
                    mainPagePreview.style.transform = 'scale(1) translateX(0)';
                }
                
                setTimeout(() => {
                    closeShopSmoothly();
                    cleanupSwipeAnimation();
                    
                    isShopAnimationActive = false;
                    document.body.classList.remove('no-swipe');
                }, SWIPE_ANIMATION_DURATION);
                
                if (typeof triggerVibration === 'function') {
                    triggerVibration(30);
                }
            } else {
                
                shopPage.style.transform = 'translateX(0)';
                shopPage.style.opacity = '1';
                
                if (mainPagePreview) {
                    mainPagePreview.style.opacity = '0';
                    mainPagePreview.style.transform = 'scale(0.95) translateX(-10px)';
                }
                
                setTimeout(() => {
                    cleanupSwipeAnimation();
                    
                    isShopAnimationActive = false;
                    document.body.classList.remove('no-swipe');
                }, SWIPE_ANIMATION_DURATION);
            }
            
            isSwipingShop = false;
            isPotentialClick = false;
        }, { passive: true });
    }
    
    function createMainPreview() {
        const mainPage = document.querySelector('.main-page');
        if (mainPage && !mainPagePreview) {
            mainPagePreview = mainPage.cloneNode(true);
            mainPagePreview.id = 'mainPreviewSwipe';
            mainPagePreview.style.cssText = `
                position: fixed;
                top: 0;
                left: 0;
                width: 100%;
                height: 100%;
                z-index: 10000;
                opacity: 0;
                transform: scale(0.95) translateX(-10px);
                pointer-events: none;
                background: #000000;
            `;
            document.body.appendChild(mainPagePreview);
        }
    }
    
    function closeShopSmoothly() {
        
        const mainPage = document.querySelector('.main-page');
        if (mainPage) {
            mainPage.style.display = 'block';
            
            
            const header = document.getElementById('header');
            if (header) {
                header.style.display = 'block';
                header.classList.remove('shrink');
                header.style.opacity = '1';
                header.style.visibility = 'visible';
            }
            
            
            const tabsContainer = document.getElementById('tabsContainer');
            if (tabsContainer) {
                tabsContainer.style.display = 'block';
                tabsContainer.style.opacity = '1';
            }
            
            
            const carousel = document.querySelector('.carousel');
            if (carousel) {
                carousel.style.display = 'flex';
                carousel.style.opacity = '1';
                carousel.style.visibility = 'visible';
                carousel.style.transform = 'none';
                carousel.style.overflowX = 'auto';
                carousel.style.webkitOverflowScrolling = 'touch';
                
                
                const shopCards = carousel.querySelectorAll('.shop-card');
                shopCards.forEach(card => {
                    card.style.display = 'block';
                    card.style.opacity = '1';
                    card.style.visibility = 'visible';
                    card.style.transform = 'none';
                    card.style.flexShrink = '0';
                });
            }
            
            
            const cardsContainer = document.getElementById('cardsContainer');
            if (cardsContainer) {
                cardsContainer.style.display = 'block';
                
                
                const regularCards = cardsContainer.querySelectorAll('.card');
                regularCards.forEach(card => {
                    card.style.display = 'block';
                    card.style.opacity = '1';
                    card.style.visibility = 'visible';
                    card.style.transform = 'none';
                });
            }
            
            
            setTimeout(() => {
                if (carousel) {
                    
                    carousel.scrollLeft = 0;
                    
                    
                    const cards = carousel.querySelectorAll('.shop-card');
                    cards.forEach((card, index) => {
                        card.style.animation = 'none';
                        setTimeout(() => {
                            card.style.animation = '';
                        }, 10);
                    });
                    
                    console.log("🔄 Карусель магазинов перезапущена");
                }
            }, 50);
        }
        
        
        const shopPages = ['shop1Page', 'shop2Page', 'shop3Page', 'shop4Page'];
        shopPages.forEach(shopId => {
            const page = document.getElementById(shopId);
            if (page) {
                page.style.display = 'none';
                page.style.transform = '';
                page.style.opacity = '';
                page.style.transition = '';
            }
        });
        
        
        const bottomNav = document.querySelector('.bottom-nav');
        if (bottomNav) {
            bottomNav.style.display = 'flex';
        }
        
        console.log("✅ Магазин закрыт, карусель и навигация восстановлены");
    }
    
    function cleanupSwipeAnimation() {
        if (mainPagePreview) {
            mainPagePreview.remove();
            mainPagePreview = null;
        }
        
        if (currentShopPage) {
            currentShopPage.style.transition = '';
            currentShopPage.style.transform = '';
            currentShopPage.style.opacity = '';
            currentShopPage.style.zIndex = '';
        }
    }
    
    
    function addSwipeProtection() {
        
        const navigationFunctions = ['showMainPage', 'showStoragePage', 'showCareerPage'];
        
        navigationFunctions.forEach(funcName => {
            if (window[funcName]) {
                const originalFunc = window[funcName];
                window[funcName] = function(...args) {
                    if (isShopAnimationActive) {
                        console.log(`🚫 Блокируем ${funcName} во время анимации магазина`);
                        return false;
                    }
                    return originalFunc.apply(this, args);
                };
            }
        });
    }
    
    
    function addNonInterferenceStyles() {
        const styles = `
            
            #shop1Page, #shop2Page, #shop3Page, #shop4Page {
                transition: transform 0.4s cubic-bezier(0.25, 0.46, 0.45, 0.94), 
                           opacity 0.4s cubic-bezier(0.25, 0.46, 0.45, 0.94) !important;
            }
            
            
            #mainPreviewSwipe {
                transition: all 0.4s cubic-bezier(0.25, 0.46, 0.45, 0.94) !important;
            }
            
            
            .filter-chip,
            .tab,
            [class*="filter"] {
                pointer-events: auto !important;
                touch-action: manipulation !important;
            }
            
            
            #header {
                display: block !important;
                opacity: 1 !important;
                visibility: visible !important;
            }
            
            #tabsContainer {
                display: block !important;
                opacity: 1 !important;
            }
            
            
            .carousel {
                display: flex !important;
                opacity: 1 !important;
                visibility: visible !important;
                transform: none !important;
                overflow-x: auto !important;
                -webkit-overflow-scrolling: touch !important;
            }
            
            .shop-card {
                display: block !important;
                opacity: 1 !important;
                visibility: visible !important;
                transform: none !important;
                flex-shrink: 0 !important;
            }
            
            
            .carousel {
                -webkit-overflow-scrolling: touch !important;
                overflow-scrolling: touch !important;
            }
            
            .card {
                display: block !important;
                opacity: 1 !important;
                visibility: visible !important;
                transform: none !important;
            }
        `;
        
        const styleSheet = document.createElement('style');
        styleSheet.textContent = styles;
        document.head.appendChild(styleSheet);
    }
    
    
    function init() {
        initSwipeWithoutFilterInterference();
        addNonInterferenceStyles();
        addSwipeProtection();
        console.log("✅ Анимация свайпа с защитой активирована!");
    }
    
    document.addEventListener('DOMContentLoaded', function() {
        setTimeout(init, 1000);
    });
    
    
    const originalOpenShop = window.openShop;
    if (originalOpenShop) {
        window.openShop = function(shopId) {
            originalOpenShop(shopId);
            setTimeout(() => {
                const shopPage = document.getElementById(shopId + 'Page');
                if (shopPage) {
                    shopPage.removeAttribute('data-swipe-no-interference');
                    setupSwipeNoInterference(shopPage, shopId);
                }
            }, 200);
        };
    }
    
})();
(function(){
  const SHOP_PAGES = ['#shop1Page', '#shop2Page', '#shop3Page', '#shop4Page'];
  const CATEGORY_SELECTORS = '.categories-dropdown, .category-item, .filters-compact, .filter-chip, .tabs, .tab-item';
  function isInShop(el){
    return SHOP_PAGES.some(sel => el.closest(sel));
  }
  function isCategoryArea(el){
    return el.closest(CATEGORY_SELECTORS);
  }
  
  document.addEventListener('touchstart', function(e){
    const t = e.target;
    if (!isInShop(t)) return;
    if (isCategoryArea(t)) return;
    if (document.body.classList.contains('no-swipe')) {
      document.body.classList.remove('no-swipe');
      document.body.dataset._tempSwipe = '1';
    }
  }, true);
  
  function restoreSwipeLock(){
    if (document.body.dataset._tempSwipe){
      document.body.classList.add('no-swipe');
      delete document.body.dataset._tempSwipe;
    }
  }
  document.addEventListener('touchend', restoreSwipeLock, true);
  document.addEventListener('touchcancel', restoreSwipeLock, true);
})();
 
(function() {
    'use strict';
    
    console.log("🔧 Instant page overlay fix");
    
    
    const originalCloseShop = window.closeShop;
    
    if (originalCloseShop) {
        window.closeShop = function() {
            console.log("🔄 Closing shop with instant fix");
            
            
            const storagePage = document.getElementById('storage-page');
            if (storagePage) {
                storagePage.style.display = 'none';
            }
            
            
            return originalCloseShop();
        };
    }
    
    
    document.addEventListener('touchend', function(e) {
        
        const shopPages = ['shop1Page', 'shop2Page', 'shop3Page', 'shop4Page'];
        const currentShop = shopPages.find(shopId => {
            const shop = document.getElementById(shopId);
            return shop && shop.style.display === 'block';
        });
        
        if (currentShop) {
            
            const storagePage = document.getElementById('storage-page');
            if (storagePage) {
                storagePage.style.display = 'none';
            }
        }
    }, true); 
    
    console.log("✅ Instant overlay fix applied - no visible flicker!");
    
})();
(function(){
  
  function setVh() {
    var vh = window.innerHeight * 0.01;
    document.documentElement.style.setProperty('--vh', vh + 'px');
  }
  setVh();
  window.addEventListener('resize', setVh);
  window.addEventListener('orientationchange', () => setTimeout(setVh, 300));
  
  function fixStorage() {
    const sp = document.getElementById('storage-page') || document.querySelector('.storage-page');
    if (!sp) return;
    sp.style.height = 'calc(var(--vh, 1vh) * 100 - 40px)';
    sp.style.overflowY = 'auto';
    sp.style.overflowX = 'hidden';
    sp.style.position = 'fixed';
  }
  fixStorage();
  new MutationObserver(fixStorage).observe(document.documentElement, { childList: true, subtree: true });
})();
document.addEventListener("DOMContentLoaded", function() {
  const cards = document.querySelectorAll('.card');
  
  cards.forEach(card => {
    card.classList.add('visible');
  });
  
  const carousel = document.querySelector('.carousel');
  if (carousel) {
    
    carousel.scrollLeft = 0;
    setTimeout(() => {
      carousel.scrollLeft = 1;
      carousel.scrollLeft = 0;
    }, 50);
  }
  
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1 });
    cards.forEach(card => observer.observe(card));
  }
});
(function(){
  const THROTTLE_MS = 60;
  let lastCall = 0;
  function hasTelegramHaptic(){ return !!(window.Telegram && Telegram.WebApp && Telegram.WebApp.HapticFeedback); }
  function safeCall(fn){ try{ fn(); } catch(e){ console.warn('Haptic call failed', e); } }
  function numToType(n){
    if (n <= 15) return 'light';
    if (n <= 50) return 'medium';
    return 'heavy';
  }
  
  window.triggerVibration = function(arg){
    const now = Date.now();
    if (now - lastCall < THROTTLE_MS) return false;
    if (window._catalogHapticBlock && arg !== 'catalog-open' && arg !== 'catalog-close') {
      return false;
    }
    lastCall = now;
    
    if (hasTelegramHaptic()) {
      if (arg === undefined) { safeCall(()=>Telegram.WebApp.HapticFeedback.selectionChanged()); return true; }
      if (typeof arg === 'number') { safeCall(()=>Telegram.WebApp.HapticFeedback.impactOccurred(numToType(arg))); return true; }
      if (typeof arg === 'string') {
        const s = arg.toLowerCase();
        if (['light','medium','heavy'].includes(s)) { safeCall(()=>Telegram.WebApp.HapticFeedback.impactOccurred(s)); return true; }
        if (['success','error','warning'].includes(s)) { safeCall(()=>Telegram.WebApp.HapticFeedback.notificationOccurred(s)); return true; }
        if (s === 'selection') { safeCall(()=>Telegram.WebApp.HapticFeedback.selectionChanged()); return true; }
        safeCall(()=>Telegram.WebApp.HapticFeedback.impactOccurred('light')); return true;
      }
      safeCall(()=>Telegram.WebApp.HapticFeedback.impactOccurred('light'));
      return true;
    }
    
    if (navigator.vibrate) {
      if (arg === undefined) navigator.vibrate(20);
      else if (typeof arg === 'number') navigator.vibrate(Math.max(10, Math.min(200, arg)));
      else if (typeof arg === 'string') {
        const map = { light:20, medium:40, heavy:80, success:60, error:120, warning:60, selection:20 };
        navigator.vibrate(map[arg] || 20);
      } else navigator.vibrate(20);
      return true;
    }
    return false;
  };
  
  try { if (window.Telegram && Telegram.WebApp && typeof Telegram.WebApp.ready === 'function') Telegram.WebApp.ready(); } catch(e){}
  
  function unlockOnFirstGesture(){
    window.triggerVibration(10);
    document.removeEventListener('pointerdown', unlockOnFirstGesture, {passive:true});
    document.removeEventListener('touchstart', unlockOnFirstGesture, {passive:true});
    document.removeEventListener('click', unlockOnFirstGesture, {passive:true});
  }
  document.addEventListener('pointerdown', unlockOnFirstGesture, {passive:true});
  document.addEventListener('touchstart', unlockOnFirstGesture, {passive:true});
  document.addEventListener('click', unlockOnFirstGesture, {passive:true});
  
  function isNoSwipeVibrationPage() {
    
    const mainPage = document.querySelector('.main-page');
    if (mainPage && mainPage.style.display !== 'none') {
      return true;
    }
    
    
    const storagePage = document.getElementById('storage-page');
    if (storagePage && storagePage.style.display !== 'none') {
      return true;
    }
    
    return false;
  }
  
  function isButton(element) {
    if (!element) return false;
    
    if (element.tagName === 'BUTTON') return true;
    
    const buttonClasses = [
      'btn', 'button', 'add-to-cart-btn', 'filter-btn', 'career-button', 
      'quick-action', 'modal-btn', 'add-to-cart-btn-ios', 'shop-card-btn',
      'quantity-btn', 'cart-icon', 'bottom-nav-item', 'tab-item'
    ];
    
    for (const cls of buttonClasses) {
      if (element.classList.contains(cls)) return true;
    }
    
    const buttonParent = element.closest('button, .btn, .button, .add-to-cart-btn, .modal-btn');
    if (buttonParent) return true;
    
    if (element.hasAttribute('onclick')) return true;
    
    return false;
  }
  
  const originalTriggerVibration = window.triggerVibration;
  
  window.triggerVibration = function(arg) {
    
    if (isNoSwipeVibrationPage()) {
      
      const stack = new Error().stack;
      
      
      if (stack && (
          stack.includes('touchend') ||
          stack.includes('touchmove') || 
          stack.includes('handleSwipe') ||
          stack.includes('swipe') ||
          stack.includes('Swipe') ||
          (stack.includes('addEventListener') && stack.includes('touch'))
      )) {
        console.log('🔇 Блокируем вибрацию от свайпа');
        return false;
      }
    }
    
   
    return originalTriggerVibration(arg);
  };
  
  document.addEventListener('click', function(e){
    if (isButton(e.target)) {
      
      const temp = window.triggerVibration;
      window.triggerVibration = originalTriggerVibration;
      originalTriggerVibration('medium');
      window.triggerVibration = temp;
    }
  }, {passive:true});
  console.log('✅ ВИБРАЦИЯ НАСТРОЕНА: свайпы БЕЗ вибрации на главной/складе/каюте, кнопки с вибрацией везде');
})();
  
(function(){
  function relocateBadges(){
    
    const cardSelector = '#productsFeed .product-card, #productsFeed .shop-card, .storage-card, .product-card-ios, .shop-card';
    document.querySelectorAll(cardSelector).forEach(card => {
      
      const imgContainer = card.querySelector('.card-image, .product-image-container, div[style*="position: relative"], img') || card;
      if (!imgContainer) return;
      
      try {
        const cs = getComputedStyle(imgContainer);
        if (cs.position === 'static') imgContainer.style.position = 'relative';
      } catch(e){  }
      
      const badges = Array.from(card.querySelectorAll('.in-cart-badge, .cart-badge'));
      badges.forEach(badge => {
        
        if (!card.contains(badge)) return;
        
        if (badge.parentNode === imgContainer) return;
        
        try { imgContainer.appendChild(badge); } catch(e){  }
      });
    });
  }
  
  document.addEventListener('DOMContentLoaded', () => {
    relocateBadges();
    setTimeout(relocateBadges, 150);
    setTimeout(relocateBadges, 900);
    
    const observer = new MutationObserver(muts => {
      let added = false;
      for (const m of muts) {
        if (m.addedNodes && m.addedNodes.length) { added = true; break; }
      }
      if (added) relocateBadges();
    });
    observer.observe(document.body, { childList: true, subtree: true });
  });
  
  window.__relocateInCartBadges = relocateBadges;
})();
(function() {
    'use strict';
    
    
    const originalLoad = window.loadProductsData;
    
    if (originalLoad) {
        window.loadProductsData = async function(category, searchQuery) {
            const productsFeed = document.getElementById('productsFeed');
            if (productsFeed) {
                
                productsFeed.innerHTML = '';
            }
            
            
            return originalLoad(category, searchQuery);
        };
        
        console.log("✅ Загрузка товаров ускорена");
    }
    
})();
(function() {
    'use strict';
    
    let productsCache = null;
    let animationEnabled = true;
    
   
    const originalRenderProductsIOS = window.renderProductsIOS;
    
    window.renderProductsIOS = function(productsList) {
        console.log("🎨 Красивый рендер с iOS анимацией");
        
        const productsFeed = document.getElementById('productsFeed');
        if (!productsFeed) return;
        
        
        productsCache = productsList;
        
        
        productsFeed.innerHTML = '';
        
        if (!productsList || productsList.length === 0) {
            productsFeed.innerHTML = `
                <div style="grid-column:1/-1; text-align:center; padding:60px 20px; color:#8E8E93;">
                    <div style="font-size:48px; margin-bottom:16px; opacity:0.5;">🔍</div>
                    <h3>Товары не найдены</h3>
                    <p>Попробуйте изменить поиск или категорию</p>
                </div>
            `;
            return;
        }
        
        
        const gridContainer = document.createElement('div');
        gridContainer.style.cssText = `
            display: grid;
            grid-template-columns: repeat(2, 1fr);
            gap: 12px;
            padding: 16px;
            width: 100%;
        `;
        
        
        productsList.forEach((product, index) => {
            const cartItem = window.cart && window.cart.find(item => item.productId == product.id);
            const inCart = cartItem && cartItem.quantity > 0;
            
            const productCard = document.createElement('div');
            productCard.className = 'product-card-ios';
            productCard.style.cssText = `
                background: rgba(255,255,255,0.05);
                border: 0.5px solid rgba(255,255,255,0.2);
                border-radius: 14px;
                overflow: hidden;
                opacity: 0;
                transform: translateY(30px) scale(0.95);
                transition: all 0.6s cubic-bezier(0.25, 0.46, 0.45, 0.94) ${index * 50}ms;
            `;
            
            productCard.innerHTML = `
                <div style="position: relative;">
                    <img src="${product.image}" 
                         style="width: 100%; height: 140px; object-fit: cover; background: #1a1a1a;"
                         onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';">
                    <div style="display: none; width: 100%; height: 140px; background: #2a2a2a; align-items: center; justify-content: center; color: #666; font-size: 14px;">
                        📷 Нет фото
                    </div>
                    ${inCart ? 
                        `<div style="position: absolute; top: 8px; right: 8px; background: #d4af37; color: white; padding: 4px 8px; border-radius: 10px; font-size: 12px; font-weight: 500;">
                            ${cartItem.quantity} в складе
                        </div>` 
                     : ''}
                </div>
                <div style="padding: 12px;">
                    <div style="font-size: 15px; font-weight: 600; line-height: 1.3; margin-bottom: 6px; color: white; 
                               overflow: hidden; text-overflow: ellipsis; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical;">
                        ${product.title}
                    </div>
                    <div style="font-size: 17px; font-weight: 700; color: white; margin-bottom: 10px;">
                        ${(product.price || 0).toLocaleString()} ₽
                    </div>
                    <div style="display: flex; justify-content: space-between; align-items: center; font-size: 13px; color: #8E8E93; margin-bottom: 10px;">
                        <span>★ ${product.rating || 4.5}</span>
                        <span>${product.reviews || 0} отзывов</span>
                    </div>
                    <button class="add-to-cart-btn-ios ${inCart ? 'in-cart' : ''}" 
                            style="width: 100%; height: 32px; background: ${inCart ? '#d4af37' : '#007AFF'}; border: none; border-radius: 8px; color: white; font-weight: 600; font-size: 14px; transition: all 0.3s;"
                            onclick="addToCart(${product.id})">
                        ${inCart ? '✓ В складе' : 'В склад'}
                    </button>
                </div>
            `;
            
            gridContainer.appendChild(productCard);
            
            
            setTimeout(() => {
                productCard.style.opacity = '1';
                productCard.style.transform = 'translateY(0) scale(1)';
            }, 100 + (index * 50));
        });
        
        productsFeed.appendChild(gridContainer);
    };
    
    
    const originalLoadProductsData = window.loadProductsData;
    
    window.loadProductsData = async function(category = 'all', searchQuery = '') {
        console.log("⚡ Мгновенная загрузка с кэшированием");
        
        const productsFeed = document.getElementById('productsFeed');
        if (!productsFeed) return;
        
        
        if (productsCache && animationEnabled) {
            window.renderProductsIOS(productsCache);
        }
        
        
        if (originalLoadProductsData) {
            try {
                await originalLoadProductsData(category, searchQuery);
            } catch (e) {
                console.log("⚠️ Загрузка с бэкенда не удалась");
            }
        }
    };
    
    
    const originalShowProductsPage = window.showProductsPage;
    
    if (originalShowProductsPage) {
        window.showProductsPage = function() {
            console.log("🚀 Открытие каталога с анимацией");
            
            
            animationEnabled = false;
            
            const result = originalShowProductsPage.apply(this, arguments);
            
            
            setTimeout(() => {
                animationEnabled = true;
                if (productsCache) {
                    window.renderProductsIOS(productsCache);
                }
            }, 100);
            
            return result;
        };
    }
    
    
    const style = document.createElement('style');
    style.textContent = `
        
        .product-card-ios {
            transition: all 0.6s cubic-bezier(0.25, 0.46, 0.45, 0.94) !important;
            will-change: transform, opacity;
        }
        
       
        #productsFeed {
            -webkit-overflow-scrolling: touch !important;
            scroll-behavior: smooth !important;
        }
        
        
        .add-to-cart-btn-ios {
            transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1) !important;
        }
        
        .add-to-cart-btn-ios:active {
            transform: scale(0.95) !important;
        }
    `;
    document.head.appendChild(style);
    
    console.log("✅ iOS анимация товаров активирована");
    
})();
(function() {
    'use strict';
    
    console.log("🎨 Создаем поиск с эмодзи лупой...");
    
    function createEmojiSearch() {
        const catalogSearch = document.getElementById('searchInputProducts');
        if (!catalogSearch) return;
        
        const catalogSearchContainer = catalogSearch.parentElement;
        const originalId = catalogSearch.id;
        const originalPlaceholder = catalogSearch.placeholder;
        const originalOnInput = catalogSearch.oninput;
        
        
        catalogSearchContainer.innerHTML = `
            <div class="search-emoji-container" style="position: relative; width: 100%;">
                <span class="search-emoji" style="
                    position: absolute;
                    left: 16px;
                    top: 50%;
                    transform: translateY(-50%);
                    font-size: 20px;
                    z-index: 2;
                    pointer-events: none;
                ">🔍</span>
                <input 
                    type="search"
                    id="${originalId}"
                    placeholder="${originalPlaceholder}"
                    class="search-emoji-style"
                    style="
                        width: 100%;
                        height: 50px;
                        padding: 0 20px 0 50px;
                        background: #1c1c1e;
                        border: 2px solid rgba(255,255,255,0.2);
                        border-radius: 9999px; /* ← округлые углы, капсула */
                        color: #fff;
                        font-size: 17px;
                        font-weight: 400;
                        
                        
                        box-shadow: 
                            0 0 0 2px rgba(255,255,255,0.1),
                            0 4px 30px rgba(255,255,255,0.2),
                            inset 0 1px 0 rgba(255,255,255,0.15);
                        
                        
                        transition: all 0.4s cubic-bezier(0.25, 0.46, 0.45, 0.94);
                    "
                >
            </div>
        `;
        
        
        const newSearch = document.getElementById(originalId);
        if (originalOnInput) {
            newSearch.oninput = originalOnInput;
        }
        
        
        newSearch.addEventListener('focus', function() {
            this.style.borderColor = 'rgba(255,255,255,0.4)';
            this.style.boxShadow = 
                '0 0 0 3px rgba(255,255,255,0.2), ' +
                '0 6px 40px rgba(255,255,255,0.3), ' +
                'inset 0 2px 0 rgba(255,255,255,0.25)';
            this.style.transform = 'scale(1.03)';
            this.style.background = '#2c2c2e';
            
            
            const emoji = this.previousElementSibling;
            emoji.style.transform = 'translateY(-50%) scale(1.2)';
        });
        
        newSearch.addEventListener('blur', function() {
            this.style.borderColor = 'rgba(255,255,255,0.2)';
            this.style.boxShadow = 
                '0 0 0 2px rgba(255,255,255,0.1), ' +
                '0 4px 30px rgba(255,255,255,0.2), ' +
                'inset 0 1px 0 rgba(255,255,255,0.15)';
            this.style.transform = 'scale(1)';
            this.style.background = '#1c1c1e';
            
            
            const emoji = this.previousElementSibling;
            emoji.style.transform = 'translateY(-50%) scale(1)';
        });
        
        console.log("✅ Поиск с эмодзи лупой создан!");
    }
    
    
    const style = document.createElement('style');
    style.textContent = `
        
        .search-emoji-container {
            position: relative !important;
            width: 100% !important;
        }
        
        .search-emoji {
            position: absolute !important;
            left: 16px !important;
            top: 50% !important;
            transform: translateY(-50%) !important;
            font-size: 20px !important;
            z-index: 2 !important;
            pointer-events: none !important;
            transition: transform 0.3s ease !important;
            filter: brightness(1.2) !important;
        }
        
        #searchInputProducts,
        .search-emoji-style {
            width: 100% !important;
            height: 50px !important;
            padding: 0 20px 0 50px !important;
            background: #1c1c1e !important;
            border: 2px solid rgba(255,255,255,0.2) !important;
            border-radius: 9999px !important; /* ← сделал капсулу */
            color: #fff !important;
            font-size: 17px !important;
            box-shadow: 
                0 0 0 2px rgba(255,255,255,0.1),
                0 4px 30px rgba(255,255,255,0.2),
                inset 0 1px 0 rgba(255,255,255,0.15) !important;
            transition: all 0.4s cubic-bezier(0.25, 0.46, 0.45, 0.94) !important;
        }
        
        #searchInputProducts:focus,
        .search-emoji-style:focus {
            border-color: rgba(255,255,255,0.4) !important;
            box-shadow: 
                0 0 0 3px rgba(255,255,255,0.2),
                0 6px 40px rgba(255,255,255,0.3),
                inset 0 2px 0 rgba(255,255,255,0.25) !important;
            transform: scale(1.03) !important;
            background: #2c2c2e !important;
            outline: none !important;
        }
        
        #searchInputProducts::placeholder,
        .search-emoji-style::placeholder {
            color: rgba(255,255,255,0.6) !important;
        }
    `;
    document.head.appendChild(style);
    
    const originalShowProductsPage = window.showProductsPage;
    if (originalShowProductsPage) {
        window.showProductsPage = function() {
            const result = originalShowProductsPage.apply(this, arguments);
            setTimeout(createEmojiSearch, 400);
            return result;
        };
    }
    
    setTimeout(() => {
        const productsPage = document.getElementById('products-page');
        if (productsPage && productsPage.style.display === 'block') {
            createEmojiSearch();
        }
    }, 1000);
    
    console.log("✅ Поиск с эмодзи лупой и яркой подсветкой активирован");
    
})();
document.addEventListener("DOMContentLoaded", () => {
  const mainSearch = document.getElementById("searchContainer");
  if (!mainSearch) {
    console.warn("Элемент поиска не найден");
    return;
  }
  mainSearch.addEventListener("click", (e) => {
    e.preventDefault();
    try {
      console.log("🔼 Открытие каталога через поиск");
      if (typeof window.showProductsPage === "function") {
        
        window.showProductsPage();
        
        setTimeout(() => {
          const input = document.getElementById("searchInputProducts") 
                     || document.querySelector("#products-page input[type='search']");
          if (input) {
            input.focus();
            input.select?.(); 
          } else {
            console.warn("Поле поиска в каталоге не найдено");
          }
        }, 500);
      } else {
        console.warn("Функция showProductsPage не найдена");
      }
    } catch (err) {
      console.error("Ошибка при открытии каталога через поиск:", err);
    }
  });
});
// Обработчики свайпа для закрытия каталога отключены - каталог закрывается только через кнопку
// (function() {
//     'use strict';
//     
//     let startY = 0;
//     let currentY = 0;
//     let swipeEnabled = false;
//     
//     document.addEventListener('touchstart', function(e) {
//         
//         const productsPage = document.getElementById('products-page');
//         if (!productsPage || productsPage.style.display !== 'block') return;
//         
//         
//         if (productsPage.scrollTop > 10) return;
//         
//        
//         if (e.touches[0].clientY > 100) return;
//         
//         
//         const target = e.target;
//         if (target.closest('button, .product-card, .shop-card, .card, .filter-chip')) return;
//         
//         
//         swipeEnabled = true;
//         startY = e.touches[0].clientY;
//         currentY = startY;
//         
//     }, true);
//     
//     document.addEventListener('touchmove', function(e) {
//         if (!swipeEnabled) return;
//         
//         currentY = e.touches[0].clientY;
//         const deltaY = currentY - startY;
//         
//         
//         if (deltaY > 10) {
//             e.preventDefault();
//         }
//     }, { passive: false });
//     
//     document.addEventListener('touchend', function(e) {
//         if (!swipeEnabled) return;
//         
//         const deltaY = currentY - startY;
//         
//         if (deltaY > 80) {
//             
//             if (typeof hideProductsPage === 'function') {
//                 hideProductsPage();
//             }
//         }
//         
//         swipeEnabled = false;
//     }, true);
//     
// })();
(function(){
  
  const originalTriggerVibration = window.triggerVibration;
  
  window.triggerVibration = function(arg) {
    
    const mainPage = document.querySelector('.main-page');
    const storagePage = document.getElementById('storage-page');
    
    const isNoVibrationPage = 
      (mainPage && mainPage.style.display !== 'none') ||
      (storagePage && storagePage.style.display !== 'none');
    
    if (isNoVibrationPage) {
      
      return false;
    }
    
    
    if (originalTriggerVibration) {
      return originalTriggerVibration(arg);
    }
    
    return false;
  };
  console.log('✅ ВИБРАЦИЯ ОТКЛЮЧЕНА на главной и в складе/каюте');
})();
(function(){
  const originalTriggerVibration = window.triggerVibration;
  let blockNextVibration = false;
  
  
  document.addEventListener('touchstart', function(e) {
    const mainPage = document.querySelector('.main-page');
    if (mainPage && mainPage.style.display !== 'none') {
      
      blockNextVibration = true;
      
      
      setTimeout(() => {
        blockNextVibration = false;
      }, 500);
    }
  }, { passive: true });
  
  
  window.triggerVibration = function(arg) {
    
    if (blockNextVibration) {
      console.log('🔇 Блокируем вибрацию при открытии каюты свайпом');
      blockNextVibration = false; 
      return false;
    }
    
    
    return originalTriggerVibration(arg);
  };
  console.log('✅ Вибрация при открытии каюты свайпом отключена');
})();
document.addEventListener("DOMContentLoaded", () => {
  const storagePage = document.querySelector(".storage-page");
  if (!storagePage) return;
  const cartContainer = storagePage.querySelector(".cart-items");
  if (!cartContainer) return;
  
  async function deleteCartItem(card) {
    const productId = card.dataset.productId || card.getAttribute("data-product-id");
    if (!productId) return;
    try {
      
      await fetch(`/api/delete_item/${productId}`, { method: "DELETE" });
      
      if (window.cart && Array.isArray(window.cart)) {
        window.cart = window.cart.filter(i => String(i.productId) !== String(productId));
      }
      
      card.style.transition = "opacity 0.25s ease, transform 0.25s ease";
      card.style.opacity = "0";
      card.style.transform = "scale(0.97)";
      
      setTimeout(() => {
        const heightBefore = cartContainer.offsetHeight;
        card.remove();
        
        cartContainer.style.minHeight = heightBefore + "px";
        requestAnimationFrame(() => {
          cartContainer.style.minHeight = "";
        });
        
        const remaining = cartContainer.querySelectorAll(".cart-item");
        if (remaining.length === 0) {
          cartContainer.innerHTML = '<div class="empty-cart">Склад пуст</div>';
        }
        
        if (typeof updateStorageBadge === "function") updateStorageBadge();
        if (typeof updateCartIcon === "function") updateCartIcon();
      }, 250);
    } catch (error) {
      console.error("Ошибка при удалении товара:", error);
    }
  }
  
  storagePage.addEventListener("click", (e) => {
    const btn = e.target.closest(".delete-btn, .swipe-left-action");
    if (!btn) return;
    const card = btn.closest(".cart-item");
    if (!card) return;
    deleteCartItem(card);
  });
});
  
(function() {
    'use strict';
    
    console.log("🔄 Перехватываем renderStorageCart...");
    
    
    const originalRenderStorageCart = window.renderStorageCart;
    
    
    window.renderStorageCart = function() {
        console.log("🎯 Вызван renderStorageCart с ограничением");
        
        const container = document.getElementById('cart-items');
        if (!container) {
            if (originalRenderStorageCart) return originalRenderStorageCart();
            return;
        }
        container.innerHTML = '';
        if (!window.cart || window.cart.length === 0) {
            container.innerHTML = '<div class="empty-cart">Склад пуст</div>';
            return;
        }
        const grid = document.createElement('div');
        grid.className = 'storage-cards-grid';
        
        const totalItems = window.cart.length;
        const itemsToShow = totalItems > 2 ? window.cart.slice(0, 2) : window.cart;
        const hiddenItemsCount = totalItems - 2;
        console.log(`📦 Товаров в корзине: ${totalItems}, показываем: ${itemsToShow.length}, скрыто: ${hiddenItemsCount}`);
        
        itemsToShow.forEach(item => {
            const card = document.createElement('div');
            card.className = 'storage-card';
            card.dataset.productId = item.productId;
            
            const topRow = document.createElement('div');
            topRow.className = 'card-top';
            const imgWrap = document.createElement('div');
            imgWrap.className = 'storage-image';
            const img = document.createElement('img');
            img.src = item.image || '';
            img.alt = item.name || 'Товар';
            imgWrap.appendChild(img);
            topRow.appendChild(imgWrap);
            const info = document.createElement('div');
            info.className = 'info-block';
            
            const title = document.createElement('div');
            title.className = 'title';
            title.textContent = item.name || item.title || 'Без названия';
            
            const price = document.createElement('div');
            price.className = 'price';
            price.textContent = (item.price || 0).toLocaleString('ru-RU') + ' ₽';
            
            const desc = document.createElement('div');
            desc.className = 'desc';
            desc.textContent = item.description || '🔹 Пример описания — проверка вывода';
            info.appendChild(title);
            info.appendChild(price);
            info.appendChild(desc);
            topRow.appendChild(info);
            card.appendChild(topRow);
            
            const actions = document.createElement('div');
            actions.className = 'actions-row';
            actions.innerHTML = `
              <button class="icon-btn" title="Удалить">🗑</button>
              <button class="icon-btn" title="Поделиться">🔗</button>
              <div class="qty-control">
                <button class="qty-btn">−</button>
                <div class="qty-val">${item.quantity || 1}</div>
                <button class="qty-btn">+</button>
              </div>
              <button class="buy-btn">Купить</button>
            `;
            
            const removeBtn = actions.querySelector('.icon-btn[title="Удалить"]');
            if (removeBtn) removeBtn.onclick = (e) => {
              e.stopPropagation();
              if (typeof removeFromCart === 'function') removeFromCart(item.productId);
            };
            const minus = actions.querySelector('.qty-btn:first-child');
            const plus = actions.querySelector('.qty-btn:last-child');
            if (minus) minus.onclick = (e) => {
              e.stopPropagation();
              if (typeof changeQuantity === 'function') changeQuantity(item.productId, -1);
            };
            if (plus) plus.onclick = (e) => {
              e.stopPropagation();
              if (typeof changeQuantity === 'function') changeQuantity(item.productId, 1);
            };
            
            const buyBtn = actions.querySelector('.buy-btn');
            if (buyBtn) {
              buyBtn.onclick = (e) => {
                e.stopPropagation();
                
                if (typeof openStorageModal === 'function') {
                    openStorageModal(item.productId);
                } else if (typeof showStorageProductModal === 'function') {
                    showStorageProductModal(item.productId);
                } else if (typeof openCatalogProductModal === 'function') {
                    openCatalogProductModal(item.productId);
                }
              };
            }
            card.appendChild(actions);
            grid.appendChild(card);
        });
        container.appendChild(grid);
        
        if (hiddenItemsCount > 0) {
            console.log(`➕ Добавляем кнопку "Ещё" для ${hiddenItemsCount} товаров`);
            createShowMoreButton(container, hiddenItemsCount);
        }
        
        requestAnimationFrame(() => {
            const cards = container.querySelectorAll('.storage-card');
            cards.forEach((c, i) => {
                c.style.opacity = '0';
                c.style.transform = 'translateY(10px)';
                setTimeout(() => {
                    c.style.transition = 'opacity .35s ease, transform .35s cubic-bezier(.2,.8,.2,1)';
                    c.style.opacity = '1';
                    c.style.transform = '';
                }, 40 + i * 60);
            });
        });
        
        
        setTimeout(() => {
            attachStorageCardClickHandlers();
        }, 200);
    };
    
    function attachStorageCardClickHandlers() {
        const storageCards = document.querySelectorAll('.storage-card');
        
        storageCards.forEach(card => {
            
            card.removeEventListener('click', handleStorageCardClick);
            card.addEventListener('click', handleStorageCardClick);
        });
    }
    
    
    function handleStorageCardClick(e) {
        
        if (e.target.closest('button') || e.target.closest('.qty-control')) {
            return;
        }
        
        const card = e.currentTarget;
        const productId = card.dataset.productId;
        
        if (productId) {
            console.log("🎯 Открываем новую модалку склада для:", productId);
            
            if (typeof openStorageModal === 'function') {
                openStorageModal(productId);
            } else if (typeof showStorageProductModal === 'function') {
                showStorageProductModal(productId);
            } else if (typeof openCatalogProductModal === 'function') {
                openCatalogProductModal(productId);
            }
        }
    }
    
    function createShowMoreButton(container, hiddenItemsCount) {
        const oldBtn = document.getElementById('show-more-storage-btn');
        if (oldBtn) oldBtn.remove();
        
        const showMoreBtn = document.createElement('button');
        showMoreBtn.id = 'show-more-storage-btn';
        showMoreBtn.innerHTML = `
            <div style="
                background: rgba(255,255,255,0.08);
                border: 1px solid rgba(255,255,255,0.2);
                border-radius: 12px;
                padding: 16px;
                text-align: center;
                color: white;
                font-weight: 600;
                font-size: 16px;
                cursor: pointer;
                transition: all 0.3s ease;
                margin: 12px 0;
                width: 100%;
            ">
                  Ещё ${hiddenItemsCount} товаров
                <div style="font-size: 14px; color: #8E8E93; font-weight: normal; margin-top: 4px;">
                    Показать все товары в складе
                </div>
            </div>
        `;
        
        showMoreBtn.style.cssText = `
            width: 100%;
            border: none;
            background: none;
            cursor: pointer;
            transition: transform 0.2s ease;
        `;
        
        showMoreBtn.addEventListener('click', function() {
            console.log("🎯 Нажата кнопка 'Ещё'");
            showAllStorageItems();
            if (typeof triggerVibration === 'function') triggerVibration(30);
        });
        
        container.parentNode.insertBefore(showMoreBtn, container.nextSibling);
    }
    
    function showAllStorageItems() {
        console.log("📤 Показываем все товары в корзине");
        
        const container = document.getElementById('cart-items');
        if (!container || !window.cart || window.cart.length === 0) return;
        container.innerHTML = '';
        const grid = document.createElement('div');
        grid.className = 'storage-cards-grid';
        
        window.cart.forEach(item => {
            const card = document.createElement('div');
            card.className = 'storage-card';
            card.dataset.productId = item.productId;
           
            const topRow = document.createElement('div');
            topRow.className = 'card-top';
            const imgWrap = document.createElement('div');
            imgWrap.className = 'storage-image';
            const img = document.createElement('img');
            img.src = item.image || '';
            img.alt = item.name || 'Товар';
            imgWrap.appendChild(img);
            topRow.appendChild(imgWrap);
            const info = document.createElement('div');
            info.className = 'info-block';
            
            const title = document.createElement('div');
            title.className = 'title';
            title.textContent = item.name || item.title || 'Без названия';
            
            const price = document.createElement('div');
            price.className = 'price';
            price.textContent = (item.price || 0).toLocaleString('ru-RU') + ' ₽';
            
            const desc = document.createElement('div');
            desc.className = 'desc';
            desc.textContent = item.description || '🔹 Пример описания — проверка вывода';
            info.appendChild(title);
            info.appendChild(price);
            info.appendChild(desc);
            topRow.appendChild(info);
            card.appendChild(topRow);
            
            const actions = document.createElement('div');
            actions.className = 'actions-row';
            actions.innerHTML = `
              <button class="icon-btn" title="Удалить">🗑</button>
              <button class="icon-btn" title="Поделиться">🔗</button>
              <div class="qty-control">
                <button class="qty-btn">−</button>
                <div class="qty-val">${item.quantity || 1}</div>
                <button class="qty-btn">+</button>
              </div>
              <button class="buy-btn">Купить</button>
            `;
            
            const removeBtn = actions.querySelector('.icon-btn[title="Удалить"]');
            if (removeBtn) removeBtn.onclick = (e) => {
              e.stopPropagation();
              if (typeof removeFromCart === 'function') removeFromCart(item.productId);
            };
            const minus = actions.querySelector('.qty-btn:first-child');
            const plus = actions.querySelector('.qty-btn:last-child');
            if (minus) minus.onclick = (e) => {
              e.stopPropagation();
              if (typeof changeQuantity === 'function') changeQuantity(item.productId, -1);
            };
            if (plus) plus.onclick = (e) => {
              e.stopPropagation();
              if (typeof changeQuantity === 'function') changeQuantity(item.productId, 1);
            };
            
            const buyBtn = actions.querySelector('.buy-btn');
            if (buyBtn) {
              buyBtn.onclick = (e) => {
                e.stopPropagation();
                
                if (typeof openStorageModal === 'function') {
                    openStorageModal(item.productId);
                } else if (typeof showStorageProductModal === 'function') {
                    showStorageProductModal(item.productId);
                } else if (typeof openCatalogProductModal === 'function') {
                    openCatalogProductModal(item.productId);
                }
              };
            }
            card.appendChild(actions);
            grid.appendChild(card);
        });
        container.appendChild(grid);
        
        const oldBtn = document.getElementById('show-more-storage-btn');
        if (oldBtn) {
            oldBtn.innerHTML = `
                <div style="
                    background: rgba(255,255,255,0.05);
                    border: 1px solid rgba(255,255,255,0.1);
                    border-radius: 12px;
                    padding: 16px;
                    text-align: center;
                    color: #8E8E93;
                    font-weight: 600;
                    font-size: 16px;
                    cursor: pointer;
                    transition: all 0.3s ease;
                    margin: 12px 0;
                    width: 100%;
                ">
                    ▲ Свернуть
                    <div style="font-size: 14px; color: #8E8E93; font-weight: normal; margin-top: 4px;">
                        Скрыть часть товаров
                    </div>
                </div>
            `;
            
            oldBtn.onclick = function() {
                console.log("🎯 Нажата кнопка 'Свернуть'");
                window.renderStorageCart();
                if (typeof triggerVibration === 'function') triggerVibration(30);
            };
        }
        
        requestAnimationFrame(() => {
            const cards = container.querySelectorAll('.storage-card');
            cards.forEach((c, i) => {
                c.style.opacity = '0';
                c.style.transform = 'translateY(10px)';
                setTimeout(() => {
                    c.style.transition = 'opacity .35s ease, transform .35s cubic-bezier(.2,.8,.2,1)';
                    c.style.opacity = '1';
                    c.style.transform = '';
                }, 40 + i * 30);
            });
        });
        
        
        setTimeout(() => {
            attachStorageCardClickHandlers();
        }, 200);
    }
    
    const cartFunctions = ['addToCart', 'removeFromCart', 'changeQuantity'];
    cartFunctions.forEach(funcName => {
        if (window[funcName]) {
            const original = window[funcName];
            window[funcName] = function(...args) {
                const result = original.apply(this, args);
                setTimeout(() => {
                    if (window.renderStorageCart) window.renderStorageCart();
                }, 100);
                return result;
            };
        }
    });
    console.log("✅ renderStorageCart перехвачен с новыми модалками с магазином!");
})();
  
(function() {
    'use strict';
    
    
    const functionsToIntercept = [
        'addToCart',
        'removeFromCart', 
        'changeQuantity',
        'loadCartFromBackend',
        'updateStorageTotal'
    ];
    
    functionsToIntercept.forEach(funcName => {
        if (typeof window[funcName] === 'function') {
            const originalFunc = window[funcName];
            window[funcName] = function(...args) {
                const result = originalFunc.apply(this, args);
                
                
                setTimeout(() => {
                    if (typeof window.renderStorageCart === 'function') {
                        console.log(`🔄 Авто-обновление корзины после ${funcName}`);
                        window.renderStorageCart();
                    }
                }, 100);
                
                return result;
            };
        }
    });
    
    console.log("✅ Авто-обновление корзины активировано!");
    
})();
  
(function() {
    'use strict';
    
    function fixStorageCardsLayout() {
        const storageGrid = document.querySelector('.storage-cards-grid');
        const cartItems = document.getElementById('cart-items');
        const storagePage = document.querySelector('.storage-page');
        
        
        if (storageGrid) {
            storageGrid.style.paddingLeft = '0';
            storageGrid.style.paddingRight = '0';
            storageGrid.style.marginLeft = '0';
            storageGrid.style.marginRight = '0';
            storageGrid.style.width = '100%';
            storageGrid.style.boxSizing = 'border-box';
            
            storageGrid.style.gap = '12px';
        }
        
        if (cartItems) {
            cartItems.style.paddingLeft = '0';
            cartItems.style.paddingRight = '0';
            cartItems.style.marginLeft = '0';
            cartItems.style.marginRight = '0';
            cartItems.style.width = '100%';
        }
        
        if (storagePage) {
            storagePage.style.paddingLeft = '0';
            storagePage.style.paddingRight = '0';
            storagePage.style.marginLeft = '0';
            storagePage.style.marginRight = '0';
        }
        
        
        const storageCards = document.querySelectorAll('.storage-card');
        storageCards.forEach(card => {
            card.style.marginLeft = '0';
            card.style.marginRight = '0';
            card.style.width = '100%';
            card.style.boxSizing = 'border-box';
        });
        
        console.log("✅ Фикс отступов применен (gap сохранен)");
    }
    
    
    document.addEventListener('DOMContentLoaded', fixStorageCardsLayout);
    
    
    const originalRenderStorageCart = window.renderStorageCart;
    if (originalRenderStorageCart) {
        window.renderStorageCart = function() {
            const result = originalRenderStorageCart.apply(this, arguments);
            setTimeout(fixStorageCardsLayout, 100);
            return result;
        };
    }
    
    
    setInterval(fixStorageCardsLayout, 2000);
    
})();
  
function simpleStorageFix() {
    const style = document.createElement('style');
    style.textContent = `
        .storage-page {
            padding-top: 80px !important;
        }
        #storage-page {
            padding-top: 80px !important;
        }
    `;
    document.head.appendChild(style);
}
simpleStorageFix();
document.addEventListener("DOMContentLoaded", () => {
  
  const productsPage = document.querySelector('.products-page');
  if (productsPage) {
    productsPage.style.display = 'none';
    productsPage.style.opacity = '';
    productsPage.style.transform = '';
  }
  
  const cards = document.querySelectorAll('.product-card');
  cards.forEach(card => {
    card.style.opacity = '1';
    card.style.transform = 'none';
    card.style.animation = 'none';
    card.style.transition = 'none';
    card.style.visibility = 'visible';
    card.style.display = 'block';
  });
  
  const observer = new MutationObserver(() => {
    document.querySelectorAll('.product-card').forEach(card => {
      card.style.opacity = '1';
      card.style.transform = 'none';
      card.style.animation = 'none';
      card.style.transition = 'none';
      card.style.visibility = 'visible';
      card.style.display = 'block';
    });
  });
  observer.observe(document.body, { childList: true, subtree: true });
});
  function renderProducts(products = []) {
  const feed = document.getElementById('productsFeed');
  if (!feed) return;
  
  const existingCards = Array.from(feed.children);
  const newHTML = products.map(p => `
    <div class="product-card">
      <img src="${p.image || 'https://via.placeholder.com/300'}" alt="${p.title}" class="product-image">
      <div class="product-content">
        <div class="product-title">${p.title}</div>
        <div class="product-price">${p.price} ₽</div>
      </div>
    </div>`).join('');
  
  if (feed.dataset.lastRender === newHTML) return;
  
  const temp = document.createElement('div');
  temp.innerHTML = newHTML;
  const newCards = temp.children;
  requestAnimationFrame(() => {
    feed.replaceChildren(...newCards);
    feed.dataset.lastRender = newHTML;
    
    const cards = feed.querySelectorAll('.product-card');
    cards.forEach(card => {
      card.style.opacity = '1';
      card.style.visibility = 'visible';
      card.style.transform = 'none';
      card.style.animation = 'none';
      card.style.transition = 'none';
    });
  });
}
  
(function() {
    'use strict';
    
    console.log("🎨 Убираем чёрную полоску из каталога...");
    
    function removeBlackLine() {
        
        const filtersContainer = document.querySelector('.filters-compact');
        if (!filtersContainer) return;
        
        
        filtersContainer.style.background = 'transparent !important';
        filtersContainer.style.backgroundColor = 'transparent !important';
        filtersContainer.style.backgroundImage = 'none !important';
        filtersContainer.style.borderBottom = 'none !important';
        filtersContainer.style.border = 'none !important';
        
        
        filtersContainer.style.boxShadow = 'none !important';
        
        console.log("✅ Чёрная полоска убрана");
    }
    
    
    const fixStyles = `
        
        .filters-compact {
            background: transparent !important;
            background-color: transparent !important;
            backdrop-filter: none !important;
            border-bottom: none !important;
            border: none !important;
            box-shadow: none !important;
            padding: 12px 16px 8px 16px !important;
        }
        
        
        .filter-chip {
            background: rgba(255,255,255,0.1) !important;
            backdrop-filter: blur(20px) !important;
            border: 0.5px solid rgba(255,255,255,0.2) !important;
        }
        
        .filter-chip.active {
            background: #007AFF !important;
            border-color: #007AFF !important;
        }
        
       
        #products-page {
            padding-top: 0 !important;
        }
   `;
    
    const styleElement = document.createElement('style');
    styleElement.textContent = fixStyles;
    document.head.appendChild(styleElement);
    
   
    document.addEventListener('DOMContentLoaded', function() {
        setTimeout(removeBlackLine, 100);
    });
    
    
    const originalShowProductsPage = window.showProductsPage;
    if (originalShowProductsPage) {
        window.showProductsPage = function() {
            const result = originalShowProductsPage.apply(this, arguments);
            setTimeout(removeBlackLine, 200);
            return result;
        };
    }
    
    
    setInterval(removeBlackLine, 1000);
    
    console.log("✅ Скрипт удаления чёрной полоски активирован");
    
})();
  
(function() {
    'use strict';
    
    console.log("🎯 Активируем доработанное решение...");
    
    let currentPage = '';
    
    function manageSwipeClasses() {
        const newPage = getCurrentPage();
        
        
        if (currentPage !== newPage) {
            currentPage = newPage;
            const allowedPages = ['main', 'storage', 'career'];
            
            if (allowedPages.includes(newPage)) {
                
                document.body.classList.remove('no-swipe');
                console.log(`✅ ${newPage}: разрешаем свайпы навигации`);
                
                
                if (newPage === 'career') {
                    setTimeout(() => {
                        document.body.classList.remove('no-swipe');
                        console.log("🔄 Принудительно активируем свайпы в каюте");
                    }, 200);
                }
            } else {
                
                document.body.classList.add('no-swipe');
                console.log(`🚫 ${newPage}: запрещаем свайпы навигации`);
            }
        }
    }
    
    function getCurrentPage() {
        
        if (document.getElementById('products-page')?.style.display === 'block') return 'products';
        if (document.getElementById('shop1Page')?.style.display === 'block') return 'shop1';
        if (document.getElementById('shop2Page')?.style.display === 'block') return 'shop2';
        if (document.getElementById('shop3Page')?.style.display === 'block') return 'shop3';
        if (document.getElementById('shop4Page')?.style.display === 'block') return 'shop4';
        if (document.getElementById('storage-page')?.style.display === 'block') return 'storage';
        if (document.getElementById('career-page')?.style.display === 'block') return 'career';
        if (document.querySelector('.main-page')?.style.display === 'block') return 'main';
        
        
        const elements = [
            { id: 'products-page', page: 'products' },
            { id: 'storage-page', page: 'storage' },
            { id: 'career-page', page: 'career' },
            { selector: '.main-page', page: 'main' }
        ];
        
        for (let element of elements) {
            const el = element.id ? document.getElementById(element.id) : document.querySelector(element.selector);
            if (el && window.getComputedStyle(el).display !== 'none') {
                return element.page;
            }
        }
        
        return 'main';
    }
    
    
    function interceptAllNavigation() {
        const functions = [
            'showProductsPage', 'openShop1', 'openShop2', 'openShop3', 'openShop4',
            'showMainPage', 'showStoragePage', 'showCareerPage', 'hideProductsPage',
            'closeShop1', 'closeShop2', 'closeShop3', 'closeShop4'
        ];
        
        functions.forEach(funcName => {
            if (window[funcName]) {
                const original = window[funcName];
                window[funcName] = function(...args) {
                    console.log(`🔀 Вызвана ${funcName}`);
                    
                    
                    if (funcName.includes('ProductsPage') || funcName.includes('openShop')) {
                        document.body.classList.add('no-swipe');
                    }
                    
                    const result = original.apply(this, args);
                    
                    
                    setTimeout(manageSwipeClasses, 10);
                    setTimeout(manageSwipeClasses, 50);
                    setTimeout(manageSwipeClasses, 100);
                    setTimeout(manageSwipeClasses, 200);
                    setTimeout(manageSwipeClasses, 500); 
                    
                    return result;
                };
            }
        });
    }
    
    
    function addCareerSwipeFix() {
        
        document.addEventListener('touchstart', function() {
            if (getCurrentPage() === 'career') {
                setTimeout(() => {
                    document.body.classList.remove('no-swipe');
                }, 10);
            }
        }, { passive: true });
        
        
        document.addEventListener('scroll', function() {
            if (getCurrentPage() === 'career') {
                document.body.classList.remove('no-swipe');
            }
        }, { passive: true });
    }
    
    
    function init() {
        console.log("🚀 Запускаем доработанное управление no-swipe...");
        
        interceptAllNavigation();
        addCareerSwipeFix();
        manageSwipeClasses(); 
        
        
        setInterval(manageSwipeClasses, 800);
        
        
        const observer = new MutationObserver(function(mutations) {
            let shouldUpdate = false;
            mutations.forEach(function(mutation) {
                if (mutation.type === 'attributes' && mutation.attributeName === 'style') {
                    shouldUpdate = true;
                }
                if (mutation.type === 'childList') {
                    
                    mutation.addedNodes.forEach(node => {
                        if (node.nodeType === 1 && (
                            node.id?.includes('page') || 
                            node.className?.includes('page')
                        )) {
                            shouldUpdate = true;
                        }
                    });
                }
            });
            if (shouldUpdate) {
                setTimeout(manageSwipeClasses, 50);
                setTimeout(manageSwipeClasses, 150); 
            }
        });
        
        observer.observe(document.body, {
            attributes: true,
            attributeFilter: ['style'],
            childList: true,
            subtree: true
        });
        
        console.log("✅ Доработанная система активирована!");
        console.log("🔧 Исправления: свайпы в каюте + блокировка в магазинах");
    }
    
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
(function() {
    'use strict';
    
    console.log("🎯 Исправляем мгновенное закрытие модалки...");
    
    let modalJustOpened = false;
    
    
    function openUnifiedStorageModal(productId) {
        console.log("🔄 Открытие унифицированной модалки для склада:", productId);
        
        const product = window.cart.find(item => item.productId == productId);
        if (!product) {
            console.log("❌ Товар не найден в корзине");
            return;
        }
        
        
        let shopName = product.shop;
        if (!shopName) {
            const allProducts = window.productsData || window.allProductsData || [];
            const productFromCatalog = allProducts.find(p => p.id == productId);
            shopName = productFromCatalog?.shop || 'FOLLEN & SHAID';
        }
        
        const shopId = getShopIdByName(shopName);
        const shopColor = getShopColor(shopName);
        
        console.log("🏪 Магазин товара:", shopName, "ID:", shopId);
        
       
        removeOldStorageModals();
        
        
        createCustomStorageModal(product, shopName, shopId, shopColor);
        
        
        modalJustOpened = true;
        setTimeout(() => {
            modalJustOpened = false;
        }, 300); 
        
        if (typeof triggerVibration === 'function') {
            triggerVibration(50);
        }
    }
    
   
    function createCustomStorageModal(product, shopName, shopId, shopColor) {
        const modal = document.createElement('div');
        modal.id = 'unifiedStorageModal';
        modal.className = 'ios-modal storage-modal';
        modal.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(0,0,0,0.9);
            z-index: 10000;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 20px;
            opacity: 0;
            animation: fadeIn 0.3s ease forwards;
        `;
        
        modal.innerHTML = `
            <div class="modal-content" style="
                background: #000000;
                width: 100%;
                max-width: 400px;
                max-height: 80vh;
                border-radius: 20px;
                border: 1px solid rgba(255,255,255,0.2);
                overflow: hidden;
                position: relative;
                transform: scale(0.9);
                animation: scaleIn 0.3s ease forwards;
            ">
                <div class="modal-scrollable" style="max-height: 70vh; overflow-y: auto;">
                    <div class="product-modal-content" style="padding: 0;">
                        <!-- Галерея товара -->
                        <div class="product-gallery" style="position: relative;">
                            <img src="${product.image || ''}" 
                                 class="product-main-image" 
                                 style="width: 100%; height: 250px; object-fit: cover; background: #1a1a1a; display: block;"
                                 onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';">
                            <div style="display: none; width: 100%; height: 250px; background: #2a2a2a; align-items: center; justify-content: center; color: #666; font-size: 14px; flex-direction: column;">
                                <div style="font-size: 48px; margin-bottom: 8px;">📷</div>
                                Нет фото
                            </div>
                            <div class="image-dots" style="position: absolute; bottom: 12px; left: 50%; transform: translateX(-50%); display: flex; gap: 6px;">
                                <div class="image-dot active" style="width: 6px; height: 6px; background: white; border-radius: 50%;"></div>
                                <div class="image-dot" style="width: 6px; height: 6px; background: rgba(255,255,255,0.4); border-radius: 50%;"></div>
                                <div class="image-dot" style="width: 6px; height: 6px; background: rgba(255,255,255,0.4); border-radius: 50%;"></div>
                            </div>
                        </div>
                        
                       
                        <div class="product-info" style="padding: 20px; background: #000000;">
                            <h2 style="font-size: 22px; font-weight: 700; margin-bottom: 8px; color: white; line-height: 1.3;">
                                ${product.title || product.name || 'Товар'}
                            </h2>
                            <div class="product-price-large" style="font-size: 24px; font-weight: 700; margin-bottom: 12px; color: #d4af37;">
                                ${(product.price || 0).toLocaleString()} ₽
                            </div>
                            <div style="background: #d4af37; color: black; padding: 6px 12px; border-radius: 8px; font-size: 14px; font-weight: 600; display: inline-block; margin-bottom: 12px;">
                                ✓ В складе (${product.quantity || 1} шт)
                            </div>
                            <p class="product-description" style="color: #8E8E93; line-height: 1.4; margin-bottom: 0; font-size: 15px;">
                                ${product.description || 'Описание отсутствует'}
                            </p>
                        </div>
                        
                        
                        <div class="store-preview-clickable" 
                             onclick="goToShopFromUnifiedStorage('${shopId}', '${shopName}')"
                             style="background: rgba(255,255,255,0.05); margin: 0 20px 20px; border-radius: 12px; padding: 12px; border: 1px solid rgba(255,255,255,0.1); cursor: pointer; transition: all 0.2s;">
                            <div class="store-header" style="display: flex; align-items: center; gap: 12px;">
                                <div class="store-avatar" style="width: 40px; height: 40px; border-radius: 10px; background: ${shopColor}; display: flex; align-items: center; justify-content: center; font-weight: 600; color: white; font-size: 16px;">
                                    ${shopName.charAt(0)}
                                </div>
                                <div class="store-info" style="flex: 1;">
                                    <h4 style="font-size: 15px; font-weight: 600; margin-bottom: 2px; color: white;">${shopName}</h4>
                                    <div class="store-rating" style="font-size: 13px; color: #8E8E93;">★ 4.8 (124 отзыва)</div>
                                </div>
                                <div style="color: #8E8E93; font-size: 14px;">
                                    →
                                </div>
                            </div>
                        </div>
                        
                        
                        <div class="modal-actions" style="display: flex; flex-direction: column; gap: 8px; padding: 0 20px 20px;">
                            <button class="modal-btn btn-primary" onclick="buyFromUnifiedStorage(${product.productId})" 
                                    style="height: 44px; background: #007AFF; border: none; border-radius: 12px; color: white; font-weight: 600; font-size: 16px; cursor: pointer; transition: all 0.2s;">
                                🛒 Купить сейчас
                            </button>
                            
                            <button class="modal-btn btn-secondary" onclick="quickOrderFromUnifiedStorage(${product.productId})" 
                                    style="height: 44px; background: rgba(255,255,255,0.1); border: none; border-radius: 12px; color: white; font-weight: 600; font-size: 16px; cursor: pointer; transition: all 0.2s;">
                                ⚡️ Быстрый заказ
                            </button>
                            
                            <button class="modal-btn btn-outline" onclick="removeFromUnifiedStorage(${product.productId})" 
                                    style="height: 44px; background: transparent; border: 1px solid rgba(255,255,255,0.2); border-radius: 12px; color: white; font-weight: 600; font-size: 16px; cursor: pointer; transition: all 0.2s;">
                                🗑 Удалить из склада
                            </button>
                            
                            <button class="modal-btn btn-outline" onclick="closeUnifiedStorageModal()" 
                                    style="height: 44px; background: transparent; border: 1px solid rgba(255,255,255,0.2); border-radius: 12px; color: white; font-weight: 600; font-size: 16px; cursor: pointer; transition: all 0.2s; margin-top: 10px;">
                                ✕ Закрыть
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `;
        
        document.body.appendChild(modal);
        document.body.style.overflow = 'hidden';
        
        
        modal.addEventListener('click', function(e) {
            
            if (modalJustOpened) {
                console.log("🛡 Защита: модалка только что открылась, игнорируем клик");
                return;
            }
            
            
            if (e.target === this) {
                console.log("🎯 Закрытие модалки по клику на фон");
                closeUnifiedStorageModal();
            }
        });
        
        
        const style = document.createElement('style');
        style.textContent = `
            @keyframes fadeIn {
                from { opacity: 0; }
                to { opacity: 1; }
            }
            
            @keyframes scaleIn {
                from { transform: scale(0.9); opacity: 0; }
                to { transform: scale(1); opacity: 1; }
            }
            
            .store-preview-clickable:hover {
                background: rgba(255,255,255,0.08) !important;
                transform: scale(0.99);
            }
            
            .store-preview-clickable:active {
                background: rgba(255,255,255,0.1) !important;
                transform: scale(0.98);
            }
            
            
            .modal-content {
                pointer-events: auto;
            }
            
            
            #unifiedStorageModal {
                pointer-events: auto;
            }
            
            #unifiedStorageModal > * {
                pointer-events: none;
            }
            
            #unifiedStorageModal .modal-content {
                pointer-events: auto;
            }
        `;
        document.head.appendChild(style);
        
        console.log("✅ Унифицированная модалка создана с защитой от мгновенного закрытия");
    }
    
    
    function goToShopFromUnifiedStorage(shopId, shopName) {
        console.log("🏪 Переход в магазин:", shopName, "ID:", shopId);
        
        closeUnifiedStorageModal();
        
        setTimeout(() => {
            if (typeof openShop === 'function') {
                openShop(shopId);
            } else if (window[`openShop${shopId.replace('shop', '')}`]) {
                window[`openShop${shopId.replace('shop', '')}`]();
            } else {
                showToast('🏪 Переход в магазин: ' + shopName);
            }
        }, 300);
        
        if (typeof triggerVibration === 'function') {
            triggerVibration(30);
        }
    }
    
    
    function buyFromUnifiedStorage(productId) {
        const product = window.cart.find(item => item.productId == productId);
        if (product) {
            showToast('Покупка: ' + (product.title || product.name));
            if (typeof checkout === 'function') {
                checkout();
            }
        }
        closeUnifiedStorageModal();
    }
    
    function quickOrderFromUnifiedStorage(productId) {
        const product = window.cart.find(item => item.productId == productId);
        if (product) {
            showToast('⚡️ Быстрый заказ: ' + (product.title || product.name));
            if (typeof checkout === 'function') {
                checkout();
            }
        }
        closeUnifiedStorageModal();
    }
    
    function removeFromUnifiedStorage(productId) {
        if (typeof removeFromCart === 'function') {
            removeFromCart(productId);
            showToast('🗑 Товар удален из склада');
        }
        closeUnifiedStorageModal();
    }
    
    function closeUnifiedStorageModal() {
        const modal = document.getElementById('unifiedStorageModal');
        if (modal) {
            
            modal.style.animation = 'fadeIn 0.2s ease reverse forwards';
            const content = modal.querySelector('.modal-content');
            if (content) {
                content.style.animation = 'scaleIn 0.2s ease reverse forwards';
            }
            
            setTimeout(() => {
                modal.remove();
                document.body.style.overflow = '';
                modalJustOpened = false; 
            }, 200);
        }
    }
    
   
    function removeOldStorageModals() {
        const oldModals = [
            'storageModal',
            'storageProductModal', 
            'simpleStorageModal',
            'unifiedStorageModal'
        ];
        
        oldModals.forEach(modalId => {
            const modal = document.getElementById(modalId);
            if (modal) modal.remove();
        });
    }
    
    function getShopIdByName(shopName) {
        const shopMapping = {
            'FOLLEN & SHAID': 'shop1',
            'STREET WEAR STORE': 'shop2', 
            'PREMIUM BRAND': 'shop3',
            'SPORTS GEAR': 'shop4'
        };
        return shopMapping[shopName] || 'shop1';
    }
    
    function getShopColor(shopName) {
        const colors = {
            'FOLLEN & SHAID': '#007AFF',
            'STREET WEAR STORE': '#FF3B30', 
            'PREMIUM BRAND': '#5856D6',
            'SPORTS GEAR': '#34C759'
        };
        return colors[shopName] || '#8E8E93';
    }
    
    function showToast(message) {
        if (typeof window.showToast === 'function') {
            window.showToast(message);
        } else {
            console.log('Toast:', message);
        }
    }
    
    
    function interceptStorageModalCalls() {
        console.log("🔧 Перехватываем вызовы модалок в складе...");
        
        
        document.addEventListener('click', function(e) {
            const storageCard = e.target.closest('.storage-card');
            if (!storageCard) return;
            
            
            if (!e.target.closest('.actions-row') && !e.target.closest('button')) {
                e.preventDefault();
                
                const productId = storageCard.dataset.productId;
                if (productId) {
                    console.log("🎯 Открываем унифицированную модалку для склада:", productId);
                    openUnifiedStorageModal(productId);
                }
            }
        });
        
        
        if (typeof window.openStorageModal === 'function') {
            const originalOpenStorage = window.openStorageModal;
            window.openStorageModal = function(productId) {
                console.log("🔀 Перехвачен openStorageModal, перенаправляем в унифицированную");
                openUnifiedStorageModal(productId);
            };
        }
        
        if (typeof window.showStorageProductModal === 'function') {
            const originalShowStorage = window.showStorageProductModal;
            window.showStorageProductModal = function(productId) {
                console.log("🔀 Перехвачен showStorageProductModal, перенаправляем в унифицированную");
                openUnifiedStorageModal(productId);
            };
        }
    }
    
    
    window.openUnifiedStorageModal = openUnifiedStorageModal;
    window.closeUnifiedStorageModal = closeUnifiedStorageModal;
    window.buyFromUnifiedStorage = buyFromUnifiedStorage;
    window.quickOrderFromUnifiedStorage = quickOrderFromUnifiedStorage;
    window.removeFromUnifiedStorage = removeFromUnifiedStorage;
    window.goToShopFromUnifiedStorage = goToShopFromUnifiedStorage;
    
    
    document.addEventListener('DOMContentLoaded', function() {
        console.log("🚀 Инициализация исправленных модалок склада...");
        
        setTimeout(() => {
            interceptStorageModalCalls();
        }, 1000);
    });
    
    console.log("✅ Исправленные модалки склада загружены (без мгновенного закрытия)!");
    
})();
(function() {
    'use strict';
    
    console.log("🎯 Карточки видны но не поверх главной...");
    
    
    const style = document.createElement('style');
    style.textContent = `
        .storage-card,
        .cart-item {
            z-index: 1 !important;
            position: relative;
        }
        
        #storage-page,
        .storage-page {
            z-index: 1 !important;
        }
        
        .main-page {
            z-index: 2 !important;
        }
    `;
    document.head.appendChild(style);
    
    console.log("✅ Карточки видны но не поверх главной!");
    
})();
(function() {
    'use strict';
    
    console.log("🎯 Кроссплатформенное название первого магазина...");
    
    function makeFirstShopTitleCrossPlatform() {
        const shop1Header = document.querySelector('#shop1Header, [id*="shop1"] .header');
        
        if (shop1Header) {
            const titleElement = shop1Header.querySelector('.shop-title, .header-title, h1, [class*="title"], [class*="name"]');
            
            if (titleElement) {
                
                titleElement.style.cssText = `
                    position: absolute !important;
                    bottom: 12px !important;
                    left: 50% !important;
                    transform: translateX(-50%) !important;
                    font-size: 24px !important;
                    font-weight: 700 !important;
                    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif !important;
                    color: white !important;
                    text-align: center !important;
                    margin: 0 !important;
                    padding: 0 !important;
                    width: auto !important;
                    line-height: 1.2 !important;
                    text-shadow: 0 1px 2px rgba(0,0,0,0.5) !important;
                    -webkit-font-smoothing: antialiased !important;
                    -moz-osx-font-smoothing: grayscale !important;
                `;
                
                console.log("✅ Название первого магазина оптимизировано для iOS и Android");
            }
        }
    }
    
    
    const style = document.createElement('style');
    style.textContent = `
        /* Кроссплатформенные стили для заголовков магазинов */
        .shop-title, .header-title, [class*="title"] {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif !important;
            -webkit-font-smoothing: antialiased !important;
            -moz-osx-font-smoothing: grayscale !important;
            text-rendering: optimizeLegibility !important;
        }
        
        /* Для Android */
        @media screen and (-webkit-min-device-pixel-ratio: 0) {
            .shop-title, .header-title, [class*="title"] {
                font-weight: 600 !important;
            }
        }
    `;
    document.head.appendChild(style);
    
    document.addEventListener('DOMContentLoaded', function() {
        setTimeout(makeFirstShopTitleCrossPlatform, 100);
    });
    
    const originalOpenShop1 = window.openShop1;
    if (originalOpenShop1) {
        window.openShop1 = function() {
            const result = originalOpenShop1.apply(this, arguments);
            setTimeout(makeFirstShopTitleCrossPlatform, 200);
            return result;
        };
    }
    
    setInterval(makeFirstShopTitleCrossPlatform, 1000);
    
    console.log("✅ Название первого магазина теперь одинаково на iOS и Android!");
    
})();
(function() {
    'use strict';
    
    console.log("🎯 Мгновенное обновление кнопки и бейджа после нажатия...");
    
    
    document.addEventListener('click', function(e) {
        const button = e.target.closest('.add-to-cart-btn-ios, .shop-card-btn, [onclick*="addToCart"]');
        
        if (button && button.getAttribute('onclick')?.includes('addToCart')) {
            // Получаем productId из onclick
            const match = button.getAttribute('onclick').match(/addToCart\((\d+)\)/);
            if (match) {
                const productId = match[1];
                const productCard = button.closest('.product-card-ios, .shop-card');
                
                
                button.textContent = '✓ В складе';
                button.style.background = '#d4af37';
                button.classList.add('in-cart');
                
                
                addCartBadgeToProduct(productCard, productId);
                
                console.log("✅ Кнопка и бейдж мгновенно обновлены для productId:", productId);
            }
        }
    }, true);
    
    
    function addCartBadgeToProduct(productCard, productId) {
        if (!productCard) return;
        
        
        const imageContainer = productCard.querySelector('.product-image-container, [style*="position: relative"], img').parentElement || productCard;
        
        
        let existingBadge = productCard.querySelector('.cart-badge, .in-cart-badge');
        
        if (!existingBadge) {
            
            existingBadge = document.createElement('div');
            existingBadge.className = 'cart-badge';
            existingBadge.style.cssText = `
                position: absolute;
                top: 8px;
                right: 8px;
                background: #d4af37;
                color: white;
                padding: 4px 8px;
                border-radius: 10px;
                font-size: 12px;
                font-weight: 500;
                z-index: 10;
            `;
            existingBadge.textContent = '1 в складе';
            
            
            if (imageContainer.style.position !== 'relative') {
                imageContainer.style.position = 'relative';
            }
            imageContainer.appendChild(existingBadge);
        } else {
            
            existingBadge.textContent = '1 в складе';
        }
    }
    
    console.log("✅ Кнопки и бейджи теперь мгновенно обновляются при нажатии!");
    
})();
(function() {
    'use strict';
    
    console.log("🎯 Убираем серый фон при свайпе...");
    
    
    const style = document.createElement('style');
    style.textContent = `
        
        body::before,
        body::after,
        .main-page::before,
        .main-page::after,
        .storage-page::before,
        .storage-page::after,
        .career-page::before,
        .career-page::after,
        *::before,
        *::after {
            background: #000000 !important;
            background-color: #000000 !important;
        }
        
        
        body {
            background: #000000 !important;
            background-color: #000000 !important;
        }
        
        
        * {
            -webkit-tap-highlight-color: rgba(0, 0, 0, 0) !important;
            tap-highlight-color: rgba(0, 0, 0, 0) !important;
        }
        
        
        [class*="page"] {
            background: #000000 !important;
        }
    `;
    document.head.appendChild(style);
    
    console.log("✅ Серый фон при свайпе заменен на черный!");
    
})();
(function() {
    'use strict';
    
    console.log("🎯 Включаем скролл на странице отзывов...");
    
    function enableReviewsScroll() {
        const reviewsPage = document.getElementById('reviews-page') || document.querySelector('.reviews-page');
        
        if (reviewsPage) {
            
            reviewsPage.style.overflowY = 'auto';
            reviewsPage.style.overflowX = 'hidden';
            reviewsPage.style.webkitOverflowScrolling = 'touch';
            reviewsPage.style.height = '100vh';
            
            console.log("✅ Скролл на странице отзывов включен");
        }
    }
    
    
    document.addEventListener('DOMContentLoaded', function() {
        setTimeout(enableReviewsScroll, 100);
    });
    
   
    const originalShowReviewsPage = window.showReviewsPage;
    if (originalShowReviewsPage) {
        window.showReviewsPage = function() {
            const result = originalShowReviewsPage.apply(this, arguments);
            setTimeout(enableReviewsScroll, 200);
            return result;
        };
    }
    
    
    setInterval(enableReviewsScroll, 1000);
    
    console.log("✅ Теперь можно скролить страницу отзывов!");
    
})();
(function() {
    'use strict';
    
    console.log("🎯 Добавляем отступ для нижней навигации в отзывах...");
    
    function addBottomPaddingToReviews() {
        const reviewsPage = document.getElementById('reviews-page') || document.querySelector('.reviews-page');
        
        if (reviewsPage) {
            
            reviewsPage.style.paddingBottom = '80px';
            reviewsPage.style.boxSizing = 'border-box';
            
            console.log("✅ Отступ для нижней навигации добавлен");
        }
    }
    
    
    document.addEventListener('DOMContentLoaded', function() {
        setTimeout(addBottomPaddingToReviews, 100);
    });
    
    
    const originalShowReviewsPage = window.showReviewsPage;
    if (originalShowReviewsPage) {
        window.showReviewsPage = function() {
            const result = originalShowReviewsPage.apply(this, arguments);
            setTimeout(addBottomPaddingToReviews, 200);
            return result;
        };
    }
    
    
    setInterval(addBottomPaddingToReviews, 1000);
    
    console.log("✅ Теперь можно листать все отзывы полностью!");
    
})();
(function() {
    'use strict';
    
    console.log("🎯 Убираем текст загрузки и показываем товары сразу...");
    
    
    const originalLoadProductsData = window.loadProductsData;
    
    if (originalLoadProductsData) {
        window.loadProductsData = async function(category = 'all', searchQuery = '') {
            console.log("⚡️ Мгновенная загрузка товаров без текста загрузки");
            
            const productsFeed = document.getElementById('productsFeed');
            if (!productsFeed) return;
            
            
            productsFeed.innerHTML = '';
            
            try {
                let productsToShow = [];
                
                
                try {
                    const response = await fetch(`${window.BACKEND_URL}/products`);
                    if (response.ok) {
                        productsToShow = await response.json();
                    } else {
                        throw new Error("Backend not available");
                    }
                } catch (error) {
                    
                    productsToShow = window.allProductsData || [];
                }
                
                
                let filteredProducts = [...productsToShow];
                
                if (category !== 'all') {
                    filteredProducts = filteredProducts.filter(product => product.category === category);
                }
                
                if (searchQuery) {
                    const query = searchQuery.toLowerCase().trim();
                    filteredProducts = filteredProducts.filter(product =>
                        product.title.toLowerCase().includes(query) ||
                        (product.description && product.description.toLowerCase().includes(query))
                    );
                }
                
                
                if (typeof window.renderProductsIOS === 'function') {
                    window.renderProductsIOS(filteredProducts);
                }
                
            } catch (error) {
                console.error("❌ Error loading products:", error);
                
                if (typeof window.renderProductsIOS === 'function') {
                    window.renderProductsIOS([]);
                }
            }
        };
    }
    
    
    const originalRenderProductsIOS = window.renderProductsIOS;
    
    if (originalRenderProductsIOS) {
        window.renderProductsIOS = function(productsList) {
            console.log("🎨 Мгновенный рендер товаров");
            
            const productsFeed = document.getElementById('productsFeed');
            if (!productsFeed) return;
            
            
            window.productsCache = productsList;
            
            
            productsFeed.innerHTML = '';
            
            if (!productsList || productsList.length === 0) {
                
                productsFeed.innerHTML = `
                    <div style="grid-column:1/-1; text-align:center; padding:60px 20px; color:#8E8E93;">
                        <div style="font-size:48px; margin-bottom:16px; opacity:0.5;">🔍</div>
                        <h3>Товары не найдены</h3>
                        <p>Попробуйте изменить поиск или категорию</p>
                    </div>
                `;
                return;
            }
            
            
            const gridContainer = document.createElement('div');
            gridContainer.style.cssText = `
                display: grid;
                grid-template-columns: repeat(2, 1fr);
                gap: 12px;
                padding: 16px;
                width: 100%;
            `;
            
            
            productsList.forEach((product, index) => {
                const cartItem = window.cart && window.cart.find(item => item.productId == product.id);
                const inCart = cartItem && cartItem.quantity > 0;
                
                const productCard = document.createElement('div');
                productCard.className = 'product-card-ios';
                productCard.style.cssText = `
                    background: rgba(255,255,255,0.05);
                    border: 0.5px solid rgba(255,255,255,0.2);
                    border-radius: 14px;
                    overflow: hidden;
                    opacity: 1; /* СРАЗУ ВИДИМ */
                    transform: none; /* БЕЗ АНИМАЦИИ */
                    display: flex;
                    flex-direction: column;
                `;
                
                productCard.innerHTML = `
                    <div style="position: relative;">
                        <img src="${product.image}" 
                             style="width: 100%; height: 140px; object-fit: cover; background: #1a1a1a;"
                             onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';">
                        <div style="display: none; width: 100%; height: 140px; background: #2a2a2a; align-items: center; justify-content: center; color: #666; font-size: 14px;">
                            📷 Нет фото
                        </div>
                        ${inCart ? 
                            `<div style="position: absolute; top: 8px; right: 8px; background: #d4af37; color: white; padding: 4px 8px; border-radius: 10px; font-size: 12px; font-weight: 500;">
                                ${cartItem.quantity} в складе
                            </div>` 
                         : ''}
                    </div>
                    <div style="padding: 12px; flex: 1; display: flex; flex-direction: column;">
                        <div style="font-size: 15px; font-weight: 600; line-height: 1.3; margin-bottom: 6px; color: white; 
                                   overflow: hidden; text-overflow: ellipsis; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical;">
                            ${product.title}
                        </div>
                        <div style="font-size: 17px; font-weight: 700; color: white; margin-bottom: 10px;">
                            ${(product.price || 0).toLocaleString()} ₽
                        </div>
                        <div style="display: flex; justify-content: space-between; align-items: center; font-size: 13px; color: #8E8E93; margin-bottom: 10px;">
                            <span>★ ${product.rating || 4.5}</span>
                            <span>${product.reviews || 0} отзывов</span>
                        </div>
                        <button class="add-to-cart-btn-ios ${inCart ? 'in-cart' : ''}" 
                                style="width: 100%; height: 32px; background: ${inCart ? '#d4af37' : '#007AFF'}; border: none; border-radius: 8px; color: white; font-weight: 600; font-size: 14px; transition: all 0.3s; margin-top: auto;"
                                onclick="addToCart(${product.id})">
                            ${inCart ? '✓ В складе' : 'В склад'}
                        </button>
                    </div>
                `;
                
                gridContainer.appendChild(productCard);
            });
            
            productsFeed.appendChild(gridContainer);
        };
    }
    
    
    const originalShowProductsPage = window.showProductsPage;
    
    if (originalShowProductsPage) {
        window.showProductsPage = function() {
            console.log("🚀 Мгновенное открытие каталога");
            
            const result = originalShowProductsPage.apply(this, arguments);
            
            
            setTimeout(() => {
                if (typeof window.loadProductsData === 'function') {
                    window.loadProductsData('all', '');
                }
            }, 10);
            
            return result;
        };
    }
    
    
    const style = document.createElement('style');
    style.textContent = `
        /* Убираем все анимации загрузки */
        #productsFeed {
            opacity: 1 !important;
            visibility: visible !important;
        }
        
        .product-card-ios {
            animation: none !important;
            transition: none !important;
            opacity: 1 !important;
            transform: none !important;
        }
        
        /* Скрываем возможные индикаторы загрузки */
        .loading-indicator,
        .loading-text,
        [class*="loading"],
        [class*="spinner"] {
            display: none !important;
        }
    `;
    document.head.appendChild(style);
    
    
    function removeLoadingText() {
        const productsFeed = document.getElementById('productsFeed');
        if (productsFeed) {
            const text = productsFeed.textContent || productsFeed.innerText;
            if (text.includes('Загрузка') || text.includes('Loading') || text.includes('загрузка')) {
                productsFeed.innerHTML = '';
                console.log("✅ Текст загрузки убран");
            }
        }
    }
    
    
    document.addEventListener('DOMContentLoaded', function() {
        setTimeout(removeLoadingText, 50);
        setTimeout(removeLoadingText, 200);
        setTimeout(removeLoadingText, 500);
    });
    
    
    setInterval(removeLoadingText, 1000);
    
    console.log("");
    
})();
(function() {
    'use strict';
    
    console.log("");
    
    
    const originalRenderProductsIOS = window.renderProductsIOS;
    
    if (originalRenderProductsIOS) {
        window.renderProductsIOS = function(productsList) {
            console.log("");
            
            const productsFeed = document.getElementById('productsFeed');
            if (!productsFeed) return;
            
            
            window.productsCache = productsList;
            
            
            productsFeed.innerHTML = '';
            
            
            let productsToShow = productsList;
            
            if (!productsToShow || productsToShow.length === 0) {
                console.log("" );
                
                productsToShow = window.allProductsData || window.productsData || [];
            }
            
            if (!productsToShow || productsToShow.length === 0) {
                console.log("");
                
                productsToShow = createDemoProducts();
            }
            
            console.log(`📊 Показываем ${productsToShow.length} товаров`);
            
            
            const gridContainer = document.createElement('div');
            gridContainer.style.cssText = `
                display: grid;
                grid-template-columns: repeat(2, 1fr);
                gap: 12px;
                padding: 16px;
                width: 100%;
            `;
            
            
            productsToShow.forEach((product, index) => {
                const cartItem = window.cart && window.cart.find(item => item.productId == product.id);
                const inCart = cartItem && cartItem.quantity > 0;
                
                const productCard = document.createElement('div');
                productCard.className = 'product-card-ios';
                productCard.style.cssText = `
                    background: rgba(255,255,255,0.05);
                    border: 0.5px solid rgba(255,255,255,0.2);
                    border-radius: 14px;
                    overflow: hidden;
                    opacity: 1;
                    transform: none;
                    display: flex;
                    flex-direction: column;
                `;
                
                productCard.innerHTML = `
                    <div style="position: relative;">
                        <img src="${product.image}" 
                             style="width: 100%; height: 140px; object-fit: cover; background: #1a1a1a;"
                             onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';">
                        <div style="display: none; width: 100%; height: 140px; background: #2a2a2a; align-items: center; justify-content: center; color: #666; font-size: 14px;">
                            📷 Нет фото
                        </div>
                        ${inCart ? 
                            `<div style="position: absolute; top: 8px; right: 8px; background: #d4af37; color: white; padding: 4px 8px; border-radius: 10px; font-size: 12px; font-weight: 500;">
                                ${cartItem.quantity} в складе
                            </div>` 
                         : ''}
                    </div>
                    <div style="padding: 12px; flex: 1; display: flex; flex-direction: column;">
                        <div style="font-size: 15px; font-weight: 600; line-height: 1.3; margin-bottom: 6px; color: white; 
                                   overflow: hidden; text-overflow: ellipsis; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical;">
                            ${product.title}
                        </div>
                        <div style="font-size: 17px; font-weight: 700; color: white; margin-bottom: 10px;">
                            ${(product.price || 0).toLocaleString()} ₽
                        </div>
                        <div style="display: flex; justify-content: space-between; align-items: center; font-size: 13px; color: #8E8E93; margin-bottom: 10px;">
                            <span>★ ${product.rating || 4.5}</span>
                            <span>${product.reviews || 0} отзывов</span>
                        </div>
                        <button class="add-to-cart-btn-ios ${inCart ? 'in-cart' : ''}" 
                                style="width: 100%; height: 32px; background: ${inCart ? '#d4af37' : '#007AFF'}; border: none; border-radius: 8px; color: white; font-weight: 600; font-size: 14px; transition: all 0.3s; margin-top: auto;"
                                onclick="addToCart(${product.id})">
                            ${inCart ? '✓ В складе' : 'В склад'}
                        </button>
                    </div>
                `;
                
                gridContainer.appendChild(productCard);
            });
            
            productsFeed.appendChild(gridContainer);
        };
    }
    
    
    function createDemoProducts() {
        console.log("🛠 Создаем демо-товары");
        return [
            {
                id: 1001,
                title: "Футболка Premium",
                image: "https://via.placeholder.com/300x300/007AFF/FFFFFF?text=T-Shirt",
                description: "Стильная футболка премиум качества",
                price: 1990,
                category: "clothes",
                rating: 4.8,
                reviews: 24,
                shop: "FOLLEN & SHAID"
            },
            {
                id: 1002,
                title: "Кроссовки Urban",
                image: "https://via.placeholder.com/300x300/34C759/FFFFFF?text=Shoes",
                description: "Удобные кроссовки для города",
                price: 4990,
                category: "shoes",
                rating: 4.7,
                reviews: 18,
                shop: "FOLLEN & SHAID"
            },
            {
                id: 1003,
                title: "Куртка Street",
                image: "https://via.placeholder.com/300x300/FF3B30/FFFFFF?text=Jacket",
                description: "Стильная уличная куртка",
                price: 6990,
                category: "clothes",
                rating: 4.6,
                reviews: 12,
                shop: "STREET WEAR STORE"
            },
            {
                id: 1004,
                title: "Бейсболка Classic",
                image: "https://via.placeholder.com/300x300/5856D6/FFFFFF?text=Cap",
                description: "Классическая бейсболка",
                price: 1290,
                category: "accessories",
                rating: 4.5,
                reviews: 8,
                shop: "STREET WEAR STORE"
            },
            {
                id: 1005,
                title: "Спортивные штаны",
                image: "https://via.placeholder.com/300x300/FF9500/FFFFFF?text=Pants",
                description: "Комфортные спортивные штаны",
                price: 2590,
                category: "sportswear",
                rating: 4.4,
                reviews: 15,
                shop: "SPORTS GEAR"
            },
            {
                id: 1006,
                title: "Рюкзак Urban",
                image: "https://via.placeholder.com/300x300/FF2D55/FFFFFF?text=Backpack",
                description: "Стильный городской рюкзак",
                price: 3490,
                category: "accessories",
                rating: 4.9,
                reviews: 32,
                shop: "PREMIUM BRAND"
            }
        ];
    }
    
    
    const originalLoadProductsData = window.loadProductsData;
    
    if (originalLoadProductsData) {
        window.loadProductsData = async function(category = 'all', searchQuery = '') {
            console.log("");
            
            try {
                let productsToShow = [];
                
                
                try {
                    const response = await fetch(`${window.BACKEND_URL}/products`);
                    if (response.ok) {
                        productsToShow = await response.json();
                        console.log(`📦 Загружено ${productsToShow.length} товаров с бэкенда`);
                    } else {
                        throw new Error("Backend not available");
                    }
                } catch (error) {
                    
                    productsToShow = window.allProductsData || window.productsData || [];
                    console.log(`📦 Используем ${productsToShow.length} локальных товаров`);
                }
                
                
                if (!productsToShow || productsToShow.length === 0) {
                    productsToShow = createDemoProducts();
                    console.log(`📦 Создано ${productsToShow.length} демо-товаров`);
                }
                
                
                let filteredProducts = [...productsToShow];
                
                if (category !== 'all') {
                    filteredProducts = filteredProducts.filter(product => product.category === category);
                }
                
                if (searchQuery) {
                    const query = searchQuery.toLowerCase().trim();
                    filteredProducts = filteredProducts.filter(product =>
                        product.title.toLowerCase().includes(query) ||
                        (product.description && product.description.toLowerCase().includes(query))
                    );
                }
                
                
                if (!filteredProducts || filteredProducts.length === 0) {
                    console.log("");
                    filteredProducts = productsToShow; 
                }
                
                
                if (typeof window.renderProductsIOS === 'function') {
                    window.renderProductsIOS(filteredProducts);
                }
                
            } catch (error) {
                console.error("", error);
                
                if (typeof window.renderProductsIOS === 'function') {
                    window.renderProductsIOS(createDemoProducts());
                }
            }
        };
    }
    
    
    const originalShowProductsPage = window.showProductsPage;
    
    if (originalShowProductsPage) {
        window.showProductsPage = function() {
            console.log("");
            
            const result = originalShowProductsPage.apply(this, arguments);
            
            
            setTimeout(() => {
                if (typeof window.loadProductsData === 'function') {
                    window.loadProductsData('all', '');
                }
            }, 10);
            
            return result;
        };
    }
    
    
    function removeNotFoundMessage() {
        const productsFeed = document.getElementById('productsFeed');
        if (productsFeed) {
            const text = productsFeed.textContent || productsFeed.innerText;
            if (text.includes('Товары не найдены') || 
                text.includes('не найдены') || 
                text.includes('не найдено') ||
                text.includes('not found')) {
                console.log("🗑 Убираем сообщение 'Товары не найдены'");
                
                if (typeof window.loadProductsData === 'function') {
                    window.loadProductsData('all', '');
                }
            }
        }
    }
    
    
    setInterval(removeNotFoundMessage, 500);
    
    
    document.addEventListener('DOMContentLoaded', function() {
        setTimeout(removeNotFoundMessage, 100);
        
        if (typeof window.loadProductsData === 'function') {
            setTimeout(() => window.loadProductsData('all', ''), 200);
        }
    });
    
    console.log("");
    
})();
(function() {
    'use strict';
    
    console.log("");
    
    
    setTimeout(() => {
        
        const mainPage = document.querySelector('.main-page');
        if (!mainPage) {
            console.log("");
            return;
        }
        
        console.log("");
        
        
        const indicator = document.createElement('div');
        indicator.style.cssText = `
            position: fixed;
            top: 10px;
            left: 5px;
            background: black;
            color: 000;
            padding: 10px;
            z-index: 10000;
            border-radius: 5px;
            font-size: 12px;
        `;
        indicator.textContent = 'ㅤㅤㅤ';
        document.body.appendChild(indicator);
       
        function checkIndicatorVisibility() {
            
            const mainPage = document.querySelector('.main-page');
            const storagePage = document.getElementById('storage-page');
            const productsPage = document.getElementById('products-page');
            
            
            const isMainVisible = mainPage && (mainPage.style.display === 'block' || window.getComputedStyle(mainPage).display === 'block');
            const isStorageVisible = storagePage && (storagePage.style.display === 'block' || window.getComputedStyle(storagePage).display === 'block');
            const isProductsVisible = productsPage && (productsPage.style.display === 'block' || window.getComputedStyle(productsPage).display === 'block');
            
            if ((isMainVisible || isStorageVisible) && !isProductsVisible) {
                indicator.style.display = 'block';
            } else {
                indicator.style.display = 'none';
            }
        }
        
        
        checkIndicatorVisibility();
        
        
        setInterval(checkIndicatorVisibility, 100);
        
    }, 2000); 
    
})();
(function() {
    'use strict';
    
    const config = {
        detectionThreshold: 25,
        reloadTimeout: 500,
        maxReloadAttempts: 3,
        reloadDelay: 1000,
        swipeCooldown: 400,
        decisionThreshold: 1.8
    };
    
    let gesture = {
        startX: 0,
        startY: 0,
        currentX: 0,
        currentY: 0,
        mainDirection: null,
        isBlocked: false,
        lastSwipeTime: 0,
        isSwiping: false,
        gestureCompleted: false,
        ignoreNextAction: false
    };
    
    let functionsCalled = [];
    let reloadAttempts = 0;
    
    function safeLoadProducts(category = 'all', searchQuery = '') {
        console.log('');
        
        const productsFeed = document.getElementById('productsFeed');
        if (!productsFeed) return;
        
        const localProducts = window.allProductsData || window.productsData || [];
        
        let filteredProducts = [...localProducts];
        
        
        if (category !== 'all') {
            filteredProducts = filteredProducts.filter(product => product.category === category);
        }
        
        
        if (searchQuery) {
            const query = searchQuery.toLowerCase().trim();
            filteredProducts = filteredProducts.filter(product =>
                product.title.toLowerCase().includes(query) || 
                (product.description && product.description.toLowerCase().includes(query))
            );
        }
        
        console.log(`📦 Показано ${filteredProducts.length} товаров из локальных данных`);
        
        
        if (typeof window.renderProductsIOS === 'function') {
            window.renderProductsIOS(filteredProducts);
        }
    }
    
    function interceptProductLoading() {
        if (window.loadProductsData) {
            const originalLoadProducts = window.loadProductsData;
            window.loadProductsData = function(category = 'all', searchQuery = '') {
                console.log('');
                safeLoadProducts(category, searchQuery);
            };
        }
        
        
        if (!window.loadProductsData) {
            window.loadProductsData = safeLoadProducts;
        }
    }
    function determineMainDirection() {
        const deltaX = Math.abs(gesture.currentX - gesture.startX);
        const deltaY = Math.abs(gesture.currentY - gesture.startY);
        
        if (deltaX > config.detectionThreshold && deltaY > config.detectionThreshold) {
            if (deltaX / deltaY > config.decisionThreshold) {
                return 'horizontal';
            } else if (deltaY / deltaX > config.decisionThreshold) {
                return 'vertical';
            } else {
                return deltaX > deltaY ? 'horizontal' : 'vertical';
            }
        }
        
        if (deltaX > config.detectionThreshold && deltaX > deltaY * 1.5) {
            return 'horizontal';
        } else if (deltaY > config.detectionThreshold && deltaY > deltaX * 1.5) {
            return 'vertical';
        }
        
        return null;
    }
    function canSwipe() {
        const now = Date.now();
        const timeSinceLastSwipe = now - gesture.lastSwipeTime;
        
        if (timeSinceLastSwipe < config.swipeCooldown) {
            return false;
        }
        
        if (gesture.isSwiping) {
            return false;
        }
        
        return true;
    }
    function startSwipe() {
        if (!canSwipe()) return false;
        
        gesture.isSwiping = true;
        gesture.gestureCompleted = false;
        gesture.ignoreNextAction = false;
        gesture.lastSwipeTime = Date.now();
        return true;
    }
    function endSwipe() {
        gesture.mainDirection = determineMainDirection();
        
        if (gesture.mainDirection) {
            console.log(`🎯 Финальное направление жеста: ${gesture.mainDirection}`);
            gesture.gestureCompleted = true;
            
            executeSwipeAction();
        }
        
        gesture.isSwiping = false;
        
        setTimeout(() => {
            gesture.isSwiping = false;
            gesture.gestureCompleted = false;
        }, config.swipeCooldown);
    }
    function executeSwipeAction() {
        const currentPage = getCurrentPage();
        
        if (gesture.mainDirection === 'vertical') {
            if (currentPage === 'main') {
                console.log('');
                if (window.showProductsPage && !gesture.ignoreNextAction) {
                    functionsCalled.push('products');
                    window.showProductsPage();
                    
                   
                    setTimeout(() => {
                        safeLoadProducts('all', '');
                    }, 100);
                }
            } 
            else if (currentPage === 'products') {
                // Закрытие каталога свайпом полностью отключено - каталог закрывается только через кнопку
                return;
            }
            else if (currentPage === 'storage') {
                console.log('⬇️ Закрываем склад');
                if (window.showMainPage && !gesture.ignoreNextAction) {
                    instantCloseStorage();
                    gesture.ignoreNextAction = true;
                    
                    setTimeout(() => {
                        gesture.ignoreNextAction = false;
                    }, 1000);
                }
            }
        } 
        else if (gesture.mainDirection === 'horizontal') {
            if (currentPage === 'main') {
                console.log('');
            }
        }
        
        checkAndReload();
    }
    function instantCloseStorage() {
        console.log('');
        
        const storagePage = document.getElementById('storage-page');
        if (storagePage) {
            storagePage.style.display = 'none';
            storagePage.style.opacity = '0';
            storagePage.style.transition = 'none';
        }
        
        const mainPage = document.querySelector('.main-page');
        if (mainPage) {
            mainPage.style.display = 'block';
            mainPage.style.opacity = '1';
            mainPage.style.transition = 'none';
        }
        
        const bottomNav = document.querySelector('.bottom-nav');
        if (bottomNav) {
            bottomNav.style.display = 'flex';
        }
        
        document.body.classList.remove('no-swipe');
        
        if (window.showMainPage) {
            setTimeout(() => {
                window.showMainPage();
            }, 10);
        }
    }
    
    function checkAndReload() {
        const uniqueCalls = [...new Set(functionsCalled)];
        
        if (uniqueCalls.length >= 2) {
            const currentPage = getCurrentPage();
            if ((currentPage === 'storage' || currentPage === 'career') && !gesture.isBlocked) {
                gesture.isBlocked = true;
                reloadAttempts++;
                
                console.log(`🔄 Обновляем ${currentPage} (попытка ${reloadAttempts})`);
                
                if (reloadAttempts <= config.maxReloadAttempts) {
                    setTimeout(() => {
                        window.location.reload();
                    }, config.reloadDelay);
                }
            }
        }
        
        setTimeout(() => {
            functionsCalled = [];
            gesture.isBlocked = false;
        }, config.reloadTimeout);
    }
    
    function getCurrentPage() {
        const activePages = document.querySelectorAll('[style*="display: block"]');
        
        for (let element of activePages) {
            if (element.id === 'storage-page') return 'storage';
            if (element.id === 'career-page') return 'career';
            if (element.id === 'products-page') return 'products';
            if (element.classList.contains('main-page')) return 'main';
        }
        
        return 'other';
    }
    
    function setupGestureTracking() {
        document.addEventListener('touchstart', function(e) {
            if (e.touches.length !== 1) return;
            
            if (!startSwipe()) {
                e.preventDefault();
                return;
            }
            
            gesture.startX = e.touches[0].clientX;
            gesture.startY = e.touches[0].clientY;
            gesture.currentX = gesture.startX;
            gesture.currentY = gesture.startY;
            gesture.mainDirection = null;
            gesture.gestureCompleted = false;
        });
        
        document.addEventListener('touchmove', function(e) {
            if (!gesture.isSwiping || e.touches.length !== 1) return;
            
            gesture.currentX = e.touches[0].clientX;
            gesture.currentY = e.touches[0].clientY;
        });
        
        document.addEventListener('touchend', function() {
            if (!gesture.isSwiping) return;
            
            endSwipe();
        });
        document.addEventListener('touchcancel', function() {
            if (!gesture.isSwiping) return;
            
            endSwipe();
        });
    }
    
    function interceptNavigationFunctions() {
        const originalFunctions = {
            showCareerPage: window.showCareerPage,
            showStoragePage: window.showStoragePage,
            showProductsPage: window.showProductsPage,
            hideProductsPage: window.hideProductsPage,
            showMainPage: window.showMainPage
        };
        
        window.showCareerPage = function() {
            if (!gesture.gestureCompleted || gesture.ignoreNextAction) {
                return;
            }
            
            functionsCalled.push('career');
            return originalFunctions.showCareerPage.apply(this, arguments);
        };
        
        window.showStoragePage = function() {
            if (!gesture.gestureCompleted || gesture.ignoreNextAction) {
                return;
            }
            
            functionsCalled.push('storage');
            return originalFunctions.showStoragePage.apply(this, arguments);
        };
        
        window.showProductsPage = function() {
            if (gesture.ignoreNextAction) {
                return;
            }
            
            if (!gesture.gestureCompleted) {
                console.log('');
                functionsCalled.push('products');
                
                
                setTimeout(() => {
                    safeLoadProducts('all', '');
                }, 100);
                
                return originalFunctions.showProductsPage.apply(this, arguments);
            }
            
            functionsCalled.push('products');
            
            
            setTimeout(() => {
                safeLoadProducts('all', '');
            }, 100);
            
            return originalFunctions.showProductsPage.apply(this, arguments);
        };
        
        if (originalFunctions.hideProductsPage) {
            window.hideProductsPage = function() {
                // ЖЕСТКАЯ ПРОВЕРКА: если защита активна - блокируем закрытие
                if (window.__catalogProtectionActive === true) {
                    console.log("🚫 БЛОКИРУЕМ закрытие каталога - активна защита");
                    return;
                }
                
                // КРИТИЧЕСКАЯ ПРОВЕРКА: если каталог открыт недавно - блокируем закрытие ВСЕГДА
                const timeSinceOpen = Date.now() - (window.catalogOpenTime || 0);
                const hasScrolled = window.catalogHasScrolled !== undefined ? window.catalogHasScrolled : false;
                const protectionTime = window.CATALOG_OPEN_PROTECTION_TIME || 500;
                
                if (timeSinceOpen < protectionTime && !hasScrolled) {
                    console.log("🚫 БЛОКИРУЕМ закрытие каталога - недавно открыт (независимо от скролла)");
                    return;
                }
                
                return originalFunctions.hideProductsPage.apply(this, arguments);
            };
        }
        
        if (originalFunctions.showMainPage) {
            window.showMainPage = function() {
                const currentPage = getCurrentPage();
                if (currentPage === 'storage' && gesture.gestureCompleted) {
                    instantCloseStorage();
                    return;
                }
                
                return originalFunctions.showMainPage.apply(this, arguments);
            };
        }
    }
    
    function setupSearchClickHandler() {
        document.addEventListener('DOMContentLoaded', function() {
            const searchContainer = document.getElementById('searchContainer');
            
            if (searchContainer) {
                searchContainer.addEventListener('click', function(e) {
                    e.preventDefault();
                    console.log('🔍 Клик на поиск - открываем каталог');
                    
                    if (window.showProductsPage && !gesture.ignoreNextAction) {
                        gesture.gestureCompleted = false;
                        gesture.isSwiping = false;
                        
                        window.showProductsPage();
                        
                        
                        setTimeout(() => {
                            safeLoadProducts('all', '');
                            
                            
                            const catalogSearch = document.getElementById('searchInputProducts');
                            if (catalogSearch) {
                                catalogSearch.focus();
                                catalogSearch.select?.();
                            }
                        }, 500);
                    }
                });
            }
        });
    }
    
    function init() {
        console.log('');
        console.log('');
        
        
        interceptProductLoading();
        
        setupGestureTracking();
        interceptNavigationFunctions();
        setupSearchClickHandler();
    }
    
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
    
})();
(function() {
    'use strict';
    
    console.log('');
    
    
    function setupCatalogProtection() {
        const productsPage = document.getElementById('products-page');
        if (!productsPage) return;
        
        productsPage.addEventListener('click', function(e) {
            
            if (e.clientY < 100) {
                console.log('');
                e.preventDefault();
                e.stopPropagation();
                return false;
            }
        }, true);
        
        console.log('');
    }
    
    
    function addAntiBlinkCSS() {
        const style = document.createElement('style');
        style.textContent = `
            #products-page[closing],
            #storage-page[closing] {
                display: none !important;
                opacity: 0 !important;
                visibility: hidden !important;
                transition: none !important;
                animation: none !important;
                pointer-events: none !important;
            }
            
            .main-page[opening] {
                display: block !important;
                opacity: 1 !important;
                visibility: visible !important;
                transition: none !important;
                animation: none !important;
            }
        `;
        document.head.appendChild(style);
        console.log('');
    }
    
    function fixCatalogBlinking() {
        // отключаем агрессивное вмешательство: оставляем оригинальный hideProductsPage
        // чтобы не ломать анимацию уезда вниз
    }
    
    function fixStorageBlinking() {
        // аналогично: не переопределяем showMainPage
    }
    
    
    function interceptCatalogOpening() {
        const originalShowProductsPage = window.showProductsPage;
        
        if (originalShowProductsPage) {
            window.showProductsPage = function() {
                return originalShowProductsPage.apply(this, arguments);
            };
        }
    }
    
    function init() {
        console.log('');
        addAntiBlinkCSS();
        fixCatalogBlinking();
        fixStorageBlinking();
        interceptCatalogOpening();
        
        
        setTimeout(setupCatalogProtection, 500);
    }
    
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
    
})();
(function() {
    'use strict';
    
    console.log("");
    
    let isProtectedClick = false;
    let protectionEnabled = false;
    
    function enableAbsoluteProtection() {
        if (protectionEnabled) return;
        
        const productsPage = document.getElementById('products-page');
        if (!productsPage) {
            setTimeout(enableAbsoluteProtection, 200);
            return;
        }
        
        console.log("");
        
        
        const protectedSelectors = [
            '.search-input',
            '.search-container',
            '.filter-chip', 
            '.category-item',
            '.filters-compact',
            '.catalog-nav',
            '.toolbar',
            '.product-card',
            'button',
            'input',
            'select',
            'a',
            'label',
            '.product-card-ios',
            '.add-to-cart-btn-ios',
            '#searchInputProducts',
            '.search-emoji-container'
        ];
        
        function isProtectedElement(element) {
            if (!element) return false;
            
            
            for (const selector of protectedSelectors) {
                if (element.closest(selector)) {
                    return true;
                }
            }
            
            
            const protectedTags = ['BUTTON', 'INPUT', 'SELECT', 'A', 'LABEL', 'TEXTAREA'];
            if (protectedTags.includes(element.tagName)) {
                return true;
            }
            
            return false;
        }
        
        
        productsPage.addEventListener('click', function(e) {
            const target = e.target;
            if (isProtectedElement(target)) {
                console.log("", target.tagName, target.className);
                isProtectedClick = true;
                
                setTimeout(() => {
                    isProtectedClick = false;
                }, 500);
            }
        }, true);
        
        
        productsPage.addEventListener('touchstart', function(e) {
            if (e.touches.length === 1) {
                const target = e.target;
                if (isProtectedElement(target)) {
                    console.log("");
                    isProtectedClick = true;
                    
                    setTimeout(() => {
                        isProtectedClick = false;
                    }, 500);
                }
            }
        }, true);
        
        protectionEnabled = true;
        console.log("!");
    }
    
    // 🔥 ПЕРЕХВАТ ФУНКЦИИ ЗАКРЫТИЯ КАТАЛОГА
    function interceptHideFunction() {
        if (typeof window.hideProductsPage !== 'function') {
            setTimeout(interceptHideFunction, 300);
            return;
        }
        
        console.log("");
        
        const originalHide = window.hideProductsPage;
        
        window.hideProductsPage = function() {
            // ЗАЩИТА ТОЛЬКО ДЛЯ СВАЙПА - здесь не проверяем, разрешаем закрытие
            // Защита работает только в обработчиках touchstart/touchend для свайпа
            console.log("");
            return originalHide.apply(this, arguments);
        };
    }
    
    
    if (window.showProductsPage) {
        const originalShow = window.showProductsPage;
        window.showProductsPage = function() {
            console.log("📱 Открытие каталога - включаем защиту");
            const result = originalShow.apply(this, arguments);
            
            setTimeout(() => {
                enableAbsoluteProtection();
                interceptHideFunction();
            }, 200);
            
            return result;
        };
    }
    
    
    setTimeout(() => {
        const productsPage = document.getElementById('products-page');
        if (productsPage && window.getComputedStyle(productsPage).display === 'block') {
            console.log("📱 Каталог уже открыт - активируем защиту");
            enableAbsoluteProtection();
            interceptHideFunction();
        }
    }, 1000);
    
    
    setInterval(() => {
        const productsPage = document.getElementById('products-page');
        if (productsPage && window.getComputedStyle(productsPage).display === 'block' && !protectionEnabled) {
            console.log("🔍 Каталог открыт без защиты - активируем");
            enableAbsoluteProtection();
            interceptHideFunction();
        }
    }, 2000);
    
    console.log("");
    
})();
(() => {
    'use strict';
    const CATALOG = document.getElementById('products-page');
    if (!CATALOG) return;
    const DURATION = 380;
    const CLOSE_DURATION = 240;
    const EASING = 'cubic-bezier(0.25, 0.8, 0.25, 1)';
    const lockBodyScroll = () => {
        document.documentElement.style.overscrollBehaviorY = 'none';
        document.body.style.overscrollBehaviorY = 'none';
        document.body.dataset._prevOverflow = document.body.style.overflow || '';
        document.body.style.overflow = 'hidden';
    };
    const unlockBodyScroll = () => {
        document.body.classList.remove('no-swipe');
        document.body.style.overflow = document.body.dataset._prevOverflow || '';
        delete document.body.dataset._prevOverflow;
        document.body.style.overscrollBehaviorY = '';
        document.documentElement.style.overscrollBehaviorY = '';
        setTimeout(() => document.body.classList.remove('no-swipe'), 120);
        setTimeout(() => document.body.classList.remove('no-swipe'), 300);
    };
    
    const style = document.createElement('style');
    style.id = 'catalog-animation-safe';
    style.textContent = `
        #products-page {
            transition: transform ${DURATION}ms ${EASING} !important;
            will-change: transform;
            transform: translateY(100%);
            opacity: 1;
        }
    `;
    if (!document.getElementById(style.id)) {
        document.head.appendChild(style);
    }
    // фиксируем каталог на весь экран, скролл только в ленте товаров
    const layout = document.createElement('style');
    layout.id = 'catalog-fixed-layout';
    layout.textContent = `
        #products-page {
            position: fixed !important;
            inset: 0;
            overflow: hidden !important;
            max-height: 100vh;
        }
        #productsFeed {
            height: 100%;
            overflow-y: auto;
            -webkit-overflow-scrolling: touch;
        }
    `;
    if (!document.getElementById(layout.id)) {
        document.head.appendChild(layout);
    }

    // фиксируем шапку, скролл только под поиском/логотипом/категориями
    // убираем принудительную фиксацию разметки — оставляем нативный скролл
    
    window.showProductsPage = function() {
        if (catalogAnimating) return;
        
        // УСТАНАВЛИВАЕМ ЗАЩИТУ СРАЗУ, ДО ОТКРЫТИЯ КАТАЛОГА
        catalogOpenTime = Date.now(); // Запоминаем время открытия
        catalogHasScrolled = false; // Сбрасываем флаг прокрутки
        window.catalogOpenTime = catalogOpenTime; // Глобальная переменная
        window.catalogHasScrolled = catalogHasScrolled; // Глобальная переменная
        window.__catalogProtectionActive = true; // Флаг защиты
        
        console.log("🛡️ Защита каталога активирована (второе место)");
        
        // Отключаем защиту через 500ms
        setTimeout(() => {
            window.__catalogProtectionActive = false;
            console.log("🛡️ Защита каталога отключена");
        }, CATALOG_OPEN_PROTECTION_TIME);
        
        catalogAnimating = true;
        productsPageVisible = true;
        window.catalogOpened = true;
        window._catalogHapticBlock = false;
        
        document.body.classList.add('no-swipe');
        lockBodyScroll();
        CATALOG.classList.remove('catalog-hidden');
        CATALOG.classList.add('open');
        CATALOG.classList.remove('catalog-anim');
        CATALOG.style.transition = 'none';
        CATALOG.style.transform = 'translateY(100%)';
        CATALOG.style.opacity = '1';
        CATALOG.style.display = 'block';
        CATALOG.getBoundingClientRect();
        
        // Отслеживаем прокрутку каталога - только при реальной прокрутке отключаем защиту
        const feed = document.getElementById('productsFeed');
        if (feed) {
            const checkScroll = () => {
                if (feed.scrollTop > 1) {
                    catalogHasScrolled = true;
                    window.catalogHasScrolled = true;
                    // НЕ отключаем защиту сразу - она отключится через 500ms автоматически
                    feed.removeEventListener('scroll', checkScroll);
                }
            };
            feed.addEventListener('scroll', checkScroll, { passive: true });
        }
        
        // Отслеживаем клики на элементы каталога - при клике считаем что пользователь взаимодействует
        // Устанавливаем обработчик сразу, без задержки
        const handleCatalogInteraction = (e) => {
            // НЕ отключаем защиту при клике на защищенные элементы
            // Защита отключается только при реальной прокрутке
            const protectedSelectors = [
                '.search-input', '.search-container', '.filter-chip', '.category-item',
                '.filters-compact', '.catalog-nav', '.product-card', '.product-card-ios',
                '.shop-card', 'button', 'input', 'select', 'a', 'label', '#searchInputProducts'
            ];
            const isProtected = protectedSelectors.some(sel => e.target.closest(sel));
            
            // При клике на защищенный элемент ПРОДЛЕВАЕМ защиту
            if (isProtected) {
                console.log("🛡️ Клик на защищенный элемент - продлеваем защиту");
                // Продлеваем защиту при клике на защищенные элементы
                if (window.__extendCatalogProtection) {
                    window.__extendCatalogProtection();
                }
                return; // Не меняем catalogHasScrolled
            }
            
            // Для остальных элементов считаем что пользователь взаимодействует
            catalogHasScrolled = true;
            window.catalogHasScrolled = true;
        };
        CATALOG.addEventListener('click', handleCatalogInteraction, { once: false, capture: true });
        CATALOG.addEventListener('touchstart', handleCatalogInteraction, { once: false, capture: true });

        // Хаптик при открытии каталога (Telegram + vibrate)
        try {
            if (typeof triggerVibration === 'function') triggerVibration('catalog-open');
            if (window.Telegram?.WebApp?.HapticFeedback) {
                window.Telegram.WebApp.HapticFeedback.impactOccurred('medium');
            }
            if (navigator.vibrate) navigator.vibrate(30);
        } catch(e) { console.warn('haptic open catalog failed', e); }

        requestAnimationFrame(() => {
            CATALOG.style.transition = `transform ${DURATION}ms ${EASING}`;
            CATALOG.style.transform = 'translateY(0)';
            const finish = () => {
                CATALOG.removeEventListener('transitionend', finish);
                catalogAnimating = false;
            };
            CATALOG.addEventListener('transitionend', finish);
            setTimeout(finish, DURATION + 40);
        });
    };
    
    const applyCatalogClosedState = () => {
        CATALOG.style.transition = 'none';
        CATALOG.style.transform = 'translateY(100%)';
        CATALOG.style.display = 'none';
        CATALOG.classList.add('catalog-hidden');
        CATALOG.classList.remove('open');
        catalogAnimating = false;
        pendingCatalogOpen = false;
        window.__catalogSwipeClosing = false;
        window.catalogOpened = false;
        unlockBodyScroll();
        const cartIcon = document.getElementById('cartIcon');
        if (cartIcon) cartIcon.style.display = 'none';
        if (bottomNav) {
            bottomNav.style.transition = 'none';
            bottomNav.style.transform = 'translateY(0)';
        }
        if (typeof showPage === 'function' && typeof mainPage !== 'undefined' && mainPage) {
            showPage(mainPage);
        }
    };

    window.hideProductsPage = function() {
        // ЗАЩИТА ТОЛЬКО ДЛЯ СВАЙПА - здесь не проверяем, разрешаем закрытие
        // Защита работает только в обработчиках touchstart/touchend для свайпа
        
        // моментально возвращаем свайпы, даже если анимация сорвётся
        window.catalogOpened = false;
        window._catalogHapticBlock = false;
        unlockBodyScroll();
        const targetScroll = lastSwipeTarget && lastSwipeTarget.scrollTop ? lastSwipeTarget.scrollTop : 0;
        // защита: свайповое закрытие только с вершины ленты и таргета
        if (window.__catalogSwipeClosing && (feedScroll > 0 || targetScroll > 0)) {
            window.__catalogSwipeClosing = false;
            catalogAnimating = false;
            productsPageVisible = true;
            lastSwipeTarget = null;
            return;
        }
        
        if (catalogAnimating) return;
        catalogAnimating = true;
        productsPageVisible = false;
        window._catalogHapticBlock = false;
        try {
            if (typeof triggerVibration === 'function') triggerVibration('catalog-close');
            if (window.Telegram?.WebApp?.HapticFeedback) {
                window.Telegram.WebApp.HapticFeedback.impactOccurred('light');
            }
            if (navigator.vibrate) navigator.vibrate(15);
        } catch(e) { console.warn('haptic close catalog failed', e); }

        const finish = () => {
            CATALOG.removeEventListener('transitionend', finish);
            applyCatalogClosedState();
        };

        CATALOG.classList.remove('catalog-anim');
        CATALOG.style.transition = 'none';
        CATALOG.style.transitionProperty = 'transform';
        CATALOG.style.transitionDuration = `${CLOSE_DURATION}ms`;
        CATALOG.style.transitionTimingFunction = EASING;
        CATALOG.style.transform = 'translateY(0)';
        CATALOG.style.opacity = '1';
        CATALOG.style.animation = 'none';
        CATALOG.style.display = 'block';
        CATALOG.getBoundingClientRect();

        // только transform-вниз, без прозрачности
        CATALOG.style.transition = `transform ${CLOSE_DURATION}ms ${EASING}`;
        CATALOG.style.transitionProperty = 'transform';
        CATALOG.style.transitionDuration = `${CLOSE_DURATION}ms`;
        CATALOG.style.transitionTimingFunction = EASING;
        CATALOG.style.opacity = '1';
        CATALOG.style.animation = 'none';
        CATALOG.style.transform = 'translateY(100%)';
        CATALOG.addEventListener('transitionend', finish);
        setTimeout(finish, CLOSE_DURATION + 60);
    };
    document.addEventListener('DOMContentLoaded', () => {
        CATALOG.style.transition = 'none';
        CATALOG.style.transform = 'translateY(100%)';
        CATALOG.style.opacity = '1';
        requestAnimationFrame(() => {
            CATALOG.style.transition = `transform ${DURATION}ms ${EASING}`;
        });
    });
    console.log("");

    // страховка: если каталог закрыт, снимаем блок свайпов
    setInterval(() => {
        const hidden = CATALOG.style.display === 'none' || CATALOG.classList.contains('catalog-hidden') || !productsPageVisible;
        if (hidden) {
            window.catalogOpened = false;
            window._catalogHapticBlock = false;
            document.body.classList.remove('no-swipe');
        }
    }, 400);

    // страховка на старте: убираем возможный no-swipe после загрузки
    document.addEventListener('DOMContentLoaded', () => {
        document.body.classList.remove('no-swipe');
        setTimeout(() => document.body.classList.remove('no-swipe'), 200);
    });
})();
// Обработчик закрытия каталога свайпом - работает ТОЛЬКО когда скроллбар в самом верху контейнера
(() => {
    'use strict';
    const productsPage = document.getElementById('products-page');
    if (!productsPage) return;
    let productsStartY = 0;
    let productsCurrentY = 0;
    let isProductsSwiping = false;
    let productsScrollEl = null;
    const TOP_LIMIT = 0; // строго верх - скролл должен быть точно в начале
    const CLOSE_THRESHOLD = 100; // минимальное расстояние свайпа для закрытия

    productsPage.addEventListener('touchstart', function(e) {
        // Определяем элемент со скроллом (productsFeed или сам products-page)
        productsScrollEl = document.getElementById('productsFeed') || productsPage;
        if (!productsScrollEl || !productsPageVisible) {
            isProductsSwiping = false;
            return;
        }
        
        // Проверяем, что клик не на защищенных элементах (поиск, фильтры, товары)
        const protectedSelectors = [
            '.search-input', '.search-container', '.filter-chip', '.category-item',
            '.filters-compact', '.catalog-nav', '.product-card', '.product-card-ios',
            '.shop-card', 'button', 'input', 'select', 'a', 'label', '#searchInputProducts'
        ];
        const isProtected = protectedSelectors.some(sel => e.target.closest(sel));
        
        // Если клик на защищенном элементе - не начинаем свайп
        if (isProtected) {
            isProductsSwiping = false;
            return;
        }
        
        // Проверяем, что скролл находится строго в самом верху
        const scrollTop = Math.round(productsScrollEl.scrollTop || 0);
        if (scrollTop <= TOP_LIMIT) {
            productsStartY = e.touches[0].clientY;
            productsCurrentY = productsStartY;
            isProductsSwiping = true;
        } else {
            isProductsSwiping = false;
        }
    }, { passive: true });

    productsPage.addEventListener('touchmove', function(e) {
        if (!isProductsSwiping || !productsPageVisible) return;
        if (!productsScrollEl) {
            isProductsSwiping = false;
            return;
        }

        // Проверяем скролл в каждом движении - если не в верху, отменяем свайп
        const scrollTop = Math.round(productsScrollEl.scrollTop || 0);
        if (scrollTop > TOP_LIMIT) {
            isProductsSwiping = false;
            productsPage.style.opacity = '1';
            productsScrollEl = null;
            return;
        }

        productsCurrentY = e.touches[0].clientY;
        const deltaY = productsCurrentY - productsStartY;

        // Обрабатываем только движение вниз (закрытие каталога)
        if (deltaY > 0) {
            e.preventDefault();
            // Убираем изменение opacity во время свайпа для плавности
            // Анимация будет только при закрытии
        } else {
            // Движение вверх - отменяем свайп, позволяем скролл
            isProductsSwiping = false;
            productsPage.style.opacity = '1';
            productsScrollEl = null;
        }
    }, { passive: false });

    productsPage.addEventListener('touchend', function() {
        if (!isProductsSwiping || !productsPageVisible) return;
        if (!productsScrollEl) {
            isProductsSwiping = false;
            productsPage.style.opacity = '1';
            return;
        }

        // УБРАНА ЗАЩИТА - каталог закрывается сразу при свайпе вниз

        // Финальная проверка - скролл должен быть строго в верху
        const scrollTop = Math.round(productsScrollEl.scrollTop || 0);
        const atTopNow = scrollTop <= TOP_LIMIT;
        const deltaY = productsCurrentY - productsStartY;

        // Закрываем только если скролл в верху И свайп вниз достаточный
        if (atTopNow && deltaY > CLOSE_THRESHOLD) {
            // Сбрасываем opacity перед закрытием для плавной анимации
            productsPage.style.opacity = '1';
            productsPage.style.transition = '';
            window.__catalogSwipeClosing = true;
            hideProductsPage();
        } else {
            // Возвращаем opacity и убираем transform при отмене
            productsPage.style.opacity = '1';
            productsPage.style.transform = '';
            productsPage.style.transition = '';
        }

        isProductsSwiping = false;
        productsScrollEl = null;
    });
})();

// Жёсткий глобальный гард: каталог только на главной
(function() {
    const canOpenCatalog = () => isMainPageActive() && canOpenShopFromMain();
    const originalShow = window.showProductsPage;
    window.showProductsPage = function() {
        if (!canOpenCatalog()) return;
        if (typeof originalShow === 'function') return originalShow.apply(this, arguments);
    };

    // Заморозка: запрещаем дальнейшие переопределения
    const guarded = window.showProductsPage;
    Object.defineProperty(window, 'showProductsPage', {
        configurable: false,
        writable: false,
        value: function() {
            if (!canOpenCatalog()) return;
            if (typeof guarded === 'function') return guarded.apply(this, arguments);
        }
    });
})();

// Финальный блокировщик: закрытие свайпом только при scrollTop === 0
(() => {
    const baseHide = window.hideProductsPage;
    window.hideProductsPage = function() {
        // ЗАЩИТА ТОЛЬКО ДЛЯ СВАЙПА - здесь проверяем только флаг свайпа
        const feed = document.getElementById('productsFeed');
        const feedScroll = feed ? Math.round(feed.scrollTop || 0) : 0;
        const targetScroll = (typeof lastSwipeTarget !== 'undefined' && lastSwipeTarget && lastSwipeTarget.scrollTop) ? lastSwipeTarget.scrollTop : 0;
        
        // Блокируем закрытие только если это НЕ свайп (т.е. свайп не был инициирован)
        if (window.__catalogSwipeClosing && (feedScroll > 0 || targetScroll > 0)) {
            window.__catalogSwipeClosing = false;
            return;
        }
        
        if (typeof baseHide === 'function') return baseHide.apply(this, arguments);
    };
})();

// Проверка загрузки всех модулей
console.log("✅ Все модули загружены");
console.log("BACKEND_URL:", typeof BACKEND_URL !== "undefined" ? "OK" : "MISSING");
console.log("API_ENDPOINTS:", typeof API_ENDPOINTS !== "undefined" ? "OK" : "MISSING");
console.log("initUserData:", typeof initUserData !== "undefined" ? "OK" : "MISSING");



