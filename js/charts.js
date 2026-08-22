/**
 * NovaPulse Analytics — Charts Controller Module
 * Manages Chart.js rendering, theme synchronization, responsive sizing, and dataset toggles.
 */

const ChartsManager = (() => {
  let lineChartInstance = null;
  let doughnutChartInstance = null;
  let barChartInstance = null;

  let currentMetric = 'revenue'; // 'revenue' | 'users' | 'transactions'
  let currentTimeframe = '7D';   // '7D' | '30D' | '90D'
  let cachedDashboardData = null;

  /**
   * Helper to determine current theme colors
   */
  function getThemeColors() {
    const isLight = document.documentElement.getAttribute('data-theme') === 'light';
    return {
      textColor: isLight ? '#475569' : '#9ca3af',
      gridColor: isLight ? 'rgba(0, 0, 0, 0.06)' : 'rgba(255, 255, 255, 0.06)',
      tooltipBg: isLight ? 'rgba(15, 23, 42, 0.92)' : 'rgba(31, 41, 55, 0.95)',
      tooltipText: '#ffffff',
      borderColor: isLight ? '#e2e8f0' : 'rgba(255, 255, 255, 0.1)'
    };
  }

  /**
   * Initialize all dashboard charts
   * @param {Object} data - Parsed dashboard_data.json
   */
  function initCharts(data) {
    cachedDashboardData = data;
    renderTrendChart();
    renderDoughnutChart();
    renderBarChart();
  }

  /**
   * Main Trend Line / Area Chart
   */
  function renderTrendChart() {
    const ctx = document.getElementById('trendChartCanvas');
    if (!ctx || !cachedDashboardData) return;

    if (lineChartInstance) {
      lineChartInstance.destroy();
    }

    const theme = getThemeColors();
    const timeframeData = cachedDashboardData.timeSeriesData[currentTimeframe];
    const labels = timeframeData.labels;
    const values = timeframeData[currentMetric];

    // Create Canvas Gradient
    const chartCtx = ctx.getContext('2d');
    const gradient = chartCtx.createLinearGradient(0, 0, 0, 300);
    
    let strokeColor = '#6366f1';
    if (currentMetric === 'revenue') {
      strokeColor = '#6366f1';
      gradient.addColorStop(0, 'rgba(99, 102, 241, 0.45)');
      gradient.addColorStop(1, 'rgba(99, 102, 241, 0.0)');
    } else if (currentMetric === 'users') {
      strokeColor = '#06b6d4';
      gradient.addColorStop(0, 'rgba(6, 182, 212, 0.45)');
      gradient.addColorStop(1, 'rgba(6, 182, 212, 0.0)');
    } else {
      strokeColor = '#10b981';
      gradient.addColorStop(0, 'rgba(16, 185, 129, 0.45)');
      gradient.addColorStop(1, 'rgba(16, 185, 129, 0.0)');
    }

    lineChartInstance = new Chart(ctx, {
      type: 'line',
      data: {
        labels: labels,
        datasets: [{
          label: getMetricLabel(currentMetric),
          data: values,
          borderColor: strokeColor,
          borderWidth: 2.5,
          backgroundColor: gradient,
          fill: true,
          tension: 0.38,
          pointBackgroundColor: strokeColor,
          pointBorderColor: '#ffffff',
          pointBorderWidth: 1.5,
          pointRadius: 4,
          pointHoverRadius: 6,
          pointHoverBorderWidth: 2
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: {
          mode: 'index',
          intersect: false
        },
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: theme.tooltipBg,
            titleColor: theme.tooltipText,
            bodyColor: theme.tooltipText,
            padding: 12,
            cornerRadius: 8,
            boxPadding: 4,
            callbacks: {
              label: function(context) {
                let val = context.parsed.y;
                if (currentMetric === 'revenue') {
                  return ` Revenue: $${val.toLocaleString()}`;
                } else if (currentMetric === 'users') {
                  return ` Active Users: ${val.toLocaleString()}`;
                } else {
                  return ` Transactions: ${val.toLocaleString()}`;
                }
              }
            }
          }
        },
        scales: {
          x: {
            grid: { color: theme.gridColor },
            ticks: { color: theme.textColor, font: { family: 'Inter', size: 11 } }
          },
          y: {
            grid: { color: theme.gridColor },
            ticks: {
              color: theme.textColor,
              font: { family: 'Inter', size: 11 },
              callback: function(val) {
                if (currentMetric === 'revenue') {
                  return '$' + (val >= 1000 ? (val / 1000) + 'k' : val);
                }
                return val >= 1000 ? (val / 1000) + 'k' : val;
              }
            }
          }
        }
      }
    });
  }

  /**
   * Category Breakdown Donut Chart
   */
  function renderDoughnutChart() {
    const ctx = document.getElementById('categoryChartCanvas');
    if (!ctx || !cachedDashboardData) return;

    if (doughnutChartInstance) {
      doughnutChartInstance.destroy();
    }

    const theme = getThemeColors();
    const categories = cachedDashboardData.categories;

    doughnutChartInstance = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: categories.map(c => c.name),
        datasets: [{
          data: categories.map(c => c.value),
          backgroundColor: categories.map(c => c.color),
          borderColor: document.documentElement.getAttribute('data-theme') === 'light' ? '#ffffff' : '#111827',
          borderWidth: 2,
          hoverOffset: 6
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '72%',
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              color: theme.textColor,
              padding: 14,
              font: { family: 'Inter', size: 11 },
              usePointStyle: true,
              pointStyle: 'circle'
            }
          },
          tooltip: {
            backgroundColor: theme.tooltipBg,
            titleColor: theme.tooltipText,
            bodyColor: theme.tooltipText,
            padding: 10,
            cornerRadius: 8,
            callbacks: {
              label: function(context) {
                return ` ${context.label}: ${context.parsed}%`;
              }
            }
          }
        }
      }
    });
  }

  /**
   * Acquisition Channel Horizontal Bar Chart
   */
  function renderBarChart() {
    const ctx = document.getElementById('channelChartCanvas');
    if (!ctx || !cachedDashboardData) return;

    if (barChartInstance) {
      barChartInstance.destroy();
    }

    const theme = getThemeColors();
    const channels = cachedDashboardData.channels;

    barChartInstance = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: channels.map(c => c.channel),
        datasets: [{
          label: 'Visitors',
          data: channels.map(c => c.visitors),
          backgroundColor: '#6366f1',
          borderRadius: 4,
          maxBarThickness: 16
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        indexAxis: 'y',
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: theme.tooltipBg,
            titleColor: theme.tooltipText,
            bodyColor: theme.tooltipText,
            padding: 10,
            cornerRadius: 8,
            callbacks: {
              label: function(context) {
                return ` Visitors: ${context.parsed.x.toLocaleString()}`;
              }
            }
          }
        },
        scales: {
          x: {
            grid: { color: theme.gridColor },
            ticks: {
              color: theme.textColor,
              font: { family: 'Inter', size: 10 },
              callback: val => val >= 1000 ? (val / 1000) + 'k' : val
            }
          },
          y: {
            grid: { display: false },
            ticks: { color: theme.textColor, font: { family: 'Inter', size: 11 } }
          }
        }
      }
    });
  }

  function getMetricLabel(metric) {
    switch (metric) {
      case 'revenue': return 'Revenue ($)';
      case 'users': return 'Active Users';
      case 'transactions': return 'Total Transactions';
      default: return 'Value';
    }
  }

  function setMetric(metric) {
    currentMetric = metric;
    renderTrendChart();
  }

  function setTimeframe(timeframe) {
    currentTimeframe = timeframe;
    renderTrendChart();
  }

  function updateTheme() {
    if (cachedDashboardData) {
      renderTrendChart();
      renderDoughnutChart();
      renderBarChart();
    }
  }

  return {
    initCharts,
    setMetric,
    setTimeframe,
    updateTheme
  };
})();
