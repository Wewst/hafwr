// UTILS module
// Auto-generated from index.html

// Block 1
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

// Block 2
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

