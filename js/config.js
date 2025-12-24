// Конфигурация приложения
const CONFIG = {
    BOT_TOKEN: '8536992465:AAGczzDZOeZV9eRIiKghCBZ6DXyiyMmQW5c',
    WEBAPP_URL: 'https://fd75188bda12.ngrok-free.app'
};

const DEV_MODE = false;

const BACKEND_URL = "https://telegram-app-18-va0x.onrender.com";

const API_ENDPOINTS = {
    CART_ADD: `${BACKEND_URL}/cart/add`,
    CART_GET: `${BACKEND_URL}/cart/get`,
    CART_REMOVE: `${BACKEND_URL}/cart/remove`,
    CART_CLEAR: `${BACKEND_URL}/cart/clear`,
    USER_SAVE: `${BACKEND_URL}/users`,
    BALANCE_ADD: (id) => `${BACKEND_URL}/users/${id}/balance/add`,
    BALANCE_SUB: (id) => `${BACKEND_URL}/users/${id}/balance/subtract`,
    USER_BALANCE: (id) => `${BACKEND_URL}/users/${id}/balance`,
    ORDERS: `${BACKEND_URL}/orders`,
    PRODUCTS: `${BACKEND_URL}/products`
};

// Делаем доступными глобально
window.CONFIG = CONFIG;
window.API_ENDPOINTS = API_ENDPOINTS;
window.BACKEND_URL = BACKEND_URL;

