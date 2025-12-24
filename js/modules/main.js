// MAIN module
// Auto-generated from index.html

// Block 1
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

// Block 2
(function() {
  console.log("🔄 Magic Swipe - Fixed Pages with Expenses");
  
  
  const SWIPE_THRESHOLD = 15;
  const MIN_SWIPE_DISTANCE = 60;
  const ANIM_MS = 300;
  
  const SWIPE_BACK_THRESHOLD = 50;
  const MAGIC_PAGES = ['payment-page', 'reviews-page', 'profile-page', 'expenses-page'];
  
  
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
    
    ['main-page', 'cabinet-page', 'storage-page', 'payment-page', 'reviews-page', 'profile-page', 'expenses-page'].forEach(id => {
      const page = document.getElementById(id);
      if (page) {
        page.style.display = 'none';
        page.style.transform = '';
        page.classList.remove('swipe-active', 'swipe-no-transition');
      }
    });
    
    const targetPage = document.getElementById(pageId);
    if (targetPage) {
      targetPage.style.display = 'block';
      targetPage.style.transform = '';
    }
    
    if (pageId === 'storage-page') {
      if (typeof loadStorageCart === 'function') loadStorageCart();
      if (typeof renderStorageCart === 'function') renderStorageCart();
    }
    
   
    setTimeout(updateBottomNav, 50);

    
    if (typeof updateNavigationIcon === 'function') {
      setTimeout(() => updateNavigationIcon(pageId), 60);
    }

    if (typeof updateCartIconCount === 'function') setTimeout(() => updateCartIconCount(), 100);
    if (typeof updateStorageBadge === 'function') setTimeout(() => updateStorageBadge(), 100);
    if (typeof triggerVibration === 'function') setTimeout(() => triggerVibration(), 150);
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

    const t = e.touches[0];
    startX = t.clientX;
    startY = t.clientY;
    currentX = startX;
    currentY = startY;
    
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
        return;
      }
      
      const nextPageId = getNextPageId(currentPage.id, swipeDirection);
      if (nextPageId && activeSwipeType === 'navigation') {
        nextPage = document.getElementById(nextPageId);
        if (nextPage) {
          nextPage.style.display = 'block';
          nextPage.classList.add('swipe-no-transition');
          nextPage.style.transform = swipeDirection === 'right' ? 'translateX(-100%)' : 'translateX(100%)';
        }
      }
    }

    if (isHorizontalSwipe && swipeDirection) {
      e.preventDefault();
      
      if (activeSwipeType === 'navigation') {
        currentPage.style.transform = `translateX(${dx}px)`;
        if (nextPage) {
          const nextPageOffset = swipeDirection === 'right' ? dx - window.innerWidth : dx + window.innerWidth;
          nextPage.style.transform = `translateX(${nextPageOffset}px)`;
        }
      } else if (activeSwipeType === 'magic') {
        
      }
    }
  }

  function handleTouchEnd(e) {
    if (!isSwiping || !currentPage || !activeSwipeType) return;

    const dx = currentX - startX;
    const shadow = document.querySelector('.swipe-back-shadow');
    
    if (isHorizontalSwipe && swipeDirection && Math.abs(dx) > MIN_SWIPE_DISTANCE) {
      if (activeSwipeType === 'navigation' && nextPage) {
        const nextPageId = getNextPageId(currentPage.id, swipeDirection);
        if (nextPageId) showPage(nextPageId);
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
    }
    if (nextPage) {
      nextPage.style.display = 'none';
      nextPage.classList.remove('swipe-no-transition');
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

// Block 3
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

// Block 4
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
  modal.style.display = "none";
  modal.classList.remove("active");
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

// Block 5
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
    
    if (Array.isArray(window.__modal_hidden_overlays)) {
      restoreOverlays(window.__modal_hidden_overlays);
      window.__modal_hidden_overlays = null;
    }


    if (typeof originalClose === 'function') {
      try { originalClose(); } catch(e){  }
    }
  };


})();

// Block 6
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

// Block 7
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

