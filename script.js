let transactions = [];
let income = [];
let savings = { name: '', target: 0, current: 0 };
let reminders = [];
let categories = ['Food', 'Transport', 'Shopping', 'Bills', 'Entertainment', 'Health', 'Education', 'Other'];

function init() {
    loadData();
    setupEvents();
    setDates();
    updateCategories();
    render();
}

function setupEvents() {
    document.getElementById('transactionForm').addEventListener('submit', addExpense);
    document.getElementById('incomeForm').addEventListener('submit', addIncome);
    document.getElementById('setGoalBtn').addEventListener('click', setSavingsGoal);
    document.getElementById('addReminderBtn').addEventListener('click', addReminder);
    document.getElementById('themeBtn').addEventListener('click', toggleTheme);
    document.getElementById('statsBtn').addEventListener('click', showStats);
    document.getElementById('exportBtn').addEventListener('click', exportData);
    document.getElementById('clearBtn').addEventListener('click', clearAll);
    document.getElementById('filterType').addEventListener('change', render);
    document.getElementById('filterCategory').addEventListener('change', render);
    document.getElementById('searchBox').addEventListener('input', render);
    document.getElementById('receipt').addEventListener('change', handleFileUpload);

    document.querySelectorAll('.tab').forEach(tab => {
        tab.addEventListener('click', () => switchTab(tab.dataset.tab));
    });

    checkReminders();
    setInterval(checkReminders, 60000);
}

function setDates() {
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('date').value = today;
    document.getElementById('incomeDate').value = today;
}

function switchTab(tab) {
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
    document.querySelector(`[data-tab="${tab}"]`).classList.add('active');
    document.querySelector(`[data-content="${tab}"]`).classList.add('active');
}

function addExpense(e) {
    e.preventDefault();

    const expense = {
        id: Date.now(),
        type: 'expense',
        title: document.getElementById('title').value.trim(),
        amount: parseFloat(document.getElementById('amount').value),
        category: document.getElementById('category').value,
        date: document.getElementById('date').value,
        notes: document.getElementById('notes').value.trim(),
        recurring: document.getElementById('recurring').checked,
        receipt: document.getElementById('receipt').dataset.file || null
    };

    if (!expense.title || expense.amount <= 0) {
        toast('Please enter valid details', 'error');
        return;
    }

    transactions.unshift(expense);
    saveData();
    render();
    e.target.reset();
    setDates();
    toast('Expense added successfully!');
}

function addIncome(e) {
    e.preventDefault();

    const incomeItem = {
        id: Date.now(),
        type: 'income',
        title: document.getElementById('incomeTitle').value.trim(),
        amount: parseFloat(document.getElementById('incomeAmount').value),
        category: document.getElementById('incomeCategory').value,
        date: document.getElementById('incomeDate').value,
        notes: document.getElementById('incomeNotes').value.trim()
    };

    if (!incomeItem.title || incomeItem.amount <= 0) {
        toast('Please enter valid details', 'error');
        return;
    }

    income.unshift(incomeItem);
    saveData();
    render();
    e.target.reset();
    setDates();
    toast('Income added successfully!');
}

function deleteTransaction(id, type) {
    if (!confirm('Delete this transaction?')) return;

    if (type === 'expense') {
        transactions = transactions.filter(t => t.id !== id);
    } else {
        income = income.filter(i => i.id !== id);
    }

    saveData();
    render();
    toast('Deleted successfully');
}

function setSavingsGoal() {
    const name = document.getElementById('goalName').value.trim();
    const amount = parseFloat(document.getElementById('goalAmount').value);

    if (!name || amount <= 0) {
        toast('Enter valid goal details', 'error');
        return;
    }

    savings = { name, target: amount, current: savings.current || 0 };
    saveData();
    render();
    toast('Savings goal set!');
}

