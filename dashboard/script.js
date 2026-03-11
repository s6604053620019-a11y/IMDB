let dashboardData = null;
let scatterChart = null;
let yearlyChart = null;
let runtimeChart = null;
let scoreCorrChart = null;
let currentSlide = 0;

// Global Chart.js Defaults for Max Visibility
Chart.defaults.font.family = "'Outfit', 'Anuphan', sans-serif";
Chart.defaults.font.size = 14;
Chart.defaults.plugins.tooltip.padding = 15;
Chart.defaults.plugins.tooltip.titleMarginBottom = 10;
Chart.defaults.plugins.tooltip.titleFont = { size: 16, weight: '800' };
Chart.defaults.plugins.tooltip.bodyFont = { size: 14 };

// Theme Helper for Contrast
const getChartTheme = () => ({
    tickColor: '#475569',
    gridColor: 'rgba(20, 33, 61, 0.08)',
    titleColor: '#14213d', // Primary
    labelColor: '#14213d'
});

document.addEventListener('DOMContentLoaded', async () => {
    AOS.init({
        duration: 1000,
        once: true,
        easing: 'ease-out-cubic',
        offset: 100
    });

    try {
        const response = await fetch('../dashboard_data.json');
        dashboardData = await response.json();

        // Update counter targets before starting animation
        updateCounterAttributes(dashboardData.metrics);

        initAnalyticsCharts(dashboardData);
        initYearlyTrends(dashboardData.yearly_trends);
        initAdvancedEDA(dashboardData);
        initStrategicAnalytics(dashboardData);
        initExplorer(dashboardData);
        initRecommender(dashboardData);
        initPredictor(dashboardData);
        initPerformanceCharts();
        initSlides();

        // Start KPI Counter Animation when visible
        initCounters();

    } catch (error) {
        console.error('Error loading dashboard data:', error);
    }
});

function updateCounterAttributes(m) {
    const counters = document.querySelectorAll('.counter');
    counters.forEach(c => {
        const parent = c.closest('.metric-item');
        const label = parent.querySelector('.metric-label').textContent;

        if (label.includes('จำนวน')) c.setAttribute('data-target', m.total_movies);
        if (label.includes('เรตติ้ง')) c.setAttribute('data-target', m.avg_rating);
        if (label.includes('รายได้')) c.setAttribute('data-target', m.total_revenue);
        if (label.includes('Metascore')) c.setAttribute('data-target', m.avg_metascore);
    });
}

function initCounters() {
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const target = entry.target;
                const endValue = parseFloat(target.getAttribute('data-target'));
                const decimals = parseInt(target.getAttribute('data-decimals') || 0);
                animateValue(target, 0, endValue, 2000, decimals);
                observer.unobserve(target);
            }
        });
    }, { threshold: 0.5 });

    document.querySelectorAll('.counter').forEach(c => observer.observe(c));
}

function animateValue(obj, start, end, duration, decimals = 0) {
    let startTimestamp = null;
    const step = (timestamp) => {
        if (!startTimestamp) startTimestamp = timestamp;
        const progress = Math.min((timestamp - startTimestamp) / duration, 1);
        const current = progress * (end - start) + start;
        obj.innerHTML = current.toLocaleString(undefined, {
            minimumFractionDigits: decimals,
            maximumFractionDigits: decimals
        });
        if (progress < 1) {
            window.requestAnimationFrame(step);
        }
    };
    window.requestAnimationFrame(step);
}

// function initMetrics replaced by updateCounterAttributes and initCounters

