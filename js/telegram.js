// Работа с Telegram WebApp

function initTelegramWebApp() {
    if (window.Telegram && Telegram.WebApp) {
        const tg = Telegram.WebApp;
        
        tg.ready();
        tg.expand();
        
        // Настройки полноэкранного режима (обернуто в try-catch для совместимости с версией 6.0)
        try {
            if (typeof tg.setHeaderColor === 'function') {
                tg.setHeaderColor('#000000');
            }
        } catch (e) {
            // Игнорируем ошибки для версий, которые не поддерживают этот метод
        }
        try {
            if (typeof tg.setBackgroundColor === 'function') {
                tg.setBackgroundColor('#000000');
            }
        } catch (e) {
            // Игнорируем ошибки для версий, которые не поддерживают этот метод
        }
        
        if (tg.MainButton) {
            tg.MainButton.hide();
        }
        
        return tg;
    }
    return null;
}

function getTelegramUser() {
    if (window.Telegram && Telegram.WebApp) {
        const tg = Telegram.WebApp;
        let user = tg.initDataUnsafe?.user;
        
        // Фолбэк: если user нет, но есть chat (запуск из группы/канала)
        if (!user && tg.initDataUnsafe?.chat?.id) {
            user = {
                id: tg.initDataUnsafe.chat.id,
                first_name: tg.initDataUnsafe.chat.title || 'Чат',
                username: tg.initDataUnsafe.chat.username || 'chat'
            };
        }
        
        // Если пользователь не найден в initDataUnsafe, пробуем парсить initData
        if (!user && tg.initData) {
            try {
                const params = new URLSearchParams(tg.initData);
                const userParam = params.get('user');
                if (userParam) {
                    user = JSON.parse(decodeURIComponent(userParam));
                }
            } catch (e) {
                console.error('Ошибка парсинга initData в getTelegramUser:', e);
            }
        }

        // Старый формат: Telegram.WebView.initParams.tgWebAppData
        if (!user) {
            try {
                const legacyRaw = window.Telegram?.WebView?.initParams?.tgWebAppData;
                if (legacyRaw) {
                    const params = new URLSearchParams(legacyRaw);
                    const userParam = params.get('user');
                    if (userParam) {
                        user = JSON.parse(decodeURIComponent(userParam));
                    }
                }
            } catch (e) {
                console.error('Ошибка парсинга legacy tgWebAppData:', e);
            }
        }

        // Фолбэк: ищем tgWebAppData в hash/query
        if (!user) {
            try {
                const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
                const searchParams = new URLSearchParams(window.location.search.replace(/^\?/, ''));
                const rawData = hashParams.get('tgWebAppData') || searchParams.get('tgWebAppData');
                if (rawData) {
                    const params = new URLSearchParams(rawData);
                    const userParam = params.get('user');
                    if (userParam) {
                        user = JSON.parse(decodeURIComponent(userParam));
                    }
                }
            } catch (e) {
                console.error('Ошибка парсинга tgWebAppData:', e);
            }
        }
        
        return user;
    }
    return null;
}

