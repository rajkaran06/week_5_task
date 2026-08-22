/**
 * NovaPulse Analytics — Main Application Logic & State Management
 */

(function () {
  'use strict';

  // --- State Management ---
  const state = {
    data: null,
    filteredTransactions: [],
    searchQuery: '',
    statusFilter: 'all',
    planFilter: 'all',
    sortColumn: 'date',
    sortDirection: 'desc',
    currentPage: 1,
    rowsPerPage: 5,
    isLiveSimActive: false,
    liveIntervalId: null,
    theme: localStorage.getItem('novapulse_theme') || 'dark'
  };

  // --- DOM Elements ---
  const DOM = {
    themeToggleBtn: document.getElementById('themeToggleBtn'),
    themeIcon: document.getElementById('themeIcon'),
    globalSearchInput: document.getElementById('globalSearchInput'),
    dateRangeSelect: document.getElementById('dateRangeSelect'),
    exportCsvBtn: document.getElementById('exportCsvBtn'),
    exportJsonBtn: document.getElementById('exportJsonBtn'),
    refreshDataBtn: document.getElementById('refreshDataBtn'),
    liveStreamToggle: document.getElementById('liveStreamToggle'),
    liveBadge: document.getElementById('liveBadge'),

    // KPI Container
    kpiContainer: document.getElementById('kpiContainer'),

    // Chart Toggles
    chartMetricButtons: document.querySelectorAll('[data-chart-metric]'),

    // Table Elements
    tableSearchInput: document.getElementById('tableSearchInput'),
    tableStatusFilter: document.getElementById('tableStatusFilter'),
    tablePlanFilter: document.getElementById('tablePlanFilter'),
    tableResetFiltersBtn: document.getElementById('tableResetFiltersBtn'),
    tableBody: document.getElementById('transactionsTableBody'),
    tableHeaders: document.querySelectorAll('.sortable-th'),
    tableCountBadge: document.getElementById('tableCountBadge'),
    paginationInfo: document.getElementById('paginationInfo'),
    prevPageBtn: document.getElementById('prevPageBtn'),
    nextPageBtn: document.getElementById('nextPageBtn'),
    rowsPerPageSelect: document.getElementById('rowsPerPageSelect'),
    tableAriaLive: document.getElementById('tableAriaLive'),

    // Activity Feed
    activityList: document.getElementById('activityList'),

    // Modal Elements
    detailModal: document.getElementById('detailModal'),
    modalCloseBtn: document.getElementById('modalCloseBtn'),
    modalDismissBtn: document.getElementById('modalDismissBtn'),
    modalCustomerName: document.getElementById('modalCustomerName'),
    modalTxnId: document.getElementById('modalTxnId'),
    modalAmount: document.getElementById('modalAmount'),
    modalStatus: document.getElementById('modalStatus'),
    modalPlan: document.getElementById('modalPlan'),
    modalDate: document.getElementById('modalDate'),
    modalPayment: document.getElementById('modalPayment'),
    modalRegion: document.getElementById('modalRegion'),
    modalEmail: document.getElementById('modalEmail'),

    // Toast Container
    toastContainer: document.getElementById('toastContainer')
  };

  /**
   * Application Initialization
   */
  async function init() {
    applyTheme(state.theme);
    setupEventListeners();
    await loadDashboardData();
  }

  /**
   * Fetch Dashboard Data from static JSON
   */
  async function loadDashboardData() {
    try {
      const response = await fetch('./data/dashboard_data.json');
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      state.data = await response.json();
      state.filteredTransactions = [...state.data.transactions];

      // Populate UI
      renderKPIs(state.data.kpis);
      renderActivities(state.data.activities);
      populatePlanFilter(state.data.transactions);
      ChartsManager.initCharts(state.data);
      applyTableFilters();

      showToast('Dashboard data loaded successfully', 'success');
    } catch (error) {
      console.error('Failed to load dashboard data:', error);
      showToast('Error loading JSON data. Using fallback state.', 'info');
    }
  }

  /**
   * Render KPI Metric Cards
   */
  function renderKPIs(kpis) {
    if (!DOM.kpiContainer || !kpis) return;

    DOM.kpiContainer.innerHTML = kpis.map(kpi => {
      const isPositive = kpi.changeType === 'positive';
      const trendClass = isPositive ? 'trend-positive' : 'trend-negative';
      const arrowIcon = isPositive ? '↑' : '↓';
      const formattedVal = typeof kpi.value === 'number' && kpi.value >= 1000 
        ? kpi.value.toLocaleString() 
        : kpi.value;

      // Generate mini sparkline bars
      const maxSpark = Math.max(...kpi.sparkline);
      const sparkBars = kpi.sparkline.map(val => {
        const heightPct = Math.max(15, Math.round((val / maxSpark) * 100));
        return `<span class="spark-bar" style="height: ${heightPct}%"></span>`;
      }).join('');

      return `
        <div class="kpi-card" tabindex="0" role="region" aria-label="${kpi.title}">
          <div class="kpi-header">
            <span class="kpi-title">${kpi.title}</span>
            <div class="kpi-icon" aria-hidden="true">${getIconSvg(kpi.icon)}</div>
          </div>
          <div class="kpi-value-container">
            <span class="kpi-value">${kpi.prefix}${formattedVal}${kpi.suffix}</span>
            <span class="trend-badge ${trendClass}">
              <span aria-hidden="true">${arrowIcon}</span> ${Math.abs(kpi.change)}%
            </span>
          </div>
          <div class="kpi-footer">
            <span class="kpi-period">${kpi.period}</span>
            <div class="mini-sparkline" aria-hidden="true" title="Recent trend">
              ${sparkBars}
            </div>
          </div>
        </div>
      `;
    }).join('');
  }

  /**
   * Render Activity Feed
   */
  function renderActivities(activities) {
    if (!DOM.activityList || !activities) return;

    DOM.activityList.innerHTML = activities.map(act => {
      let iconClass = 'activity-icon-info';
      let iconChar = 'ℹ';
      if (act.status === 'success') {
        iconClass = 'activity-icon-success';
        iconChar = '✓';
      } else if (act.status === 'warning') {
        iconClass = 'activity-icon-warning';
        iconChar = '⚠';
      }

      return `
        <li class="activity-item">
          <div class="activity-icon-wrap ${iconClass}" aria-hidden="true">${iconChar}</div>
          <div class="activity-content">
            <p class="activity-text">
              <span class="activity-user">${escapeHtml(act.user)}</span> ${escapeHtml(act.action)}
            </p>
            <div class="activity-time">${escapeHtml(act.time)}</div>
          </div>
        </li>
      `;
    }).join('');
  }

  /**
   * Populate unique plans into filter select
   */
  function populatePlanFilter(transactions) {
    if (!DOM.tablePlanFilter) return;
    const plans = Array.from(new Set(transactions.map(t => t.plan)));
    
    // Clear and rebuild
    DOM.tablePlanFilter.innerHTML = '<option value="all">All Plans</option>';
    plans.forEach(plan => {
      const opt = document.createElement('option');
      opt.value = plan;
      opt.textContent = plan;
      DOM.tablePlanFilter.appendChild(opt);
    });
  }

  /**
   * Filter, Sort, and Paginate Transactions Table
   */
  function applyTableFilters() {
    if (!state.data) return;

    let filtered = [...state.data.transactions];

    // 1. Text Search Filter (Customer name, email, Txn ID, plan)
    if (state.searchQuery.trim() !== '') {
      const q = state.searchQuery.toLowerCase().trim();
      filtered = filtered.filter(item => 
        item.customer.toLowerCase().includes(q) ||
        item.contactEmail.toLowerCase().includes(q) ||
        item.id.toLowerCase().includes(q) ||
        item.plan.toLowerCase().includes(q)
      );
    }

    // 2. Status Filter
    if (state.statusFilter !== 'all') {
      filtered = filtered.filter(item => item.status.toLowerCase() === state.statusFilter.toLowerCase());
    }

    // 3. Plan Filter
    if (state.planFilter !== 'all') {
      filtered = filtered.filter(item => item.plan === state.planFilter);
    }

    // 4. Sorting
    filtered.sort((a, b) => {
      let valA = a[state.sortColumn];
      let valB = b[state.sortColumn];

      if (typeof valA === 'string') valA = valA.toLowerCase();
      if (typeof valB === 'string') valB = valB.toLowerCase();

      if (valA < valB) return state.sortDirection === 'asc' ? -1 : 1;
      if (valA > valB) return state.sortDirection === 'asc' ? 1 : -1;
      return 0;
    });

    state.filteredTransactions = filtered;
    state.currentPage = 1; // Reset to page 1 on filter
    renderTable();
  }

  /**
   * Render Table Body & Pagination
   */
  function renderTable() {
    if (!DOM.tableBody) return;

    const total = state.filteredTransactions.length;
    const startIndex = (state.currentPage - 1) * state.rowsPerPage;
    const endIndex = Math.min(startIndex + state.rowsPerPage, total);
    const paginatedItems = state.filteredTransactions.slice(startIndex, endIndex);

    // Update count badge & a11y live region
    if (DOM.tableCountBadge) DOM.tableCountBadge.textContent = `${total} records`;
    if (DOM.tableAriaLive) DOM.tableAriaLive.textContent = `Showing ${total === 0 ? 0 : startIndex + 1} to ${endIndex} of ${total} entries.`;

    // Render empty state if no records
    if (paginatedItems.length === 0) {
      DOM.tableBody.innerHTML = `
        <tr>
          <td colspan="6" class="empty-state">
            <div class="empty-icon">🔍</div>
            <p><strong>No transactions found</strong></p>
            <p style="font-size: 0.8rem; margin-top: 4px;">Try adjusting your search or filters.</p>
          </td>
        </tr>
      `;
      updatePaginationControls(0, 0, 0);
      return;
    }

    // Render table rows
    DOM.tableBody.innerHTML = paginatedItems.map(item => {
      const statusClass = `status-${item.status.toLowerCase()}`;
      return `
        <tr class="table-row" data-id="${item.id}" tabindex="0" role="button" aria-label="View details for ${escapeHtml(item.customer)} transaction ${item.id}">
          <td>
            <div class="customer-cell">
              <div class="customer-avatar" aria-hidden="true">${escapeHtml(item.avatar)}</div>
              <div class="customer-info">
                <span class="customer-name">${escapeHtml(item.customer)}</span>
                <span class="customer-email">${escapeHtml(item.contactEmail)}</span>
              </div>
            </div>
          </td>
          <td><code style="font-family: var(--font-mono); font-size: 0.8rem; color: var(--brand-primary);">${item.id}</code></td>
          <td>${escapeHtml(item.plan)}</td>
          <td class="table-amount">$${item.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
          <td>
            <span class="status-pill ${statusClass}">
              <span class="status-dot"></span> ${escapeHtml(item.status)}
            </span>
          </td>
          <td>${escapeHtml(item.date)}</td>
        </tr>
      `;
    }).join('');

    updatePaginationControls(startIndex + 1, endIndex, total);
  }

  /**
   * Update Pagination Controls
   */
  function updatePaginationControls(start, end, total) {
    if (DOM.paginationInfo) {
      DOM.paginationInfo.textContent = total > 0 
        ? `Showing ${start}–${end} of ${total} entries` 
        : `0 entries`;
    }

    const totalPages = Math.ceil(total / state.rowsPerPage) || 1;
    if (DOM.prevPageBtn) DOM.prevPageBtn.disabled = state.currentPage <= 1;
    if (DOM.nextPageBtn) DOM.nextPageBtn.disabled = state.currentPage >= totalPages;
  }

  /**
   * Detail Modal Handler
   */
  function openDetailModal(txnId) {
    const txn = state.data.transactions.find(t => t.id === txnId);
    if (!txn || !DOM.detailModal) return;

    DOM.modalCustomerName.textContent = txn.customer;
    DOM.modalTxnId.textContent = txn.id;
    DOM.modalAmount.textContent = `$${txn.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}`;
    DOM.modalStatus.innerHTML = `
      <span class="status-pill status-${txn.status.toLowerCase()}">
        <span class="status-dot"></span> ${txn.status}
      </span>
    `;
    DOM.modalPlan.textContent = txn.plan;
    DOM.modalDate.textContent = txn.date;
    DOM.modalPayment.textContent = txn.paymentMethod;
    DOM.modalRegion.textContent = txn.region;
    DOM.modalEmail.textContent = txn.contactEmail;

    DOM.detailModal.classList.add('active');
    DOM.detailModal.setAttribute('aria-hidden', 'false');
    DOM.modalCloseBtn.focus();
    document.body.style.overflow = 'hidden';
  }

  function closeDetailModal() {
    if (!DOM.detailModal) return;
    DOM.detailModal.classList.remove('active');
    DOM.detailModal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  /**
   * Theme Switcher
   */
  function toggleTheme() {
    const newTheme = state.theme === 'dark' ? 'light' : 'dark';
    applyTheme(newTheme);
  }

  function applyTheme(themeName) {
    state.theme = themeName;
    document.documentElement.setAttribute('data-theme', themeName);
    localStorage.setItem('novapulse_theme', themeName);

    if (DOM.themeIcon) {
      DOM.themeIcon.innerHTML = themeName === 'light' ? getMoonIcon() : getSunIcon();
    }
    ChartsManager.updateTheme();
  }

  /**
   * Data Export Handlers
   */
  function exportCSV() {
    if (!state.filteredTransactions.length) {
      showToast('No data to export', 'info');
      return;
    }

    const headers = ['Transaction ID', 'Customer', 'Email', 'Plan', 'Amount', 'Status', 'Date', 'Payment Method', 'Region'];
    const rows = state.filteredTransactions.map(t => [
      t.id,
      `"${t.customer}"`,
      t.contactEmail,
      `"${t.plan}"`,
      t.amount,
      t.status,
      t.date,
      `"${t.paymentMethod}"`,
      `"${t.region}"`
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    downloadFile(csvContent, `novapulse_transactions_${new Date().toISOString().slice(0, 10)}.csv`);
    showToast('CSV exported successfully', 'success');
  }

  function exportJSON() {
    if (!state.filteredTransactions.length) {
      showToast('No data to export', 'info');
      return;
    }

    const jsonString = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(state.filteredTransactions, null, 2));
    downloadFile(jsonString, `novapulse_transactions_${new Date().toISOString().slice(0, 10)}.json`);
    showToast('JSON exported successfully', 'success');
  }

  function downloadFile(uri, filename) {
    const link = document.createElement('a');
    link.setAttribute('href', uri);
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  /**
   * Real-time Simulation Stream Toggle
   */
  function toggleLiveStream() {
    state.isLiveSimActive = !state.isLiveSimActive;

    if (state.isLiveSimActive) {
      if (DOM.liveStreamToggle) {
        DOM.liveStreamToggle.textContent = 'Pause Live Stream';
        DOM.liveStreamToggle.classList.add('btn-primary');
      }
      showToast('Live stream simulation started', 'info');

      state.liveIntervalId = setInterval(() => {
        simulateNewTransaction();
      }, 7000);
    } else {
      if (DOM.liveStreamToggle) {
        DOM.liveStreamToggle.textContent = 'Simulate Live Stream';
        DOM.liveStreamToggle.classList.remove('btn-primary');
      }
      clearInterval(state.liveIntervalId);
      showToast('Live stream simulation paused', 'info');
    }
  }

  function simulateNewTransaction() {
    if (!state.data) return;

    const mockCustomers = [
      { name: 'Aurora Biotech', email: 'fin@aurora.io', avatar: 'AB', plan: 'Enterprise SaaS', amount: 4800 },
      { name: 'Synapse Neural AI', email: 'admin@synapse.ai', avatar: 'SN', plan: 'API Add-ons', amount: 1500 },
      { name: 'Pinnacle Ventures', email: 'pay@pinnacle.co', avatar: 'PV', plan: 'Pro Tier', amount: 890 }
    ];

    const pick = mockCustomers[Math.floor(Math.random() * mockCustomers.length)];
    const newTxn = {
      id: `TXN-${Math.floor(8100 + Math.random() * 900)}`,
      customer: pick.name,
      contactEmail: pick.email,
      plan: pick.plan,
      amount: pick.amount,
      status: 'Completed',
      date: new Date().toISOString().slice(0, 10),
      paymentMethod: 'Credit Card',
      region: 'Global',
      avatar: pick.avatar
    };

    // Prepend to transactions
    state.data.transactions.unshift(newTxn);
    applyTableFilters();
    showToast(`New live event: ${newTxn.customer} ($${newTxn.amount})`, 'success');
  }

  /**
   * Toast Notifications
   */
  function showToast(message, type = 'info') {
    if (!DOM.toastContainer) return;

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.setAttribute('role', 'status');
    
    const iconChar = type === 'success' ? '✓' : 'ℹ';
    toast.innerHTML = `
      <span class="toast-icon">${iconChar}</span>
      <span class="toast-text">${escapeHtml(message)}</span>
    `;

    DOM.toastContainer.appendChild(toast);

    // Trigger animation
    setTimeout(() => toast.classList.add('show'), 50);

    // Auto remove
    setTimeout(() => {
      toast.classList.remove('show');
      setTimeout(() => toast.remove(), 300);
    }, 3500);
  }

  /**
   * Event Listeners Setup
   */
  function setupEventListeners() {
    // Theme Toggle
    if (DOM.themeToggleBtn) {
      DOM.themeToggleBtn.addEventListener('click', toggleTheme);
    }

    // Global Search & Table Search synchronization
    if (DOM.globalSearchInput) {
      DOM.globalSearchInput.addEventListener('input', (e) => {
        state.searchQuery = e.target.value;
        if (DOM.tableSearchInput) DOM.tableSearchInput.value = state.searchQuery;
        applyTableFilters();
      });
    }

    if (DOM.tableSearchInput) {
      DOM.tableSearchInput.addEventListener('input', (e) => {
        state.searchQuery = e.target.value;
        if (DOM.globalSearchInput) DOM.globalSearchInput.value = state.searchQuery;
        applyTableFilters();
      });
    }

    // Status Filter
    if (DOM.tableStatusFilter) {
      DOM.tableStatusFilter.addEventListener('change', (e) => {
        state.statusFilter = e.target.value;
        applyTableFilters();
      });
    }

    // Plan Filter
    if (DOM.tablePlanFilter) {
      DOM.tablePlanFilter.addEventListener('change', (e) => {
        state.planFilter = e.target.value;
        applyTableFilters();
      });
    }

    // Reset Table Filters
    if (DOM.tableResetFiltersBtn) {
      DOM.tableResetFiltersBtn.addEventListener('click', () => {
        state.searchQuery = '';
        state.statusFilter = 'all';
        state.planFilter = 'all';
        if (DOM.globalSearchInput) DOM.globalSearchInput.value = '';
        if (DOM.tableSearchInput) DOM.tableSearchInput.value = '';
        if (DOM.tableStatusFilter) DOM.tableStatusFilter.value = 'all';
        if (DOM.tablePlanFilter) DOM.tablePlanFilter.value = 'all';
        applyTableFilters();
        showToast('Table filters reset', 'info');
      });
    }

    // Column Sorting Headers
    DOM.tableHeaders.forEach(th => {
      th.addEventListener('click', () => {
        const column = th.dataset.sort;
        if (state.sortColumn === column) {
          state.sortDirection = state.sortDirection === 'asc' ? 'desc' : 'asc';
        } else {
          state.sortColumn = column;
          state.sortDirection = 'asc';
        }

        // Update header indicator classes
        DOM.tableHeaders.forEach(header => {
          header.classList.remove('sorted-asc', 'sorted-desc');
          header.setAttribute('aria-sort', 'none');
        });
        th.classList.add(state.sortDirection === 'asc' ? 'sorted-asc' : 'sorted-desc');
        th.setAttribute('aria-sort', state.sortDirection === 'asc' ? 'ascending' : 'descending');

        applyTableFilters();
      });
    });

    // Table Row Click (Modal trigger)
    if (DOM.tableBody) {
      DOM.tableBody.addEventListener('click', (e) => {
        const row = e.target.closest('.table-row');
        if (row) {
          const id = row.dataset.id;
          openDetailModal(id);
        }
      });

      DOM.tableBody.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          const row = e.target.closest('.table-row');
          if (row) {
            e.preventDefault();
            openDetailModal(row.dataset.id);
          }
        }
      });
    }

    // Modal Close
    if (DOM.modalCloseBtn) DOM.modalCloseBtn.addEventListener('click', closeDetailModal);
    if (DOM.modalDismissBtn) DOM.modalDismissBtn.addEventListener('click', closeDetailModal);
    if (DOM.detailModal) {
      DOM.detailModal.addEventListener('click', (e) => {
        if (e.target === DOM.detailModal) closeDetailModal();
      });
    }

    // Pagination
    if (DOM.prevPageBtn) {
      DOM.prevPageBtn.addEventListener('click', () => {
        if (state.currentPage > 1) {
          state.currentPage--;
          renderTable();
        }
      });
    }

    if (DOM.nextPageBtn) {
      DOM.nextPageBtn.addEventListener('click', () => {
        const totalPages = Math.ceil(state.filteredTransactions.length / state.rowsPerPage);
        if (state.currentPage < totalPages) {
          state.currentPage++;
          renderTable();
        }
      });
    }

    if (DOM.rowsPerPageSelect) {
      DOM.rowsPerPageSelect.addEventListener('change', (e) => {
        state.rowsPerPage = parseInt(e.target.value, 10);
        state.currentPage = 1;
        renderTable();
      });
    }

    // Metric Toggle Buttons for Trend Chart
    DOM.chartMetricButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        DOM.chartMetricButtons.forEach(b => {
          b.classList.remove('active');
          b.setAttribute('aria-pressed', 'false');
        });
        btn.classList.add('active');
        btn.setAttribute('aria-pressed', 'true');
        ChartsManager.setMetric(btn.dataset.chartMetric);
      });
    });

    // Timeframe selector
    if (DOM.dateRangeSelect) {
      DOM.dateRangeSelect.addEventListener('change', (e) => {
        ChartsManager.setTimeframe(e.target.value);
        showToast(`Chart timeframe set to ${e.target.value}`, 'info');
      });
    }

    // Data Export
    if (DOM.exportCsvBtn) DOM.exportCsvBtn.addEventListener('click', exportCSV);
    if (DOM.exportJsonBtn) DOM.exportJsonBtn.addEventListener('click', exportJSON);

    // Refresh Data
    if (DOM.refreshDataBtn) {
      DOM.refreshDataBtn.addEventListener('click', async () => {
        await loadDashboardData();
      });
    }

    // Live Stream Toggle
    if (DOM.liveStreamToggle) {
      DOM.liveStreamToggle.addEventListener('click', toggleLiveStream);
    }

    // Global Keyboard Shortcuts
    window.addEventListener('keydown', (e) => {
      // Escape closes modal
      if (e.key === 'Escape' && DOM.detailModal && DOM.detailModal.classList.contains('active')) {
        closeDetailModal();
      }
      // Ctrl + K or Cmd + K focuses search
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (DOM.globalSearchInput) DOM.globalSearchInput.focus();
      }
    });
  }

  // --- SVG Icons & Utilities ---
  function getIconSvg(iconName) {
    switch (iconName) {
      case 'dollar-sign':
        return '<svg width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24"><line x1="12" y1="1" x2="12" y2="23"></line><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"></path></svg>';
      case 'users':
        return '<svg width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M23 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg>';
      case 'trending-up':
        return '<svg width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"></polyline><polyline points="17 6 23 6 23 12"></polyline></svg>';
      case 'server':
        return '<svg width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="8" rx="2" ry="2"></rect><rect x="2" y="14" width="20" height="8" rx="2" ry="2"></rect><line x1="6" y1="6" x2="6.01" y2="6"></line><line x1="6" y1="18" x2="6.01" y2="18"></line></svg>';
      default:
        return '★';
    }
  }

  function getSunIcon() {
    return '<svg width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24"><circle cx="12" cy="12" r="5"></circle><line x1="12" y1="1" x2="12" y2="3"></line><line x1="12" y1="21" x2="12" y2="23"></line><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line><line x1="1" y1="12" x2="3" y2="12"></line><line x1="21" y1="12" x2="23" y2="12"></line><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line></svg>';
  }

  function getMoonIcon() {
    return '<svg width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path></svg>';
  }

  function escapeHtml(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  // Run on DOM load
  document.addEventListener('DOMContentLoaded', init);
})();