// Block 8
let deliveryCost = 0;
let selectedDelivery = 'standard';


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
        deliveryCost = 490;
        selectedDelivery = 'express';
        console.log("✅ Выбрана экспресс доставка за 490 руб");
    } else {
        deliveryCost = 0;
        selectedDelivery = 'standard';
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

// Block 9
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

// Block 10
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

// Block 11
function openShop1() {
  document.querySelector('.main-page').style.display = 'none'; 
  document.getElementById('shop1Page').style.display = 'block'; 
  document.querySelector('.bottom-nav').style.display = 'none'; 
  document.body.classList.add('no-swipe');
  initShop('shop1');
}

function openShop2() {
  document.querySelector('.main-page').style.display = 'none'; 
  document.getElementById('shop2Page').style.display = 'block'; 
  document.querySelector('.bottom-nav').style.display = 'none'; 
  document.body.classList.add('no-swipe');
  initShop('shop2');
}
function openShop3() {
  document.querySelector('.main-page').style.display = 'none'; 
  document.getElementById('shop3Page').style.display = 'block'; 
  document.querySelector('.bottom-nav').style.display = 'none'; 
  document.body.classList.add('no-swipe');
  initShop('shop3');
}

function openShop4() {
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

// Block 12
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

// Block 13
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

// Block 14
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

// Block 15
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

// Block 16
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

// Block 17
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

// Block 18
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

// Block 19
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

// Block 20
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

// Block 21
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

// Block 22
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

// Block 23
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
//         const productsPage = document.getElementById('products-page');
//         if (!productsPage) {
//             swipeEnabled = false;
//             return;
//         }
//         
//         
//         if (productsPage.scrollTop > 0) {
//             swipeEnabled = false;
//             return;
//         }
//         
//         currentY = e.touches[0].clientY;
//         const deltaY = currentY - startY;
//         
//         
//         if (deltaY < 0) {
//             swipeEnabled = false;
//             return;
//         }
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
//         const productsPage = document.getElementById('products-page');
//         if (!productsPage) {
//             swipeEnabled = false;
//             return;
//         }
//         
//         
//         if (productsPage.scrollTop > 0) {
//             swipeEnabled = false;
//             return;
//         }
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

// Block 24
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

// Block 25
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

// Block 26
document.addEventListener("DOMContentLoaded", () => {
  
  const productsPage = document.querySelector('.products-page');
  if (productsPage) {
    productsPage.style.display = 'block';
    productsPage.style.opacity = '1';
    productsPage.style.transform = 'none';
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

// Block 27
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

// Block 28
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

// Block 29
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

// Block 30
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

// Block 31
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

// Block 32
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
        const originalHideProductsPage = window.hideProductsPage;
        
        if (!originalHideProductsPage) return;
        
        window.hideProductsPage = function() {
            console.log('');
            
            const productsPage = document.getElementById('products-page');
            const mainPage = document.querySelector('.main-page');
            
            if (productsPage && mainPage) {
                productsPage.setAttribute('closing', 'true');
                mainPage.setAttribute('opening', 'true');
                
                productsPage.style.display = 'none';
                mainPage.style.display = 'block';
                
                const bottomNav = document.querySelector('.bottom-nav');
                if (bottomNav) bottomNav.style.display = 'flex';
                
                document.body.classList.remove('no-swipe');
            }
            
            try {
                return originalHideProductsPage.apply(this, arguments);
            } catch (e) {
                console.log('', e);
            } finally {
                setTimeout(() => {
                    if (productsPage) productsPage.removeAttribute('closing');
                    if (mainPage) mainPage.removeAttribute('opening');
                }, 1000);
            }
        };
    }
    
    function fixStorageBlinking() {
        const originalShowMainPage = window.showMainPage;
        
        if (!originalShowMainPage) return;
        
        window.showMainPage = function() {
            const storagePage = document.getElementById('storage-page');
            const mainPage = document.querySelector('.main-page');
            
            if (storagePage && storagePage.style.display === 'block' && mainPage) {
                console.log('');
                
                storagePage.setAttribute('closing', 'true');
                mainPage.setAttribute('opening', 'true');
                
                storagePage.style.display = 'none';
                mainPage.style.display = 'block';
                
                const bottomNav = document.querySelector('.bottom-nav');
                if (bottomNav) bottomNav.style.display = 'flex';
                
                document.body.classList.remove('no-swipe');
                
                setTimeout(() => {
                    storagePage.removeAttribute('closing');
                    mainPage.removeAttribute('opening');
                }, 1000);
                
                return;
            }
            
            return originalShowMainPage.apply(this, arguments);
        };
    }
    
    
    function interceptCatalogOpening() {
        const originalShowProductsPage = window.showProductsPage;
        
        if (originalShowProductsPage) {
            window.showProductsPage = function() {
                const result = originalShowProductsPage.apply(this, arguments);
                
                
                setTimeout(setupCatalogProtection, 100);
                
                return result;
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

// Block 33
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
            if (isProtectedClick) {
                console.log("");
                isProtectedClick = false;
                return false;
            }
            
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

// Block 34
(() => {
    'use strict';

    const CATALOG = document.getElementById('products-page');
    if (!CATALOG) return;

    const DURATION = 380;
    const EASING = 'cubic-bezier(0.25, 0.8, 0.25, 1)';

    
    const style = document.createElement('style');
    style.id = 'catalog-animation-safe';
    style.textContent = `
        #products-page {
            transition: transform ${DURATION}ms ${EASING}, opacity ${DURATION}ms ease !important;
            will-change: transform, opacity;
        }
    `;
    if (!document.getElementById(style.id)) {
        document.head.appendChild(style);
    }

    
    const originalShow = window.showProductsPage;
    window.showProductsPage = function() {
        
        if (typeof originalShow === 'function') {
            originalShow.apply(this, arguments);
        }

        
        requestAnimationFrame(() => {
            CATALOG.style.transform = 'translateY(0)';
            CATALOG.style.opacity = '1';
        });
    };

    
    const originalHide = window.hideProductsPage;
    window.hideProductsPage = function() {
        
        CATALOG.style.transform = 'translateY(100%)';
        CATALOG.style.opacity = '0';

        
        setTimeout(() => {
            if (typeof originalHide === 'function') {
                originalHide.apply(this, arguments);
            }
        }, DURATION + 50);
    };

    
    document.addEventListener('DOMContentLoaded', () => {
        CATALOG.style.transform = 'translateY(100%)';
        CATALOG.style.opacity = '0';
    });

    console.log("");
})();

// Block 35 - Обработчики свайпа для закрытия каталога отключены - каталог закрывается только через кнопку
// (() => {
//     'use strict';

//     const CATALOG = document.getElementById('products-page');
//     if (!CATALOG) return;

//     const MIN_SWIPE_DISTANCE = window.innerHeight * 0.3; 
//     let startY = 0;
//     let isDragging = false;
//     let allowSwipe = false;

//     
//     CATALOG.addEventListener('touchstart', (e) => {
//         
//         if (CATALOG.scrollTop <= 0) {
//             allowSwipe = true;
//             startY = e.touches[0].clientY;
//             isDragging = true;
//         } else {
//             allowSwipe = false;
//             isDragging = false;
//         }
//     }, { passive: true });

//     
//     CATALOG.addEventListener('touchmove', (e) => {
//         if (!isDragging || !allowSwipe) return;

//         
//         if (CATALOG.scrollTop > 0) {
//             allowSwipe = false;
//             isDragging = false;
//             CATALOG.style.transform = 'translateY(0)';
//             CATALOG.style.opacity = '1';
//             return;
//         }

//         const currentY = e.touches[0].clientY;
//         const diff = currentY - startY;

//         
//         if (diff < 0) {
//             allowSwipe = false;
//             isDragging = false;
//             CATALOG.style.transform = 'translateY(0)';
//             CATALOG.style.opacity = '1';
//             return;
//         }

//         
//         if (diff > 0) {
//             const progress = Math.min(diff / MIN_SWIPE_DISTANCE, 1);
//             CATALOG.style.transform = translateY(`${diff}px`);
//             CATALOG.style.opacity = $`{1 - progress * 0.4}`;
//             e.preventDefault(); 
//         }
//     }, { passive: false });

//     
//     CATALOG.addEventListener('touchend', () => {
//         if (!isDragging || !allowSwipe) {
//             isDragging = false;
//             return;
//         }

//         
//         if (CATALOG.scrollTop > 0) {
//             isDragging = false;
//             allowSwipe = false;
//             CATALOG.style.transition = 'transform 0.3s cubic-bezier(0.4, 0, 0.2, 1), opacity 0.3s ease';
//             CATALOG.style.transform = 'translateY(0)';
//             CATALOG.style.opacity = '1';
//             return;
//         }

//         const diff = parseFloat(CATALOG.style.transform.replace('translateY(', '').replace('px)', '') || 0);

//         if (diff > MIN_SWIPE_DISTANCE) {
//             
//             CATALOG.style.transition = 'transform 0.35s cubic-bezier(0.22, 0.61, 0.36, 1), opacity 0.35s ease';
//             CATALOG.style.transform = 'translateY(100%)';
//             CATALOG.style.opacity = '0';

//             setTimeout(() => {
//                 if (window.hideProductsPage) {
//                     window.hideProductsPage();
//                 }
//             }, 350);
//         } else {
//             
//             CATALOG.style.transition = 'transform 0.3s cubic-bezier(0.4, 0, 0.2, 1), opacity 0.3s ease';
//             CATALOG.style.transform = 'translateY(0)';
//             CATALOG.style.opacity = '1';
//         }

//         isDragging = false;
//         allowSwipe = false;
//     });

    
    const resetSwipe = () => {
        CATALOG.style.transition = '';
        CATALOG.style.transform = 'translateY(0)';
        CATALOG.style.opacity = '1';
    };

    
    const origShow = window.showProductsPage;
    window.showProductsPage = function() {
        if (typeof origShow === 'function') {
            origShow.apply(this, arguments);
        }
        setTimeout(resetSwipe, 100);
    };

    console.log("");
})();