function initAnalyticsCharts(data) {
    const directorCtx = document.getElementById('directorChart').getContext('2d');
    const actorCtx = document.getElementById('actorChart').getContext('2d');
    const theme = getChartTheme();

    const createGradient = (ctx, color) => {
        const grd = ctx.createLinearGradient(0, 0, 800, 0);
        grd.addColorStop(0, color);
        grd.addColorStop(1, 'rgba(252, 163, 17, 0.1)'); // Accent transparent
        return grd;
    };

    new Chart(directorCtx, {
        type: 'bar',
        data: {
            labels: data.directors.map(d => d.Director),
            datasets: [{
                label: 'เรตติ้งเฉลี่ย',
                data: data.directors.map(d => d.Rating),
                backgroundColor: createGradient(directorCtx, '#14213d'),
                borderRadius: 12,
                barThickness: 32
            }]
        },
        options: {
            indexAxis: 'y',
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                tooltip: { backgroundColor: '#0f172a' }
            },
            scales: {
                x: {
                    title: { display: true, text: 'IMDB RATING (0-10)', color: theme.titleColor, font: { weight: '800' } },
                    grid: { color: theme.gridColor },
                    min: 7,
                    ticks: { color: theme.tickColor, font: { weight: '600' } }
                },
                y: {
                    grid: { display: false },
                    ticks: { color: theme.labelColor, font: { size: 15, weight: '800' }, padding: 20 }
                }
            }
        }
    });

    new Chart(actorCtx, {
        type: 'bar',
        data: {
            labels: data.actors.map(a => a.Actors),
            datasets: [{
                label: 'รายได้รวม (ล้านเหรียญ)',
                data: data.actors.map(a => a.Revenue_Millions),
                backgroundColor: createGradient(actorCtx, 'rgba(252, 163, 17, 0.8)'), // Accent
                borderColor: '#fca311', // Accent
                borderWidth: 2,
                borderRadius: 12,
                barThickness: 32
            }]
        },
        options: {
            indexAxis: 'y',
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
                x: {
                    title: { display: true, text: 'TOTAL REVENUE (MILLIONS $)', color: theme.titleColor, font: { weight: '800' } },
                    grid: { color: theme.gridColor },
                    ticks: { color: theme.tickColor, font: { weight: '600' } }
                },
                y: {
                    grid: { display: false },
                    ticks: { color: theme.labelColor, font: { size: 15, weight: '800' }, padding: 20 }
                }
            }
        }
    });
}

function initAdvancedEDA(data) {
    const runtimeCtx = document.getElementById('runtimeDistChart').getContext('2d');
    const genreCtx = document.getElementById('genreDistChart').getContext('2d');
    const theme = getChartTheme();

    new Chart(runtimeCtx, {
        type: 'bar',
        data: {
            labels: Object.keys(data.runtime_dist),
            datasets: [{
                label: 'จำนวนภาพยนตร์',
                data: Object.values(data.runtime_dist),
                backgroundColor: '#14213d', // Primary
                borderRadius: 8,
                barThickness: 50
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
                y: {
                    title: { display: true, text: 'MOVIE COUNT', color: theme.titleColor, font: { weight: '800' } },
                    beginAtZero: true,
                    grid: { color: theme.gridColor },
                    ticks: { color: theme.tickColor }
                },
                x: {
                    title: { display: true, text: 'RUNTIME BUCKETS (MINS)', color: theme.titleColor, font: { weight: '800' } },
                    grid: { display: false },
                    ticks: { color: theme.tickColor, font: { weight: '700' } }
                }
            }
        }
    });

    // 2. Genre Distribution (Doughnut Chart)
    if (data.genres) {
        const genreLabels = Object.keys(data.genres);
        const genreCounts = Object.values(data.genres);

        // Generate theme-appropriate colors (mix of Navy and Orange)
        const genreColors = genreLabels.map((_, i) => {
            const isNavy = i % 2 === 0;
            const opacity = 1 - (Math.floor(i / 2) * 0.15); // fade out over items
            return isNavy 
                ? `rgba(20, 33, 61, ${Math.max(0.4, opacity)})` // Navy
                : `rgba(252, 163, 17, ${Math.max(0.4, opacity)})`; // Orange
        });

        new Chart(genreCtx, {
            type: 'doughnut',
            data: {
                labels: genreLabels,
                datasets: [{
                    data: genreCounts,
                    backgroundColor: genreColors,
                    borderWidth: 2,
                    borderColor: '#ffffff'
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'right',
                        labels: {
                            color: theme.labelColor,
                            font: { family: 'Sarabun' }
                        }
                    },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                const total = context.dataset.data.reduce((a, b) => a + b, 0);
                                const value = context.raw;
                                const percentage = ((value / total) * 100).toFixed(1);
                                return ` ${context.label}: ${value} เรื่อง (${percentage}%)`;
                            }
                        }
                    }
                },
                cutout: '70%'
            }
        });
    }

    new Chart(document.getElementById('scoreCorrChart'), {
        type: 'scatter',
        data: {
            datasets: [{
                label: 'Movies',
                data: data.scatter.filter(m => m.Metascore).map(m => ({ x: m.Metascore, y: m.Rating, title: m.Title })),
                backgroundColor: 'rgba(252, 163, 17, 0.7)', // Accent
                borderColor: '#14213d', // Primary
                borderWidth: 1.5,
                pointRadius: 9,
                hoverPointRadius: 13
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                tooltip: { callbacks: { label: (ctx) => `${ctx.raw.title}: Metascore ${ctx.raw.x} | Rating ${ctx.raw.y}⭐` } }
            },
            scales: {
                x: {
                    title: { display: true, text: 'METASCORE SCORE', color: theme.titleColor, font: { weight: '800' } },
                    grid: { color: theme.gridColor },
                    ticks: { color: theme.tickColor }
                },
                y: {
                    title: { display: true, text: 'IMDB RATING', color: theme.titleColor, font: { weight: '800' } },
                    grid: { color: theme.gridColor },
                    ticks: { color: theme.tickColor }
                }
            }
        }
    });
}