function addReminder() {
    const name = document.getElementById('reminderName').value.trim();
    const amount = parseFloat(document.getElementById('reminderAmount').value);
    const date = document.getElementById('reminderDate').value;

    if (!name || !amount || !date) {
        toast('Fill all reminder fields', 'error');
        return;
    }

    reminders.push({ id: Date.now(), name, amount, date });
    saveData();
    renderReminders();
    document.getElementById('reminderName').value = '';
    document.getElementById('reminderAmount').value = '';
    document.getElementById('reminderDate').value = '';
    toast('Reminder added!');
}

function deleteReminder(id) {
    reminders = reminders.filter(r => r.id !== id);
    saveData();
    renderReminders();
}

function checkReminders() {
    const today = new Date().toDateString();
    reminders.forEach(r => {
        const reminderDate = new Date(r.date).toDateString();
        if (reminderDate === today) {
            toast(`Reminder: ${r.name} - ₹${r.amount}`, 'warning');
        }
    });
}

function render() {
    renderStats();
    renderTransactions();
    renderCategoryChart();
    renderWeeklyChart();
    renderSavingsGoal();
    renderReminders();
}

function renderStats() {
    const totalInc = income.reduce((sum, i) => sum + i.amount, 0);
    const totalExp = transactions.reduce((sum, t) => sum + t.amount, 0);
    const balance = totalInc - totalExp;

    document.getElementById('totalIncome').textContent = `₹${totalInc.toFixed(2)}`;
    document.getElementById('totalExpenses').textContent = `₹${totalExp.toFixed(2)}`;
    document.getElementById('netBalance').textContent = `₹${balance.toFixed(2)}`;
    document.getElementById('savingsProgress').textContent = `₹${savings.current || 0}`;
}

function renderTransactions() {
    const container = document.getElementById('transactionsList');
    const filterType = document.getElementById('filterType').value;
    const filterCat = document.getElementById('filterCategory').value;
    const search = document.getElementById('searchBox').value.toLowerCase();

    let all = [];
    if (filterType === 'all' || filterType === 'expense') {
        all = [...all, ...transactions];
    }
    if (filterType === 'all' || filterType === 'income') {
        all = [...all, ...income];
    }

    all = all.filter(t => {
        const matchSearch = t.title.toLowerCase().includes(search);
        const matchCat = !filterCat || t.category === filterCat;
        return matchSearch && matchCat;
    });

    all.sort((a, b) => new Date(b.date) - new Date(a.date));

    if (all.length === 0) {
        container.innerHTML = '<div class="empty-state"><p>No transactions found</p></div>';
        return;
    }

    container.innerHTML = all.map(t => `
        <div class="transaction-item">
            <div class="transaction-info">
                <h4>${clean(t.title)}</h4>
                <div class="transaction-meta">
                    <span>${t.category}</span>
                    <span>${formatDate(t.date)}</span>
                    ${t.recurring ? '<span>🔁 Recurring</span>' : ''}
                    ${t.receipt ? '<span>📎 Receipt</span>' : ''}
                </div>
                ${t.notes ? `<p style="font-size: 0.85rem; color: var(--text-dim); margin-top: 0.3rem;">${clean(t.notes)}</p>` : ''}
            </div>
            <div class="transaction-amount ${t.type}">${t.type === 'income' ? '+' : '-'}₹${t.amount.toFixed(2)}</div>
            <div class="transaction-actions">
                <button class="delete-icon" onclick="deleteTransaction(${t.id}, '${t.type}')">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <polyline points="3 6 5 6 21 6"></polyline>
                        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"></path>
                    </svg>
                </button>
            </div>
        </div>
    `).join('');
}

function renderCategoryChart() {
    const container = document.getElementById('categoryChart');
    const cats = {};
    const total = transactions.reduce((sum, t) => sum + t.amount, 0);

    transactions.forEach(t => {
        cats[t.category] = (cats[t.category] || 0) + t.amount;
    });

    if (Object.keys(cats).length === 0) {
        container.innerHTML = '<div class="empty-state"><p>No data</p></div>';
        return;
    }

    container.innerHTML = Object.entries(cats)
        .sort((a, b) => b[1] - a[1])
        .map(([cat, amt]) => {
            const percent = ((amt / total) * 100).toFixed(1);
            return `
                <div class="category-item">
                    <div class="category-header">
                        <div class="category-name">${cat}</div>
                        <div class="category-amount">₹${amt.toFixed(0)}</div>
                    </div>
                    <div class="category-bar">
                        <div class="category-fill" style="width: ${percent}%"></div>
                    </div>
                    <div style="font-size: 0.85rem; color: var(--text-dim); margin-top: 0.4rem;">${percent}%</div>
                </div>
            `;
        }).join('');
}

