// API функции для работы с бэкендом

async function makeRequest(url, options = {}) {
    try {
        const response = await fetch(url, {
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json',
                ...options.headers
            },
            ...options
        });
        
        if (!response.ok) {
            throw new Error(`HTTP error ${response.status}`);
        }
        
        return await response.json();
    } catch (error) {
        console.error('❌ Request failed:', error);
        throw error;
    }
}

async function loadBalance(telegramId) {
    console.log("🔄 Loading balance for:", telegramId);
    const res = await fetch(`https://telegram-app-13-1pyg.onrender.com/users/${telegramId}/balance`);
    const data = await res.json();
    console.log("✅ Balance response:", data);
    return data.balance || 0;
}

async function addBalance(telegramId, amount) {
    console.log("➕ Adding balance:", amount, "for", telegramId);
    const res = await fetch(`https://telegram-app-13-1pyg.onrender.com/users/${telegramId}/balance/add`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount })
    });
    const data = await res.json();
    console.log("✅ Add balance response:", data);
    return data.newBalance;
}

async function subtractBalance(telegramId, amount) {
    console.log("➖ Subtracting balance:", amount, "for", telegramId);
    const res = await fetch(`https://telegram-app-13-1pyg.onrender.com/users/${telegramId}/balance/subtract`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount })
    });
    const data = await res.json();
    console.log("✅ Subtract balance response:", data);
    return data.newBalance;
}

