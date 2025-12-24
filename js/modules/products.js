// PRODUCTS module
// Auto-generated from index.html

// Block 1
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

// Block 2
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

// Block 3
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
                // Проверка: если каталог открыт недавно и нет прокрутки - блокируем закрытие
                const timeSinceOpen = Date.now() - (window.catalogOpenTime || 0);
                const feed = document.getElementById('productsFeed');
                const feedScroll = feed ? Math.round(feed.scrollTop || 0) : 0;
                const protectionTime = window.CATALOG_OPEN_PROTECTION_TIME || 500;
                
                if (timeSinceOpen < protectionTime && feedScroll <= 1 && !window.catalogHasScrolled) {
                    console.log("🚫 Блокируем закрытие каталога свайпом - недавно открыт и нет прокрутки");
                    return;
                }
                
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
            
            // Проверка: если каталог открыт недавно и нет прокрутки - блокируем обработку жестов
            const timeSinceOpen = Date.now() - (window.catalogOpenTime || 0);
            const feed = document.getElementById('productsFeed');
            const feedScroll = feed ? Math.round(feed.scrollTop || 0) : 0;
            const currentPage = getCurrentPage();
            const protectionTime = window.CATALOG_OPEN_PROTECTION_TIME || 500;
            
            if (currentPage === 'products' && timeSinceOpen < protectionTime && feedScroll <= 1 && !window.catalogHasScrolled) {
                // Если клик на защищенные элементы каталога - разрешаем
                const protectedSelectors = [
                    '.search-input', '.search-container', '.filter-chip', '.category-item',
                    '.filters-compact', '.catalog-nav', '.product-card', '.product-card-ios',
                    '.shop-card', 'button', 'input', 'select', 'a', 'label', '#searchInputProducts'
                ];
                const isProtected = protectedSelectors.some(sel => e.target.closest(sel));
                
                if (!isProtected) {
                    console.log("🚫 Блокируем обработку жестов - каталог недавно открыт");
                    return;
                }
            }
            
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
            
            // Проверка: если каталог открыт недавно и нет прокрутки - блокируем обработку жестов
            const timeSinceOpen = Date.now() - (window.catalogOpenTime || 0);
            const feed = document.getElementById('productsFeed');
            const feedScroll = feed ? Math.round(feed.scrollTop || 0) : 0;
            const currentPage = getCurrentPage();
            const protectionTime = window.CATALOG_OPEN_PROTECTION_TIME || 500;
            
            if (currentPage === 'products' && timeSinceOpen < protectionTime && feedScroll <= 1 && !window.catalogHasScrolled) {
                const protectedSelectors = [
                    '.search-input', '.search-container', '.filter-chip', '.category-item',
                    '.filters-compact', '.catalog-nav', '.product-card', '.product-card-ios',
                    '.shop-card', 'button', 'input', 'select', 'a', 'label', '#searchInputProducts'
                ];
                const isProtected = protectedSelectors.some(sel => e.target.closest(sel));
                
                if (!isProtected) {
                    gesture.isSwiping = false;
                    return;
                }
            }
            
            gesture.currentX = e.touches[0].clientX;
            gesture.currentY = e.touches[0].clientY;
        });
        
        document.addEventListener('touchend', function(e) {
            if (!gesture.isSwiping) return;
            
            // Проверка: если каталог открыт недавно и нет прокрутки - блокируем обработку жестов
            const timeSinceOpen = Date.now() - (window.catalogOpenTime || 0);
            const feed = document.getElementById('productsFeed');
            const feedScroll = feed ? Math.round(feed.scrollTop || 0) : 0;
            const currentPage = getCurrentPage();
            const protectionTime = window.CATALOG_OPEN_PROTECTION_TIME || 500;
            
            if (currentPage === 'products' && timeSinceOpen < protectionTime && feedScroll <= 1 && !window.catalogHasScrolled) {
                const protectedSelectors = [
                    '.search-input', '.search-container', '.filter-chip', '.category-item',
                    '.filters-compact', '.catalog-nav', '.product-card', '.product-card-ios',
                    '.shop-card', 'button', 'input', 'select', 'a', 'label', '#searchInputProducts'
                ];
                const isProtected = protectedSelectors.some(sel => e.target.closest(sel));
                
                if (!isProtected) {
                    gesture.isSwiping = false;
                    gesture.gestureCompleted = false;
                    return;
                }
            }
            
            endSwipe();
        });

        document.addEventListener('touchcancel', function(e) {
            if (!gesture.isSwiping) return;
            
            // Проверка: если каталог открыт недавно и нет прокрутки - блокируем обработку жестов
            const timeSinceOpen = Date.now() - (window.catalogOpenTime || 0);
            const feed = document.getElementById('productsFeed');
            const feedScroll = feed ? Math.round(feed.scrollTop || 0) : 0;
            const currentPage = getCurrentPage();
            const protectionTime = window.CATALOG_OPEN_PROTECTION_TIME || 500;
            
            if (currentPage === 'products' && timeSinceOpen < protectionTime && feedScroll <= 1 && !window.catalogHasScrolled) {
                gesture.isSwiping = false;
                gesture.gestureCompleted = false;
                return;
            }
            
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
                // ЗАЩИТА ТОЛЬКО ДЛЯ СВАЙПА - здесь не проверяем, разрешаем закрытие
                // Защита работает только в обработчиках touchstart/touchend для свайпа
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