function renderWeeklyChart() {
    const canvas = document.getElementById('weeklyChart');
    const ctx = canvas.getContext('2d');
    const w = canvas.width = canvas.offsetWidth * 2;
    const h = canvas.height = 500;

    ctx.clearRect(0, 0, w, h);

    const last7Days = [...Array(7)].map((_, i) => {
        const d = new Date();
        d.setDate(d.getDate() - (6 - i));
        return d.toISOString().split('T')[0];
    });

    const data = last7Days.map(date => {
        return transactions.filter(t => t.date === date).reduce((sum, t) => sum + t.amount, 0);
    });

    const max = Math.max(...data, 1);
    const barWidth = w / data.length * 0.6;
    const gap = w / data.length * 0.4;

    data.forEach((val, i) => {
        const barHeight = (val / max) * (h - 80);
        const x = i * (barWidth + gap) + gap / 2;
        const y = h - barHeight - 40;

        const gradient = ctx.createLinearGradient(x, y, x, h - 40);
        gradient.addColorStop(0, '#00d4ff');
        gradient.addColorStop(1, '#b794f6');

        ctx.fillStyle = gradient;
        ctx.fillRect(x, y, barWidth, barHeight);

        ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
        ctx.font = '24px Inter';
        ctx.textAlign = 'center';
        ctx.fillText(new Date(last7Days[i]).getDate(), x + barWidth / 2, h - 10);
    });
}

function renderSavingsGoal() {
    const progress = document.getElementById('goalProgress').querySelector('.progress-fill');
    const text = document.getElementById('goalText');

    if (savings.target > 0) {
        const percent = Math.min((savings.current / savings.target) * 100, 100);
        progress.style.width = `${percent}%`;
        text.textContent = `${savings.name}: ₹${savings.current} / ₹${savings.target} (${percent.toFixed(1)}%)`;
    } else {
        progress.style.width = '0%';
        text.textContent = 'No goal set';
    }
}

function renderReminders() {
    const container = document.getElementById('remindersList');
    
    if (reminders.length === 0) {
        container.innerHTML = '<p style="color: var(--text-dim); font-size: 0.85rem;">No reminders</p>';
        return;
    }

    container.innerHTML = reminders.map(r => `
        <div class="reminder-item">
            <div>
                <div style="font-weight: 600;">${clean(r.name)}</div>
                <div style="font-size: 0.85rem; color: var(--text-dim);">₹${r.amount} - ${formatDate(r.date)}</div>
            </div>
            <button class="delete-icon" onclick="deleteReminder(${r.id})" style="width: 30px; height: 30px;">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <line x1="18" y1="6" x2="6" y2="18"></line>
                    <line x1="6" y1="6" x2="18" y2="18"></line>
                </svg>
            </button>
        </div>
    `).join('');
}

function updateCategories() {
    const select = document.getElementById('filterCategory');
    const allCats = [...new Set([...transactions.map(t => t.category)])];
    
    select.innerHTML = '<option value="">All Categories</option>' + 
        allCats.map(c => `<option value="${c}">${c}</option>`).join('');
}

function handleFileUpload(e) {
    const file = e.target.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = (ev) => {
            document.getElementById('receipt').dataset.file = ev.target.result;
            document.getElementById('fileName').textContent = file.name;
        };
        reader.readAsDataURL(file);
    }
}

