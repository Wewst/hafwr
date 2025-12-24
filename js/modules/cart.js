// CART module
// Auto-generated from index.html

// Block 1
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

// Block 2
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

// Block 3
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

// Block 4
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