function initYearlyTrends(trends) {
    const ctx = document.getElementById('yearlyTrendChart').getContext('2d');
    const theme = getChartTheme();

    yearlyChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: trends.map(t => t.Year),
            datasets: [
                {
                    label: 'รายได้รวม (ล้านเหรียญ)',
                    data: trends.map(t => t.Revenue_Millions),
                    backgroundColor: 'rgba(20, 33, 61, 0.8)', // Primary transparent
                    yAxisID: 'y',
                    borderRadius: 8
                },
                {
                    label: 'เรตติ้งเฉลี่ย',
                    data: trends.map(t => t.Rating),
                    type: 'line',
                    borderColor: '#fca311', // Accent
                    backgroundColor: '#fca311',
                    borderWidth: 4,
                    pointRadius: 6,
                    yAxisID: 'y1',
                    tension: 0.4
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            interaction: { mode: 'index', intersect: false },
            plugins: {
                legend: { display: true, labels: { color: theme.labelColor, font: { weight: '800' } } },
                tooltip: { backgroundColor: '#0f172a' }
            },
            scales: {
                y: {
                    title: { display: true, text: 'REVENUE ($M)', color: theme.titleColor, font: { weight: '800', size: 16 } },
                    ticks: { color: theme.tickColor, padding: 10 },
                    grid: { color: theme.gridColor }
                },
                y1: {
                    title: { display: true, text: 'AVG RATING', color: theme.titleColor, font: { weight: '800', size: 16 } },
                    position: 'right',
                    min: 5,
                    max: 8.5,
                    ticks: { color: theme.tickColor, padding: 10 },
                    grid: { display: false }
                },
                x: {
                    ticks: { color: theme.tickColor, font: { weight: '700', size: 14 }, padding: 15 },
                    grid: { display: false }
                }
            }
        }
    });
}

