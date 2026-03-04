/**
 * Enhanced Work Calendar Dashboard - Main Logic
 */

document.addEventListener('DOMContentLoaded', () => {
    // --- State ---
    let events = Store.getEvents();
    let todos = Store.getTodos();
    let currentWeekStart = getWeekStart(new Date(2026, 2, 4));
    let currentMonth = new Date(2026, 2, 1);
    let activeFilter = 'all';
    let prodChart = null;

    const DAYS_KO = ['일', '월', '화', '수', '목', '금', '토'];

    // --- Selectors ---
    const weekGrid = document.getElementById('weekGrid');
    const monthGrid = document.getElementById('monthGrid');
    const todoList = document.getElementById('todoList');
    const productivityCanvas = document.getElementById('productivityChart');
    const modal = document.getElementById('modalOverlay');
    const weatherForecast = document.getElementById('weatherForecast');

    // --- Initialization ---
    function init() {
        renderWeek();
        renderTodos();
        initChart();
        setupEventListeners();
        loadMemo();
        initWeather();
    }

    // --- Helpers ---
    function getWeekStart(d) {
        const dt = new Date(d);
        const day = dt.getDay();
        dt.setDate(dt.getDate() - day);
        dt.setHours(0, 0, 0, 0);
        return dt;
    }

    function fmtDate(d) {
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    }

    // --- Rendering ---
    function renderWeek() {
        const days = [];
        for (let i = 0; i < 7; i++) {
            const d = new Date(currentWeekStart);
            d.setDate(d.getDate() + i);
            days.push(d);
        }

        const s = days[0], e = days[6];
        const weekNum = Math.ceil(days[0].getDate() / 7);
        document.getElementById('weekTitle').innerHTML =
            `${days[0].getMonth() + 1}월 ${weekNum}주차 <span>${s.getMonth() + 1}/${s.getDate()} – ${e.getMonth() + 1}/${e.getDate()}</span>`;

        const hours = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19];
        let html = '';

        // Header
        html += `<div class="wg-cell header-cell time-col"></div>`;
        days.forEach(d => {
            const isToday = fmtDate(d) === '2026-03-04';
            html += `<div class="wg-cell header-cell ${isToday ? 'today-col' : ''}">
                <div class="day-name">${DAYS_KO[d.getDay()]}</div>
                <div class="day-num ${isToday ? 'today-num' : ''}">${d.getDate()}</div>
            </div>`;
        });

        // Grid Rows
        hours.forEach(h => {
            const timeStr = `${String(h).padStart(2, '0')}:00`;
            html += `<div class="wg-cell time-col">${timeStr}</div>`;
            days.forEach(d => {
                const isToday = fmtDate(d) === '2026-03-04';
                const dateStr = fmtDate(d);
                const cellEvents = events.filter(ev => {
                    if (ev.date !== dateStr) return false;
                    if (activeFilter !== 'all' && ev.type !== activeFilter) return false;
                    return parseInt(ev.time.split(':')[0]) === h;
                });

                html += `<div class="wg-cell ${isToday ? 'today-col' : ''}">`;
                cellEvents.forEach(ev => {
                    html += `<div class="week-event ${ev.color} ${ev.done ? 'completed' : ''}" onclick="window.openDetail(${ev.id})">
                        <div class="event-time">${ev.time}</div>
                        <div class="event-title">${ev.title}</div>
                    </div>`;
                });
                html += `</div>`;
            });
        });

        weekGrid.innerHTML = html;
        updateStats();
    }

    function renderMonth() {
        const year = currentMonth.getFullYear();
        const month = currentMonth.getMonth();
        document.getElementById('monthTitle').textContent = `${year}년 ${month + 1}월`;

        let html = '';
        DAYS_KO.forEach(d => html += `<div class="wg-cell header-cell" style="min-height:auto; font-size:12px;">${d}</div>`);

        const firstDay = new Date(year, month, 1).getDay();
        const daysInMonth = new Date(year, month + 1, 0).getDate();
        const totalCells = Math.ceil((firstDay + daysInMonth) / 7) * 7;

        for (let i = 0; i < totalCells; i++) {
            const dayNum = i - firstDay + 1;
            const isCurrentMonth = dayNum > 0 && dayNum <= daysInMonth;

            if (isCurrentMonth) {
                const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
                const isToday = dateStr === '2026-03-04';
                const dayEvents = events.filter(ev => ev.date === dateStr);

                html += `<div class="wg-cell ${isToday ? 'today-col' : ''}" style="min-height:100px;">
                    <div class="day-num ${isToday ? 'today-num' : ''}" style="font-size:14px; width:28px; height:28px; margin:0;">${dayNum}</div>
                    ${dayEvents.slice(0, 3).map(ev => `<div class="week-event ${ev.color} ${ev.done ? 'completed' : ''}" style="font-size:10px; padding:2px 4px; margin-top:2px;" onclick="window.openDetail(${ev.id})">${ev.title}</div>`).join('')}
                    ${dayEvents.length > 3 ? `<div style="font-size:10px; color:var(--text-muted);">+${dayEvents.length - 3}더</div>` : ''}
                </div>`;
            } else {
                html += `<div class="wg-cell" style="opacity:0.2; min-height:100px;"></div>`;
            }
        }
        monthGrid.innerHTML = html;
    }

    function renderTodos() {
        const filtered = todos;
        todoList.innerHTML = filtered.map(t => `
            <div class="todo-item">
                <div class="todo-check ${t.done ? 'checked' : ''}" onclick="window.toggleTodo(${t.id})">
                    ${t.done ? '<i class="fas fa-check"></i>' : ''}
                </div>
                <div class="todo-text ${t.done ? 'done' : ''}" style="flex:1; font-size:13px;">${t.text}</div>
                <button class="arrow-btn" style="width:24px; height:24px; font-size:10px; border:none;" onclick="window.deleteTodo(${t.id})">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
        `).join('');

        const done = todos.filter(t => t.done).length;
        document.getElementById('todoCount').textContent = `${done}/${todos.length}`;
        updateStats();
        updateChart();
    }

    // --- Chart ---
    function initChart() {
        const ctx = productivityCanvas.getContext('2d');
        prodChart = new Chart(ctx, {
            type: 'doughnut',
            data: {
                datasets: [{
                    data: [0, 100],
                    backgroundColor: ['#a78bfa', '#2a2f3f'],
                    borderWidth: 0,
                    cutout: '80%'
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { display: false }, tooltip: { enabled: false } }
            }
        });
        updateChart();
    }

    function updateChart() {
        if (!prodChart) return;
        const total = todos.length;
        const done = todos.filter(t => t.done).length;
        const rate = total === 0 ? 0 : Math.round((done / total) * 100);

        prodChart.data.datasets[0].data = [rate, 100 - rate];
        prodChart.update();
        document.getElementById('statRate').textContent = `${rate}%`;
    }

    // --- Stats ---
    function updateStats() {
        const ws = fmtDate(currentWeekStart);
        const we = new Date(currentWeekStart);
        we.setDate(we.getDate() + 6);
        const weS = fmtDate(we);

        const weekEvs = events.filter(ev => ev.date >= ws && ev.date <= weS);
        const imminent = events.filter(ev => ev.type === 'deadline' && (new Date(ev.date) - new Date('2026-03-04')) / (1000 * 60 * 60 * 24) <= 3);

        document.getElementById('statEvents').textContent = weekEvs.length;
        document.getElementById('statTodos').textContent = todos.filter(t => !t.done).length;
        document.getElementById('statDeadlines').textContent = imminent.length;
    }

    // --- Actions ---
    let selectedEventId = null;
    const detailModal = document.getElementById('detailModalOverlay');

    window.openDetail = (id) => {
        const ev = events.find(e => e.id === id);
        if (!ev) return;
        selectedEventId = id;
        document.getElementById('detailTitle').textContent = ev.title;
        document.getElementById('detailDateTime').innerHTML = `<i class="far fa-calendar"></i> ${ev.date} <i class="far fa-clock"></i> ${ev.time}`;
        document.getElementById('detailNote').textContent = ev.note || '메모가 없습니다.';

        const btnText = document.getElementById('completeBtnText');
        const btn = document.getElementById('completeEventBtn');
        if (ev.done) {
            btnText.textContent = '완료 취소';
            btn.style.background = 'var(--surface2)';
            btn.style.color = 'var(--text)';
        } else {
            btnText.textContent = '완료 처리';
            btn.style.background = 'var(--green)';
            btn.style.color = '#0d0f14';
        }

        detailModal.classList.add('open');
    };

    window.toggleEventComplete = () => {
        const ev = events.find(e => e.id === selectedEventId);
        if (ev) {
            ev.done = !ev.done;
            Store.saveEvents(events);
            detailModal.classList.remove('open');
            renderWeek();
            if (document.getElementById('view-month').classList.contains('active')) renderMonth();
        }
    };

    window.toggleTodo = (id) => {
        const t = todos.find(t => t.id === id);
        if (t) t.done = !t.done;
        Store.saveTodos(todos);
        renderTodos();
    };

    window.deleteTodo = (id) => {
        todos = todos.filter(t => t.id !== id);
        Store.saveTodos(todos);
        renderTodos();
    };

    window.deleteEvent = (id) => {
        const targetId = id || selectedEventId;
        if (!confirm('일정을 삭제하시겠습니까?')) return;
        events = events.filter(ev => ev.id !== targetId);
        Store.saveEvents(events);
        detailModal.classList.remove('open');
        renderWeek();
        if (document.getElementById('view-month').classList.contains('active')) renderMonth();
    };

    function setupEventListeners() {
        // Tab switching
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
                document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
                btn.classList.add('active');
                document.getElementById(`view-${btn.dataset.view}`).classList.add('active');
                if (btn.dataset.view === 'month') renderMonth();
            });
        });

        // Filter chips
        document.querySelectorAll('.filter-chip').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.filter-chip').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                activeFilter = btn.dataset.filter;
                renderWeek();
            });
        });

        // Week Nav
        document.getElementById('prevWeekBtn').onclick = () => { currentWeekStart.setDate(currentWeekStart.getDate() - 7); renderWeek(); };
        document.getElementById('nextWeekBtn').onclick = () => { currentWeekStart.setDate(currentWeekStart.getDate() + 7); renderWeek(); };
        document.getElementById('todayWeekBtn').onclick = () => { currentWeekStart = getWeekStart(new Date(2026, 2, 4)); renderWeek(); };

        // Month Nav
        document.getElementById('prevMonthBtn').onclick = () => { currentMonth.setMonth(currentMonth.getMonth() - 1); renderMonth(); };
        document.getElementById('nextMonthBtn').onclick = () => { currentMonth.setMonth(currentMonth.getMonth() + 1); renderMonth(); };
        document.getElementById('todayMonthBtn').onclick = () => { currentMonth = new Date(2026, 2, 1); renderMonth(); };

        // Memo
        document.getElementById('memoArea').addEventListener('input', (e) => {
            Store.saveMemo(e.target.value);
        });

        // Search
        document.getElementById('searchInput').addEventListener('input', (e) => {
            const val = e.target.value.toLowerCase();
            if (!val) {
                events = Store.getEvents();
            } else {
                events = Store.getEvents().filter(ev => ev.title.toLowerCase().includes(val) || ev.note?.toLowerCase().includes(val));
            }
            renderWeek();
            if (document.getElementById('view-month').classList.contains('active')) renderMonth();
        });

        // Add Todo
        document.getElementById('addTodoBtn').onclick = () => {
            const text = document.getElementById('todoInput').value.trim();
            if (!text) return;
            todos.push({ id: Date.now(), text, done: false });
            Store.saveTodos(todos);
            document.getElementById('todoInput').value = '';
            renderTodos();
        };

        // Detail Modal
        document.getElementById('completeEventBtn').onclick = window.toggleEventComplete;
        document.getElementById('deleteEventBtn').onclick = () => window.deleteEvent();
        document.getElementById('closeDetailBtn').onclick = () => detailModal.classList.remove('open');
        detailModal.onclick = (e) => { if (e.target === detailModal) detailModal.classList.remove('open'); };

        // Add Event Modal
        document.getElementById('openModalBtn').onclick = () => modal.classList.add('open');
        document.getElementById('closeModalBtn').onclick = () => modal.classList.remove('open');
        document.getElementById('saveEventBtn').onclick = () => {
            const title = document.getElementById('evTitle').value.trim();
            if (!title) return;
            events.push({
                id: Date.now(),
                title,
                date: document.getElementById('evDate').value || '2026-03-04',
                time: document.getElementById('evTime').value || '09:00',
                type: document.getElementById('evType').value,
                color: document.getElementById('evColor').value,
                note: '',
                done: false
            });
            Store.saveEvents(events);
            modal.classList.remove('open');
            renderWeek();
            if (document.getElementById('view-month').classList.contains('active')) renderMonth();
        };
    }

    function loadMemo() {
        document.getElementById('memoArea').value = Store.getMemo();
    }

    // --- Weather ---
    async function initWeather() {
        try {
            // Default to Seoul coordinates
            const lat = 37.5665;
            const lon = 126.9780;

            const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true&daily=weathercode,temperature_2m_max&timezone=auto`;
            const resp = await fetch(url);
            const data = await resp.json();

            updateWeatherUI(data);
        } catch (e) {
            console.error("Weather fetch failed:", e);
            document.getElementById('currentDesc').textContent = "날씨 정보를 가져올 수 없습니다.";
        }
    }

    function updateWeatherUI(data) {
        const current = data.current_weather;
        const daily = data.daily;

        const weatherMap = {
            0: { icon: '☀️', desc: '맑음' },
            1: { icon: '🌤️', desc: '대체로 맑음' },
            2: { icon: '⛅', desc: '부분적으로 흐림' },
            3: { icon: '☁️', desc: '흐림' },
            45: { icon: '🌫️', desc: '안개' },
            48: { icon: '🌫️', desc: '서리 안개' },
            51: { icon: '🌦️', desc: '가벼운 이슬비' },
            61: { icon: '🌧️', desc: '약한 비' },
            63: { icon: '🌧️', desc: '비' },
            71: { icon: '❄️', desc: '약한 눈' },
            73: { icon: '❄️', desc: '눈' },
            95: { icon: '⛈️', desc: '뇌우' }
        };

        const currentInfo = weatherMap[current.weathercode] || { icon: '🌡️', desc: '정보 없음' };

        document.getElementById('currentWeatherIcon').textContent = currentInfo.icon;
        document.getElementById('currentTemp').textContent = `${Math.round(current.temperature)}°C`;
        document.getElementById('currentDesc').textContent = currentInfo.desc;

        // Forecast
        let forecastHtml = '';
        for (let i = 0; i < 5; i++) {
            const date = new Date(daily.time[i]);
            const dayName = DAYS_KO[date.getDay()];
            const info = weatherMap[daily.weathercode[i]] || { icon: '🌡️' };

            forecastHtml += `
                <div class="forecast-day">
                    <div class="f-date">${dayName}</div>
                    <div class="f-icon">${info.icon}</div>
                    <div class="f-temp">${Math.round(daily.temperature_2m_max[i])}°</div>
                </div>
            `;
        }
        weatherForecast.innerHTML = forecastHtml;
    }

    init();
});
