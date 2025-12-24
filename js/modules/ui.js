// UI module
// Auto-generated from index.html

// Block 1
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

// Block 2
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

// Block 3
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

// Block 4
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