function initExplorer(data) {
    const genreFilter = document.getElementById('genreFilter');
    data.genres_list.forEach(g => {
        const opt = document.createElement('option');
        opt.value = g;
        opt.textContent = g;
        genreFilter.appendChild(opt);
    });

    const ctx = document.getElementById('scatterChart').getContext('2d');
    const theme = getChartTheme();

    scatterChart = new Chart(ctx, {
        type: 'scatter',
        data: {
            datasets: [{
                label: 'ข้อมูลภาพยนตร์',
                data: [],
                backgroundColor: 'rgba(245, 158, 11, 0.6)', // Amber accent
                borderColor: '#0f172a', // Deeper Primary
                borderWidth: 1.5,
                pointRadius: 9,
                hoverPointRadius: 13
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                tooltip: { 
                    backgroundColor: '#0f172a',
                    padding: 15,
                    callbacks: { label: (ctx) => `${ctx.raw.title}: ${ctx.raw.x}⭐ | รายได้ $${ctx.raw.y}M` } 
                }
            },
            scales: {
                x: {
                    title: { display: true, text: 'IMDB RATING (X)', color: theme.titleColor, font: { weight: '800', size: 16 } },
                    grid: { color: theme.gridColor },
                    ticks: { color: theme.tickColor, padding: 10 }
                },
                y: {
                    title: { display: true, text: 'REVENUE IN $M (Y)', color: theme.titleColor, font: { weight: '800', size: 16 } },
                    grid: { color: theme.gridColor },
                    ticks: { color: theme.tickColor, padding: 10 }
                }
            }
        }
    });

    // Event Listeners for new Master Dashboard controls
    genreFilter.addEventListener('change', () => window.updateDashboardFilters());
    document.getElementById('yearMin').addEventListener('input', () => window.updateDashboardFilters());
    document.getElementById('yearMax').addEventListener('input', () => window.updateDashboardFilters());
    document.getElementById('ratingFilter').addEventListener('input', () => window.updateDashboardFilters());

    window.updateDashboardFilters();
}

window.updateDashboardFilters = function() {
    if (!dashboardData) return;

    const genre = document.getElementById('genreFilter').value;
    const yearMin = parseInt(document.getElementById('yearMin').value);
    const yearMax = parseInt(document.getElementById('yearMax').value);
    const minRating = parseFloat(document.getElementById('ratingFilter').value);

    // Force constraints (range slider safety)
    const actualYearMin = Math.min(yearMin, yearMax);
    const actualYearMax = Math.max(yearMin, yearMax);

    // Update UI Labels
    document.getElementById('yearDisplay').innerText = `${actualYearMin} - ${actualYearMax}`;
    document.getElementById('ratingDisplay').innerText = minRating.toFixed(1);

    const filtered = dashboardData.all_movies.filter(m => {
        const matchesGenre = genre === 'All' || m.Genre.includes(genre);
        const matchesYear = m.Year >= actualYearMin && m.Year <= actualYearMax;
        const matchesRating = m.Rating >= minRating;
        return matchesGenre && matchesYear && matchesRating;
    });

    updateExplorerUI(filtered);
};

function updateExplorerUI(movies) {
    const container = document.getElementById('filter-metrics');
    if (!container) return;

    const count = movies.length;
    const avgRat = count > 0 ? (movies.reduce((a, b) => a + b.Rating, 0) / count).toFixed(1) : "0.0";
    const totalRev = count > 0 ? movies.reduce((a, b) => a + (b.Revenue_Millions || 0), 0).toFixed(0) : "0";

    container.innerHTML = `
        <div><small style="color:var(--text-secondary); font-weight:600; text-transform:uppercase; letter-spacing:1px;">จำนวนเรื่อง</small><h4 style="font-size: 2.2rem; color: var(--primary-color);">${count}</h4></div>
        <div><small style="color:var(--text-secondary); font-weight:600; text-transform:uppercase; letter-spacing:1px;">เรตติ้งเฉลี่ย</small><h4 style="font-size: 2.2rem; color: var(--accent-color);">${avgRat}</h4></div>
        <div><small style="color:var(--text-secondary); font-weight:600; text-transform:uppercase; letter-spacing:1px;">รายได้รวม</small><h4 style="font-size: 2.2rem; color: var(--primary-color);">$${totalRev}M</h4></div>
    `;

    if (scatterChart) {
        scatterChart.data.datasets[0].data = movies.map(m => ({ 
            x: m.Rating, 
            y: m.Revenue_Millions, 
            title: m.Title 
        }));
        scatterChart.update('none'); // Update without animation for snappiness
    }
}

window.moveSlide = function (direction) {
    const slides = document.querySelectorAll('.slide');
    if (!slides.length) return;

    slides[currentSlide].classList.remove('active');

    currentSlide += direction;
    if (currentSlide >= slides.length) currentSlide = 0;
    if (currentSlide < 0) currentSlide = slides.length - 1;

    slides[currentSlide].classList.add('active');
    updateSlideUI();
};

window.goToSlide = function (index) {
    const slides = document.querySelectorAll('.slide');
    if (!slides.length || index < 0 || index >= slides.length) return;
    
    slides[currentSlide].classList.remove('active');
    currentSlide = index;
    slides[currentSlide].classList.add('active');
    updateSlideUI();
};

function updateSlideUI() {
    const slides = document.querySelectorAll('.slide');
    const dots = document.querySelectorAll('.dot');
    const progressFill = document.getElementById('slideProgressFill');
    
    if (!slides.length) return;

    // Update Dots
    dots.forEach((dot, index) => {
        if (index === currentSlide) {
            dot.classList.add('active');
        } else {
            dot.classList.remove('active');
        }
    });

    // Update Progress Bar
    const progressPercentage = ((currentSlide + 1) / slides.length) * 100;
    if (progressFill) {
        progressFill.style.width = `${progressPercentage}%`;
    }
}

function initSlides() {
    const slides = document.querySelectorAll('.slide');
    const dotsContainer = document.getElementById('slideDots');
    
    if (!slides.length || !dotsContainer) return;

    // Generate Dots
    dotsContainer.innerHTML = '';
    slides.forEach((_, index) => {
        const dot = document.createElement('div');
        dot.className = 'dot';
        if (index === currentSlide) dot.classList.add('active');
        dot.onclick = () => window.goToSlide(index);
        dotsContainer.appendChild(dot);
    });

    // Initial UI Update
    updateSlideUI();

    // Keyboard Navigation
    document.addEventListener('keydown', (e) => {
        // Only trigger if a presentation slide section is somewhat in view
        // to prevent accidental sliding while reading other parts of the page.
        const presentationSection = document.getElementById('presentation');
        if (!presentationSection) return;
        
        const rect = presentationSection.getBoundingClientRect();
        const isInView = (rect.top <= window.innerHeight && rect.bottom >= 0);
        
        if (isInView) {
            if (e.key === 'ArrowRight') {
                window.moveSlide(1);
            } else if (e.key === 'ArrowLeft') {
                window.moveSlide(-1);
            }
        }
    });
}
function initRecommender(data) {
    const datalist = document.getElementById('movieList');
    Object.keys(data.similarity_map).forEach(title => {
        const opt = document.createElement('option');
        opt.value = title;
        datalist.appendChild(opt);
    });

    document.getElementById('searchBtn').addEventListener('click', () => {
        const title = document.getElementById('movieSearch').value;
        const recoNames = data.similarity_map[title];

        const container = document.getElementById('results');
        container.innerHTML = '';

        if (!recoNames) {
            container.innerHTML = '<p style="color: grey">กรุณาเลือกชื่อหนังที่ถูกต้อง</p>';
            return;
        }

        recoNames.forEach(name => {
            const movie = data.all_movies.find(m => m.Title === name);
            if (movie) {
                const card = document.createElement('div');
                card.className = 'rec-card';
                card.innerHTML = `
                    <h5>${movie.Title}</h5>
                    <p>ปี ${movie.Year} • ${movie.Director}</p>
                    <div class="rec-rating">⭐ ${movie.Rating}</div>
                `;
                container.appendChild(card);
            }
        });
    });
}

function initStrategicAnalytics(data) {
    const densityCtx = document.getElementById('revenueDensityChart').getContext('2d');
    const hitCtx = document.getElementById('hitRateChart').getContext('2d');
    const theme = getChartTheme();

    // 1. Revenue Density (Line Area chart)
    const latestYear = Math.max(...Object.keys(data.revenue_density.data));
    const densityData = data.revenue_density.data[latestYear];

    new Chart(densityCtx, {
        type: 'line',
        data: {
            labels: data.revenue_density.bins.map(b => `$${Math.round(b)}M`),
            datasets: [{
                label: `Revenue Distribution Intensity (${latestYear})`,
                data: densityData,
                fill: true,
                backgroundColor: 'rgba(252, 163, 17, 0.2)', // Accent transparent
                borderColor: '#fca311', // Accent
                borderWidth: 3,
                tension: 0.4,
                pointRadius: 0,
                hoverPointRadius: 5
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: true, labels: { color: theme.labelColor, font: { weight: '800' } } }
            },
            scales: {
                x: {
                    title: { display: true, text: 'REVENUE RANGE (MILLIONS $)', color: theme.titleColor, font: { weight: '800' } },
                    grid: { color: theme.gridColor },
                    ticks: { color: theme.tickColor }
                },
                y: {
                    title: { display: true, text: 'MOVIE FREQUENCY (COUNT)', color: theme.titleColor, font: { weight: '800' } },
                    grid: { color: theme.gridColor },
                    ticks: { color: theme.tickColor }
                }
            }
        }
    });

    // 2. Global Hit Probability by Genre
    new Chart(hitCtx, {
        type: 'bar',
        data: {
            labels: data.genre_hit_prob.map(g => g.Genre),
            datasets: [{
                label: 'Global Hit Chance (%)',
                data: data.genre_hit_prob.map(g => g.Probability),
                backgroundColor: 'rgba(20, 33, 61, 0.9)', // Primary transparent
                borderRadius: 12,
                barThickness: 32
            }]
        },
        options: {
            indexAxis: 'y',
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                tooltip: {
                    callbacks: {
                        label: (ctx) => `Probability: ${ctx.raw}% (Base: ${data.genre_hit_prob[ctx.dataIndex].Total} movies)`
                    }
                }
            },
            scales: {
                x: {
                    title: { display: true, text: 'SUCCESS PROBABILITY (%)', color: theme.titleColor, font: { weight: '800' } },
                    grid: { color: theme.gridColor },
                    ticks: { color: theme.tickColor },
                    max: 100
                },
                y: {
                    grid: { display: false },
                    ticks: { color: theme.labelColor, font: { size: 14, weight: '800' }, padding: 15 }
                }
            }
        }
    });
}

