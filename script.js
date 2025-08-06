// Transaction classes (equivalent to Python classes)
class Transaction {
    constructor(name, amount, date, category) {
        this.id = this.generateId();
        this.name = name;
        this.amount = parseFloat(amount);
        this.date = date;
        this.category = category;
        this.type = this.constructor.name;
    }

    generateId() {
        return 'id_' + Math.random().toString(36).substr(2, 9);
    }

    toDict() {
        return {
            id: this.id,
            name: this.name,
            amount: this.amount,
            date: this.date,
            category: this.category,
            type: this.type
        };
    }
}

class FoodTransaction extends Transaction {
    constructor(name, amount, date, category, mealType, location) {
        super(name, amount, date, category);
        this.mealType = mealType;
        this.location = location;
    }

    toDict() {
        const data = super.toDict();
        data.mealType = this.mealType;
        data.location = this.location;
        return data;
    }
}

class DeliveryTransaction extends Transaction {
    constructor(name, amount, date, category, mode, distance) {
        super(name, amount, date, category);
        this.mode = mode;
        this.distance = parseFloat(distance);
    }

    toDict() {
        const data = super.toDict();
        data.mode = this.mode;
        data.distance = this.distance;
        return data;
    }
}

// Data management
class ExpenseTracker {
    constructor() {
        this.storageKey = 'expenseTransactions';
        this.transactions = this.loadTransactions();
    }

    loadTransactions() {
        const stored = localStorage.getItem(this.storageKey);
        return stored ? JSON.parse(stored) : [];
    }

    saveTransactions() {
        localStorage.setItem(this.storageKey, JSON.stringify(this.transactions));
    }

    addTransaction(transaction) {
        this.transactions.push(transaction);
        this.saveTransactions();
    }

    updateTransaction(id, updatedData) {
        const index = this.transactions.findIndex(t => t.id === id);
        if (index !== -1) {
            this.transactions[index] = { ...this.transactions[index], ...updatedData };
            this.saveTransactions();
            return true;
        }
        return false;
    }

    deleteTransaction(id) {
        const index = this.transactions.findIndex(t => t.id === id);
        if (index !== -1) {
            this.transactions.splice(index, 1);
            this.saveTransactions();
            return true;
        }
        return false;
    }

    clearAllTransactions() {
        this.transactions = [];
        this.saveTransactions();
    }

    getTransactions() {
        return this.transactions;
    }

    searchTransactions(filters) {
        let filtered = [...this.transactions];

        if (filters.dateRange && filters.startDate && filters.endDate) {
            filtered = filtered.filter(t => {
                const transactionDate = new Date(t.date);
                const startDate = new Date(filters.startDate);
                const endDate = new Date(filters.endDate);
                return transactionDate >= startDate && transactionDate <= endDate;
            });
        }

        if (filters.type) {
            filtered = filtered.filter(t => t.type === filters.type);
        }

        if (filters.category) {
            filtered = filtered.filter(t => 
                t.category.toLowerCase().includes(filters.category.toLowerCase())
            );
        }

        return filtered;
    }

    getStatistics() {
        const transactions = this.transactions;
        
        if (transactions.length === 0) {
            return {
                foodTotal: 0,
                deliveryTotal: 0,
                allTotal: 0,
                avgDaily: 0,
                avgMonthly: 0
            };
        }

        let foodTotal = 0;
        let deliveryTotal = 0;
        let allTotal = 0;
        const dates = new Set();
        const months = new Set();

        transactions.forEach(t => {
            const amount = parseFloat(t.amount);
            allTotal += amount;
            
            if (t.type === 'FoodTransaction') {
                foodTotal += amount;
            } else if (t.type === 'DeliveryTransaction') {
                deliveryTotal += amount;
            }
            
            dates.add(t.date);
            months.add(t.date.substring(0, 7));
        });

        const avgDaily = dates.size > 0 ? allTotal / dates.size : 0;
        const avgMonthly = months.size > 0 ? allTotal / months.size : 0;

        return {
            foodTotal: Math.round(foodTotal * 100) / 100,
            deliveryTotal: Math.round(deliveryTotal * 100) / 100,
            allTotal: Math.round(allTotal * 100) / 100,
            avgDaily: Math.round(avgDaily * 100) / 100,
            avgMonthly: Math.round(avgMonthly * 100) / 100
        };
    }
}