function showStats() {
    const modal = document.getElementById('modal');
    const body = document.getElementById('modalBody');

    const totalInc = income.reduce((sum, i) => sum + i.amount, 0);
    const totalExp = transactions.reduce((sum, t) => sum + t.amount, 0);
    const avgDaily = (totalExp / 30).toFixed(2);
    const highestExp = transactions.length > 0 ? Math.max(...transactions.map(t => t.amount)) : 0;

    body.innerHTML = `
        <h2 style="margin-bottom: 1.5rem;">Statistics Dashboard</h2>
        <div style="display: grid; gap: 1rem;">
            <div style="padding: 1rem; background: rgba(255,255,255,0.03); border: 1px solid var(--glass-border); border-radius: 12px;">
                <p style="color: var(--text-dim); margin-bottom: 0.5rem;">Total Transactions</p>
                <h3>${transactions.length + income.length}</h3>
            </div>
            <div style="padding: 1rem; background: rgba(255,255,255,0.03); border: 1px solid var(--glass-border); border-radius: 12px;">
                <p style="color: var(--text-dim); margin-bottom: 0.5rem;">Average Daily Spending</p>
                <h3>₹${avgDaily}</h3>
            </div>
            <div style="padding: 1rem; background: rgba(255,255,255,0.03); border: 1px solid var(--glass-border); border-radius: 12px;">
                <p style="color: var(--text-dim); margin-bottom: 0.5rem;">Highest Expense</p>
                <h3>₹${highestExp.toFixed(2)}</h3>
            </div>
            <div style="padding: 1rem; background: rgba(255,255,255,0.03); border: 1px solid var(--glass-border); border-radius: 12px;">
                <p style="color: var(--text-dim); margin-bottom: 0.5rem;">Savings Rate</p>
                <h3>${totalInc > 0 ? (((totalInc - totalExp) / totalInc) * 100).toFixed(1) : 0}%</h3>
            </div>
        </div>
    `;

    modal.classList.add('active');
    document.querySelector('.modal-close').onclick = () => modal.classList.remove('active');
}

function exportData() {
    const allData = [
        ['Type', 'Title', 'Amount', 'Category', 'Date', 'Notes'],
        ...transactions.map(t => ['Expense', t.title, t.amount, t.category, t.date, t.notes || '']),
        ...income.map(i => ['Income', i.title, i.amount, i.category, i.date, i.notes || ''])
    ];

    const csv = allData.map(row => row.map(cell => `"${cell}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `trakify_export_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast('Data exported!');
}

function clearAll() {
    if (!confirm('Delete ALL data? This cannot be undone!')) return;
    
    transactions = [];
    income = [];
    savings = { name: '', target: 0, current: 0 };
    reminders = [];
    saveData();
    render();
    toast('All data cleared');
}

function toggleTheme() {
    const current = document.documentElement.getAttribute('data-theme');
    const newTheme = current === 'light' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('trakify_theme', newTheme);
}

function saveData() {
    localStorage.setItem('trakify_transactions', JSON.stringify(transactions));
    localStorage.setItem('trakify_income', JSON.stringify(income));
    localStorage.setItem('trakify_savings', JSON.stringify(savings));
    localStorage.setItem('trakify_reminders', JSON.stringify(reminders));
}

function loadData() {
    try {
        transactions = JSON.parse(localStorage.getItem('trakify_transactions')) || [];
        income = JSON.parse(localStorage.getItem('trakify_income')) || [];
        savings = JSON.parse(localStorage.getItem('trakify_savings')) || { name: '', target: 0, current: 0 };
        reminders = JSON.parse(localStorage.getItem('trakify_reminders')) || [];
    } catch (e) {
        console.error('Error loading data:', e);
    }
}

function toast(msg, type = 'success') {
    const t = document.getElementById('toast');
    t.textContent = msg;
    t.style.borderLeft = type === 'error' ? '3px solid var(--danger)' : '3px solid var(--success)';
    t.classList.add('show');
    setTimeout(() => t.classList.remove('show'), 3000);
}

function formatDate(d) {
    return new Date(d + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

function clean(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
}

const theme = localStorage.getItem('trakify_theme') || 'dark';
document.documentElement.setAttribute('data-theme', theme);

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}