function initPredictor(data) {
    const genreSelect = document.getElementById('predGenre');
    if (!genreSelect) return;

    // Populate Genres
    data.genres_list.forEach(g => {
        const opt = document.createElement('option');
        opt.value = g;
        opt.textContent = g;
        genreSelect.appendChild(opt);
    });

    // Sync Slider Labels
    const syncSlider = (sliderId, labelId, formatFn) => {
        const slider = document.getElementById(sliderId);
        const label = document.getElementById(labelId);
        if (slider && label) {
            slider.addEventListener('input', (e) => {
                label.textContent = formatFn(e.target.value);
            });
        }
    };

    syncSlider('predRevenue', 'valRevenue', (val) => val);
    syncSlider('predRuntime', 'valRuntime', (val) => val);
    syncSlider('predVotes', 'valVotes', (val) => {
        return (val >= 1000) ? (val / 1000).toFixed(0) + 'K' : val;
    });

    // Predict Button Event
    const btnPredict = document.getElementById('btnPredict');
    if (btnPredict) {
        btnPredict.addEventListener('click', async () => {
            const genre = document.getElementById('predGenre').value;
            const revenue = document.getElementById('predRevenue').value;
            const runtime = document.getElementById('predRuntime').value;
            const votes = document.getElementById('predVotes').value;
            
            const resultScore = document.getElementById('predResult');
            const resultCircle = document.getElementById('resultCircle');
            const resultStatus = document.getElementById('predStatus');

            // Loading state
            btnPredict.disabled = true;
            btnPredict.textContent = "กำลังพยากรณ์...";
            resultCircle.classList.remove('active');
            resultScore.textContent = "--";
            resultStatus.textContent = "AI กำลังคำนวณ...";

            try {
                // Determine API URL (Localhost)
                const apiUrl = 'http://127.0.0.1:5000/predict';
                
                const response = await fetch(apiUrl, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        Genre: [genre],
                        Revenue_Millions: parseFloat(revenue),
                        Runtime_Minutes: parseFloat(runtime),
                        Votes: parseFloat(votes),
                        Metascore: 50 // Default average metascore assumption
                    })
                });

                if (!response.ok) {
                    throw new Error('Network response was not ok');
                }

                const result = await response.json();
                
                if (result.error) {
                    throw new Error(result.error);
                }

                // Success
                resultScore.textContent = result.prediction.toFixed(1);
                resultCircle.classList.add('active');
                
                if(result.prediction >= 7.5) {
                    resultStatus.textContent = "ยอดเยี่ยม! มีโอกาสสร้างกระแสตอบรับที่ดีมากจากผู้ชม";
                } else if(result.prediction >= 6.0) {
                    resultStatus.textContent = "ดีเยี่ยม! น่าจะได้รับความนิยมในระดับมาตรฐาน";
                } else {
                    resultStatus.textContent = "มีความเสี่ยง อาจไม่ใช่แนวทางตลาดหลักที่นิยม";
                }

            } catch (error) {
                console.error("Prediction error:", error);
                resultStatus.textContent = "❌ ไม่สามารถติดต่อ AI Server ได้ (โปรดตรวจสอบว่าเปิดแอพ Python หรือยัง)";
            } finally {
                btnPredict.disabled = false;
                btnPredict.textContent = "ทำนายเรตติ้ง (PREDICT)";
            }
        });
    }
}