// UI Management
class ExpenseTrackerUI {
    constructor() {
        this.tracker = new ExpenseTracker();
        this.initializeEventListeners();
        this.setDefaultDate();
        this.displayTransactions();
        this.displayStatistics();
    }

    initializeEventListeners() {
        // Tab navigation
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.addEventListener('click', (e) => this.switchTab(e.target.dataset.tab));
        });

        // Form submission
        document.getElementById('transactionForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.addTransaction();
        });

        // Transaction type change
        document.getElementById('type').addEventListener('change', (e) => {
            this.toggleConditionalFields(e.target.value);
        });

        // Category suggestions
        document.querySelectorAll('.category-tag').forEach(tag => {
            tag.addEventListener('click', (e) => {
                document.getElementById('category').value = e.target.dataset.category;
                this.showMessage(`Category set to: ${e.target.dataset.category}`, 'success');
            });
        });

        // Floating action button
        document.getElementById('fab').addEventListener('click', () => {
            this.switchTab('add');
            document.getElementById('name').focus();
        });

        // Clear all button
        document.getElementById('clearAllBtn').addEventListener('click', () => {
            this.clearAllTransactions();
        });

        // Search functionality
        document.getElementById('searchType').addEventListener('change', (e) => {
            this.toggleSearchFilters(e.target.value);
        });

        document.getElementById('searchBtn').addEventListener('click', () => {
            this.searchTransactions();
        });

        document.getElementById('clearSearchBtn').addEventListener('click', () => {
            this.clearSearch();
        });

        // Modal functionality
        const modal = document.getElementById('editModal');
        const closeBtn = modal.querySelector('.close');
        
        closeBtn.addEventListener('click', () => {
            modal.style.display = 'none';
        });

        window.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.style.display = 'none';
            }
        });

        document.getElementById('editForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.saveEditTransaction();
        });
    }

    setDefaultDate() {
        const today = new Date().toISOString().split('T')[0];
        document.getElementById('date').value = today;
    }

    switchTab(tabName) {
        // Hide all tab contents
        document.querySelectorAll('.tab-content').forEach(content => {
            content.classList.remove('active');
        });

        // Remove active class from all tab buttons
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.classList.remove('active');
        });

        // Show selected tab content
        document.getElementById(tabName).classList.add('active');

        // Add active class to clicked button
        document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');

        // Refresh data for specific tabs
        if (tabName === 'view') {
            this.displayTransactions();
        } else if (tabName === 'stats') {
            this.displayStatistics();
        }
    }

    toggleConditionalFields(type) {
        const foodFields = document.getElementById('foodFields');
        const deliveryFields = document.getElementById('deliveryFields');

        foodFields.style.display = type === 'FoodTransaction' ? 'block' : 'none';
        deliveryFields.style.display = type === 'DeliveryTransaction' ? 'block' : 'none';
    }

    addTransaction() {
        const formData = new FormData(document.getElementById('transactionForm'));
        const name = formData.get('name') || document.getElementById('name').value;
        const amount = formData.get('amount') || document.getElementById('amount').value;
        const date = formData.get('date') || document.getElementById('date').value;
        const category = formData.get('category') || document.getElementById('category').value;
        const type = document.getElementById('type').value;

        if (!name || !amount || !date || !category || !type) {
            this.showMessage('Please fill in all required fields.', 'error');
            return;
        }

        let transaction;
        if (type === 'FoodTransaction') {
            const mealType = document.getElementById('mealType').value;
            const location = document.getElementById('location').value;
            transaction = new FoodTransaction(name, amount, date, category, mealType, location);
        } else {
            const mode = document.getElementById('mode').value;
            const distance = document.getElementById('distance').value;
            transaction = new DeliveryTransaction(name, amount, date, category, mode, distance);
        }

        this.tracker.addTransaction(transaction.toDict());
        this.showMessage('Expense saved successfully!', 'success');
        document.getElementById('transactionForm').reset();
        this.setDefaultDate();
        this.toggleConditionalFields('');
    }

    displayTransactions() {
        const container = document.getElementById('transactionsList');
        const transactions = this.tracker.getTransactions();

        if (transactions.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-receipt"></i>
                    <h3>No expenses found</h3>
                    <p>Add your first expense to get started!</p>
                </div>
            `;
            return;
        }

        container.innerHTML = transactions.map(transaction => this.createTransactionHTML(transaction)).join('');
        
        // Add event listeners to edit and delete buttons
        container.querySelectorAll('.edit-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const id = e.target.closest('.transaction-item').dataset.id;
                this.openEditModal(id);
            });
        });

        container.querySelectorAll('.delete-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const id = e.target.closest('.transaction-item').dataset.id;
                this.deleteTransaction(id);
            });
        });
    }

    createTransactionHTML(transaction) {
        const typeIcon = transaction.type === 'FoodTransaction' ? 'fas fa-utensils' : 'fas fa-truck';
        const typeLabel = transaction.type === 'FoodTransaction' ? 'Food' : 'Delivery';
        
        let extraDetails = '';
        if (transaction.type === 'FoodTransaction') {
            extraDetails = `
                <div class="transaction-detail"><strong>Meal:</strong> ${transaction.mealType || 'N/A'}</div>
                <div class="transaction-detail"><strong>Location:</strong> ${transaction.location || 'N/A'}</div>
            `;
        } else {
            extraDetails = `
                <div class="transaction-detail"><strong>Mode:</strong> ${transaction.mode || 'N/A'}</div>
                <div class="transaction-detail"><strong>Distance:</strong> ${transaction.distance || 'N/A'} km</div>
            `;
        }

        return `
            <div class="transaction-item" data-id="${transaction.id}">
                <div class="transaction-header">
                    <div class="transaction-name">
                        <i class="${typeIcon}"></i> ${transaction.name}
                    </div>
                    <div class="transaction-amount">$${transaction.amount}</div>
                </div>
                <div class="transaction-details">
                    <div class="transaction-detail"><strong>Date:</strong> ${transaction.date}</div>
                    <div class="transaction-detail"><strong>Category:</strong> ${transaction.category}</div>
                    <div class="transaction-detail"><strong>Type:</strong> ${typeLabel}</div>
                    ${extraDetails}
                </div>
                <div class="transaction-actions">
                    <button class="btn btn-primary btn-sm edit-btn">
                        <i class="fas fa-edit"></i> Edit
                    </button>
                    <button class="btn btn-danger btn-sm delete-btn">
                        <i class="fas fa-trash"></i> Delete
                    </button>
                </div>
            </div>
        `;
    }

    openEditModal(id) {
        const transaction = this.tracker.transactions.find(t => t.id === id);
        if (!transaction) return;

        document.getElementById('editId').value = transaction.id;
        document.getElementById('editName').value = transaction.name;
        document.getElementById('editAmount').value = transaction.amount;
        document.getElementById('editDate').value = transaction.date;
        document.getElementById('editCategory').value = transaction.category;

        document.getElementById('editModal').style.display = 'block';
    }

    saveEditTransaction() {
        const id = document.getElementById('editId').value;
        const updatedData = {
            name: document.getElementById('editName').value,
            amount: parseFloat(document.getElementById('editAmount').value),
            date: document.getElementById('editDate').value,
            category: document.getElementById('editCategory').value
        };

        if (this.tracker.updateTransaction(id, updatedData)) {
            this.showMessage('Expense updated successfully!', 'success');
            document.getElementById('editModal').style.display = 'none';
            this.displayTransactions();
            this.displayStatistics();
        } else {
            this.showMessage('Failed to update expense.', 'error');
        }
    }

    deleteTransaction(id) {
        if (confirm('Are you sure you want to delete this expense?')) {
            if (this.tracker.deleteTransaction(id)) {
                this.showMessage('Expense deleted successfully!', 'success');
                this.displayTransactions();
                this.displayStatistics();
                    } else {
            this.showMessage('Failed to delete expense.', 'error');
        }
        }
    }

    clearAllTransactions() {
        if (confirm('Are you sure you want to delete ALL expenses? This action cannot be undone.')) {
            this.tracker.clearAllTransactions();
            this.showMessage('All expenses have been deleted!', 'success');
            this.displayTransactions();
            this.displayStatistics();
        }
    }

    toggleSearchFilters(searchType) {
        const dateRangeFilters = document.getElementById('dateRangeFilters');
        const typeFilter = document.getElementById('typeFilter');
        const categoryFilter = document.getElementById('categoryFilter');

        dateRangeFilters.style.display = searchType === 'dateRange' ? 'block' : 'none';
        typeFilter.style.display = searchType === 'type' ? 'block' : 'none';
        categoryFilter.style.display = searchType === 'category' ? 'block' : 'none';
    }

    searchTransactions() {
        const searchType = document.getElementById('searchType').value;
        const filters = {};

        if (searchType === 'dateRange') {
            filters.startDate = document.getElementById('startDate').value;
            filters.endDate = document.getElementById('endDate').value;
            filters.dateRange = true;
        } else if (searchType === 'type') {
            filters.type = document.getElementById('filterType').value;
        } else if (searchType === 'category') {
            filters.category = document.getElementById('filterCategory').value;
        }

        const results = this.tracker.searchTransactions(filters);
        this.displaySearchResults(results);
    }

    displaySearchResults(results) {
        const container = document.getElementById('searchResults');
        
        if (results.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-search"></i>
                    <h3>No matching expenses found</h3>
                    <p>Try adjusting your search criteria.</p>
                </div>
            `;
            return;
        }

        container.innerHTML = `
            <div class="search-results-header">
                <i class="fas fa-search"></i> Search Results (${results.length} expenses)
            </div>
            ${results.map(transaction => this.createTransactionHTML(transaction)).join('')}
        `;
    }

    clearSearch() {
        document.getElementById('startDate').value = '';
        document.getElementById('endDate').value = '';
        document.getElementById('filterCategory').value = '';
        document.getElementById('searchResults').innerHTML = '';
    }

    displayStatistics() {
        const stats = this.tracker.getStatistics();
        const container = document.getElementById('statistics');

        container.innerHTML = `
            <div class="statistics-grid">
                <div class="stat-card">
                    <div class="stat-value">$${stats.foodTotal}</div>
                    <div class="stat-label">Total Food Expenses</div>
                </div>
                <div class="stat-card">
                    <div class="stat-value">$${stats.deliveryTotal}</div>
                    <div class="stat-label">Total Delivery Expenses</div>
                </div>
                <div class="stat-card">
                    <div class="stat-value">$${stats.allTotal}</div>
                    <div class="stat-label">Total Expenses</div>
                </div>
                <div class="stat-card">
                    <div class="stat-value">$${stats.avgDaily}</div>
                    <div class="stat-label">Average Daily Expenses</div>
                </div>
                <div class="stat-card">
                    <div class="stat-value">$${stats.avgMonthly}</div>
                    <div class="stat-label">Average Monthly Expenses</div>
                </div>
            </div>
        `;
    }

    showMessage(message, type) {
        const messageDiv = document.createElement('div');
        messageDiv.className = `${type}-message`;
        messageDiv.innerHTML = `
            <i class="fas fa-${type === 'success' ? 'check-circle' : 'exclamation-circle'}"></i>
            ${message}
        `;

        // Insert at the top of the container
        const container = document.querySelector('.container');
        container.insertBefore(messageDiv, container.firstChild);

        // Add animation
        messageDiv.style.opacity = '0';
        messageDiv.style.transform = 'translateY(-20px)';
        
        setTimeout(() => {
            messageDiv.style.transition = 'all 0.3s ease';
            messageDiv.style.opacity = '1';
            messageDiv.style.transform = 'translateY(0)';
        }, 10);

        // Remove after 4 seconds
        setTimeout(() => {
            messageDiv.style.opacity = '0';
            messageDiv.style.transform = 'translateY(-20px)';
            setTimeout(() => {
                if (messageDiv.parentNode) {
                    messageDiv.remove();
                }
            }, 300);
        }, 4000);
    }
}

// Initialize the application when the page loads
document.addEventListener('DOMContentLoaded', () => {
    new ExpenseTrackerUI();
}); 