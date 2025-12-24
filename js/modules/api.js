// API module
// Auto-generated from index.html

// Block 1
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