async function initPerformanceCharts() {
    const actualCtx = document.getElementById('actualVsPredictedChart');
    const featureCtx = document.getElementById('featureImportanceMlChart');
    
    if (!actualCtx || !featureCtx) return;

    try {
        const response = await fetch('http://127.0.0.1:5000/model_performance');
        if (!response.ok) {
            console.warn('Backend ML data not found, charts will not render.');
            return;
        }
        
        const data = await response.json();
        const theme = getChartTheme();

        // 1. Actual vs Predicted Scatter Chart
        new Chart(actualCtx, {
            type: 'scatter',
            data: {
                datasets: [{
                    label: 'Predicted Ratings',
                    data: data.scatter,
                    backgroundColor: 'rgba(245, 158, 11, 0.6)', // accent orange
                    borderColor: 'rgba(245, 158, 11, 1)',
                    pointRadius: 4,
                    pointHoverRadius: 7
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        callbacks: {
                            label: (ctx) => `Actual: ${ctx.raw.x}⭐ | Predicted: ${ctx.raw.y}⭐`
                        }
                    }
                },
                scales: {
                    x: {
                        title: { display: true, text: 'ACTUAL RATING', color: theme.titleColor, font: { weight: '800' } },
                        grid: { color: theme.gridColor },
                        ticks: { color: theme.tickColor },
                        min: 1, max: 10
                    },
                    y: {
                        title: { display: true, text: 'PREDICTED RATING', color: theme.titleColor, font: { weight: '800' } },
                        grid: { color: theme.gridColor },
                        ticks: { color: theme.tickColor },
                        min: 1, max: 10
                    }
                }
            },
            plugins: [{
                id: 'diagonalLine',
                beforeDraw: chart => {
                    const ctx = chart.ctx;
                    const xAxis = chart.scales.x;
                    const yAxis = chart.scales.y;
                    ctx.save();
                    ctx.beginPath();
                    ctx.moveTo(xAxis.getPixelForValue(1), yAxis.getPixelForValue(1));
                    ctx.lineTo(xAxis.getPixelForValue(10), yAxis.getPixelForValue(10));
                    ctx.lineWidth = 2;
                    ctx.strokeStyle = 'rgba(20, 33, 61, 0.3)'; // Dark dashed line
                    ctx.setLineDash([5, 5]);
                    ctx.stroke();
                    ctx.restore();
                }
            }]
        });

        // 2. Feature Importance Bar Chart
        new Chart(featureCtx, {
            type: 'bar',
            data: {
                labels: data.featureImportance.labels,
                datasets: [{
                    label: 'Importance Score',
                    data: data.featureImportance.values,
                    backgroundColor: 'rgba(20, 33, 61, 0.8)', // Primary Dark
                    borderColor: 'rgba(20, 33, 61, 1)',
                    borderWidth: 1,
                    borderRadius: 4
                }]
            },
            options: {
                indexAxis: 'y',
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        callbacks: {
                            label: (ctx) => `Weight Score: ${ctx.raw.toFixed(4)}`
                        }
                    }
                },
                scales: {
                    x: {
                        title: { display: true, text: 'IMPACT FACTOR (WEIGHT)', color: theme.titleColor, font: { weight: '800' } },
                        grid: { color: theme.gridColor },
                        ticks: { color: theme.tickColor }
                    },
                    y: {
                        grid: { display: false },
                        ticks: { 
                            color: theme.labelColor, 
                            font: { size: 13, weight: '700' },
                            padding: 10
                        }
                    }
                }
            }
        });

    } catch (e) {
        console.error("Failed to init performance charts:", e);
    }
}
