/**
 * Enhanced Work Calendar Dashboard - Persistence Layer
 * Handles all localStorage operations
 */

const STORAGE_KEYS = {
    EVENTS: 'calendar_dashboard_events',
    TODOS: 'calendar_dashboard_todos',
    MEMO: 'calendar_dashboard_memo',
    SETTINGS: 'calendar_dashboard_settings'
};

const Store = {
    // --- Events ---
    getEvents() {
        const data = localStorage.getItem(STORAGE_KEYS.EVENTS);
        if (!data) {
            // Return initial sample data if empty
            return [
                { id: 1, title: '팀 주간 미팅', date: '2026-03-02', time: '10:00', type: 'meeting', color: 'blue', note: '' },
                { id: 2, title: '디자인 리뷰', date: '2026-03-03', time: '14:00', type: 'meeting', color: 'purple', note: '' },
                { id: 3, title: '기획안 제출', date: '2026-03-04', time: '17:00', type: 'deadline', color: 'orange', note: '초안 완성 필요' },
                { id: 4, title: '1:1 면담', date: '2026-03-04', time: '11:00', type: 'meeting', color: 'green', note: '' }
            ];
        }
        return JSON.parse(data);
    },

    saveEvents(events) {
        localStorage.setItem(STORAGE_KEYS.EVENTS, JSON.stringify(events));
    },

    // --- Todos ---
    getTodos() {
        const data = localStorage.getItem(STORAGE_KEYS.TODOS);
        if (!data) {
            return [
                { id: 1, text: '기획안 초안 작성', priority: 'high', tag: 'project', done: false },
                { id: 2, text: '팀 미팅 자료 준비', priority: 'high', tag: 'meeting', done: false },
                { id: 3, text: '이메일 답장', priority: 'mid', tag: 'personal', done: true }
            ];
        }
        return JSON.parse(data);
    },

    saveTodos(todos) {
        localStorage.setItem(STORAGE_KEYS.TODOS, JSON.stringify(todos));
    },

    // --- Memo ---
    getMemo() {
        return localStorage.getItem(STORAGE_KEYS.MEMO) || "";
    },

    saveMemo(text) {
        localStorage.setItem(STORAGE_KEYS.MEMO, text);
    },

    // --- Export/Import ---
    exportData() {
        const data = {
            events: this.getEvents(),
            todos: this.getTodos(),
            memo: this.getMemo(),
            exportedAt: new Date().toISOString()
        };
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `dashboard_backup_${new Date().toISOString().slice(0, 10)}.json`;
        a.click();
        URL.revokeObjectURL(url);
    },

    importData(jsonString) {
        try {
            const data = JSON.parse(jsonString);
            if (data.events) this.saveEvents(data.events);
            if (data.todos) this.saveTodos(data.todos);
            if (data.memo) this.saveMemo(data.memo);
            return true;
        } catch (e) {
            console.error("Import failed:", e);
            return false;
        }
    }
};

window.Store = Store;
