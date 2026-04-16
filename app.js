/**
 * CPU Scheduling Visualizer — App Controller
 * Handles UI, animations, and orchestrates the visualization
 */

const PROCESS_COLORS = [
    '#6C5CE7', '#00CEC9', '#FD79A8', '#FDCB6E',
    '#00B894', '#E17055', '#0984E3', '#D63031'
];

const COLOR_CLASSES = [
    'color-p1', 'color-p2', 'color-p3', 'color-p4',
    'color-p5', 'color-p6', 'color-p7', 'color-p8'
];

let processCount = 0;

// ============================================
// Speed Settings
// ============================================

function getAnimDelay() {
    const speed = document.getElementById('animSpeed').value;
    switch (speed) {
        case 'slow': return { block: 500, stat: 300, metric: 200, stagger: 120 };
        case 'fast': return { block: 120, stat: 100, metric: 60, stagger: 40 };
        default: return { block: 280, stat: 180, metric: 120, stagger: 70 };
    }
}

// ============================================
// Process Table Management
// ============================================

function addProcess(arrival = '', burst = '', priority = '') {
    if (processCount >= 8) return;

    const tbody = document.getElementById('processTableBody');
    const row = document.createElement('tr');
    const idx = processCount;
    const name = `P${idx + 1}`;
    const color = PROCESS_COLORS[idx % PROCESS_COLORS.length];

    row.id = `processRow_${idx}`;
    row.style.animation = 'fadeInUp 0.3s ease-out';

    row.innerHTML = `
        <td>
            <div class="process-name">
                <span class="process-dot" style="background:${color};box-shadow:0 0 8px ${color}55"></span>
                ${name}
            </div>
        </td>
        <td><input type="number" class="input-field proc-arrival" value="${arrival}" min="0" max="50" placeholder="0" data-idx="${idx}"></td>
        <td><input type="number" class="input-field proc-burst" value="${burst}" min="1" max="30" placeholder="1" data-idx="${idx}"></td>
        <td><input type="number" class="input-field proc-priority" value="${priority}" min="1" max="10" placeholder="1" data-idx="${idx}"></td>
        <td>
            <button class="btn-remove" onclick="removeProcess(${idx})" title="Remove process">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
            </button>
        </td>
    `;

    tbody.appendChild(row);
    processCount++;
}

function removeProcess(idx) {
    const row = document.getElementById(`processRow_${idx}`);
    if (row) {
        row.style.animation = 'fadeInUp 0.2s ease-out reverse';
        setTimeout(() => {
            row.remove();
            reindexProcesses();
        }, 200);
    }
}

function reindexProcesses() {
    const tbody = document.getElementById('processTableBody');
    const rows = tbody.querySelectorAll('tr');
    processCount = 0;

    rows.forEach((row, i) => {
        const color = PROCESS_COLORS[i % PROCESS_COLORS.length];
        const name = `P${i + 1}`;

        row.id = `processRow_${i}`;
        row.querySelector('.process-name').innerHTML = `
            <span class="process-dot" style="background:${color};box-shadow:0 0 8px ${color}55"></span>
            ${name}
        `;

        row.querySelectorAll('input').forEach(inp => inp.dataset.idx = i);
        row.querySelector('.btn-remove').setAttribute('onclick', `removeProcess(${i})`);

        processCount++;
    });
}

function getProcesses() {
    const tbody = document.getElementById('processTableBody');
    const rows = tbody.querySelectorAll('tr');
    const processes = [];

    rows.forEach((row, i) => {
        const arrival = parseInt(row.querySelector('.proc-arrival').value) || 0;
        const burst = parseInt(row.querySelector('.proc-burst').value) || 1;
        const priority = parseInt(row.querySelector('.proc-priority').value) || 1;

        processes.push({
            id: i,
            name: `P${i + 1}`,
            arrival: arrival,
            burst: burst,
            priority: priority,
            color: PROCESS_COLORS[i % PROCESS_COLORS.length],
            colorClass: COLOR_CLASSES[i % COLOR_CLASSES.length]
        });
    });

    return processes;
}

function loadPreset() {
    // Clear existing
    document.getElementById('processTableBody').innerHTML = '';
    processCount = 0;

    // Preset data
    const presets = [
        { arrival: 0, burst: 5, priority: 3 },
        { arrival: 1, burst: 3, priority: 1 },
        { arrival: 2, burst: 8, priority: 4 },
        { arrival: 3, burst: 6, priority: 2 },
    ];

    presets.forEach((p, i) => {
        setTimeout(() => {
            addProcess(p.arrival, p.burst, p.priority);
        }, i * 100);
    });

    document.getElementById('timeQuantum').value = 3;
}

// ============================================
// Initialize default processes
// ============================================

function initDefaults() {
    addProcess(0, 5, 3);
    addProcess(1, 3, 1);
    addProcess(2, 8, 4);
    addProcess(3, 6, 2);
}

// ============================================
// Run Scheduling
// ============================================

function runScheduling() {
    const processes = getProcesses();
    if (processes.length < 2) {
        alert('Please add at least 2 processes.');
        return;
    }

    const quantum = parseInt(document.getElementById('timeQuantum').value) || 3;

    // Run algorithms
    const rrResult = Scheduler.roundRobin(processes, quantum);
    const ppResult = Scheduler.preemptivePriority(processes);

    // Update quantum badge
    document.getElementById('quantumBadge').textContent = `Q=${quantum}`;

    // Show sections
    showSection('rrSection');
    showSection('ppSection');
    showSection('comparisonSection');

    // Render with staggered animations
    const delays = getAnimDelay();

    setTimeout(() => {
        renderGantt('rrGantt', 'rrTimeline', rrResult.gantt, processes, delays);
        renderStats('rrStats', rrResult.stats, processes, delays, 'rr');
        renderMetrics('rrMetrics', rrResult, 'rr-color', delays);
    }, 300);

    setTimeout(() => {
        renderGantt('ppGantt', 'ppTimeline', ppResult.gantt, processes, delays);
        renderStats('ppStats', ppResult.stats, processes, delays, 'pp');
        renderMetrics('ppMetrics', ppResult, 'pp-color', delays);
    }, 800);

    setTimeout(() => {
        renderComparison(rrResult, ppResult, processes, delays);
    }, 1400);

    // Scroll to results
    setTimeout(() => {
        document.getElementById('rrSection').scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 400);
}

function showSection(id) {
    const el = document.getElementById(id);
    el.classList.remove('hidden');
    el.style.animation = 'fadeInUp 0.6s ease-out both';
}

// ============================================
// Render Gantt Chart
// ============================================

function renderGantt(ganttId, timelineId, ganttData, processes, delays) {
    const ganttEl = document.getElementById(ganttId);
    const timelineEl = document.getElementById(timelineId);

    ganttEl.innerHTML = '';
    timelineEl.innerHTML = '';

    const totalTime = ganttData.length > 0 ? ganttData[ganttData.length - 1].end : 0;
    const unitWidth = Math.max(44, Math.min(70, 900 / Math.max(totalTime, 1)));

    ganttData.forEach((block, i) => {
        const duration = block.end - block.start;
        const width = duration * unitWidth;

        // Gantt Block
        const blockEl = document.createElement('div');
        blockEl.className = 'gantt-block';
        blockEl.style.width = `${width}px`;
        blockEl.style.minWidth = `${width}px`;

        if (block.idle) {
            blockEl.classList.add('idle-block');
            blockEl.textContent = 'idle';
        } else {
            const color = block.process.color;
            blockEl.style.backgroundColor = color;
            blockEl.style.boxShadow = `0 2px 12px ${color}44`;
            blockEl.textContent = block.process.name;

            // Tooltip
            const tooltip = document.createElement('div');
            tooltip.className = 'block-tooltip';
            tooltip.innerHTML = `<strong>${block.process.name}</strong> &nbsp;|&nbsp; t=${block.start}→${block.end} &nbsp;|&nbsp; Δ=${duration}`;
            blockEl.appendChild(tooltip);
        }

        ganttEl.appendChild(blockEl);

        // Animate in with stagger
        setTimeout(() => {
            blockEl.classList.add('animate-in');
            blockEl.classList.add('executing');
            setTimeout(() => blockEl.classList.remove('executing'), 600);
        }, i * delays.block);

        // Timeline marker
        const marker = document.createElement('div');
        marker.className = 'timeline-marker';
        marker.style.width = `${width}px`;
        marker.style.minWidth = `${width}px`;
        marker.textContent = block.start;
        timelineEl.appendChild(marker);

        setTimeout(() => {
            marker.classList.add('show');
        }, i * delays.block + 100);
    });

    // Final time marker
    if (ganttData.length > 0) {
        const lastTime = ganttData[ganttData.length - 1].end;
        const finalMarker = document.createElement('div');
        finalMarker.className = 'timeline-marker';
        finalMarker.style.minWidth = '20px';
        finalMarker.textContent = lastTime;
        timelineEl.appendChild(finalMarker);

        setTimeout(() => {
            finalMarker.classList.add('show');
        }, ganttData.length * delays.block + 100);
    }
}

// ============================================
// Render Stats Per Process
// ============================================

function renderStats(containerId, stats, processes, delays, type) {
    const container = document.getElementById(containerId);
    container.innerHTML = '';

    stats.forEach((s, i) => {
        const card = document.createElement('div');
        card.className = 'stat-card';

        const color = s.process.color;

        card.innerHTML = `
            <div class="stat-dot" style="background:${color};box-shadow:0 0 10px ${color}44">
                ${s.process.name}
            </div>
            <div class="stat-info">
                <div class="stat-process-name">${s.process.name}</div>
                <div class="stat-details">
                    <span>CT=${s.completionTime}</span>
                    <span>TAT=${s.turnaroundTime}</span>
                    <span>WT=${s.waitingTime}</span>
                    <span>RT=${s.responseTime}</span>
                </div>
            </div>
        `;

        container.appendChild(card);

        setTimeout(() => {
            card.classList.add('show');
        }, (stats.length * delays.block) + (i * delays.stagger) + 200);
    });
}

// ============================================
// Render Metrics Summary
// ============================================

function renderMetrics(containerId, result, colorClass, delays) {
    const container = document.getElementById(containerId);

    container.innerHTML = `
        <div class="metrics-row">
            <div class="metric-item" id="${containerId}_m1">
                <div class="metric-value ${colorClass}">${result.avgWT.toFixed(2)}</div>
                <div class="metric-label">Avg Waiting Time</div>
            </div>
            <div class="metric-item" id="${containerId}_m2">
                <div class="metric-value ${colorClass}">${result.avgTAT.toFixed(2)}</div>
                <div class="metric-label">Avg Turnaround Time</div>
            </div>
            <div class="metric-item" id="${containerId}_m3">
                <div class="metric-value ${colorClass}">${result.avgRT.toFixed(2)}</div>
                <div class="metric-label">Avg Response Time</div>
            </div>
        </div>
    `;

    const totalBlockDelay = result.stats.length * delays.block + result.stats.length * delays.stagger + 400;

    for (let j = 1; j <= 3; j++) {
        const el = document.getElementById(`${containerId}_m${j}`);
        if (el) {
            setTimeout(() => {
                el.classList.add('show');
            }, totalBlockDelay + j * delays.metric);
        }
    }
}

// ============================================
// Render Comparison
// ============================================

function renderComparison(rrResult, ppResult, processes, delays) {
    const container = document.getElementById('comparisonGrid');

    let rowsHTML = '';

    // Per-process comparison
    processes.forEach((p, i) => {
        const rrStat = rrResult.stats[i];
        const ppStat = ppResult.stats[i];

        const wtWinner = rrStat.waitingTime <= ppStat.waitingTime ? 'winner' : '';
        const wtWinnerPP = ppStat.waitingTime <= rrStat.waitingTime ? 'winner' : '';
        const tatWinner = rrStat.turnaroundTime <= ppStat.turnaroundTime ? 'winner' : '';
        const tatWinnerPP = ppStat.turnaroundTime <= rrStat.turnaroundTime ? 'winner' : '';

        rowsHTML += `
            <tr>
                <td>
                    <div class="process-name" style="font-size:0.82rem">
                        <span class="process-dot" style="background:${p.color};box-shadow:0 0 6px ${p.color}44"></span>
                        ${p.name}
                    </div>
                </td>
                <td class="highlight-rr ${wtWinner}">${rrStat.waitingTime}</td>
                <td class="highlight-pp ${wtWinnerPP}">${ppStat.waitingTime}</td>
                <td class="highlight-rr ${tatWinner}">${rrStat.turnaroundTime}</td>
                <td class="highlight-pp ${tatWinnerPP}">${ppStat.turnaroundTime}</td>
            </tr>
        `;
    });

    // Averages row
    const avgWTWinner = rrResult.avgWT <= ppResult.avgWT ? 'winner' : '';
    const avgWTWinnerPP = ppResult.avgWT <= rrResult.avgWT ? 'winner' : '';
    const avgTATWinner = rrResult.avgTAT <= ppResult.avgTAT ? 'winner' : '';
    const avgTATWinnerPP = ppResult.avgTAT <= rrResult.avgTAT ? 'winner' : '';

    rowsHTML += `
        <tr style="border-top: 2px solid var(--border-glow); font-weight:700">
            <td style="font-weight:800; color: var(--text-primary)">Average</td>
            <td class="highlight-rr ${avgWTWinner}">${rrResult.avgWT.toFixed(2)}</td>
            <td class="highlight-pp ${avgWTWinnerPP}">${ppResult.avgWT.toFixed(2)}</td>
            <td class="highlight-rr ${avgTATWinner}">${rrResult.avgTAT.toFixed(2)}</td>
            <td class="highlight-pp ${avgTATWinnerPP}">${ppResult.avgTAT.toFixed(2)}</td>
        </tr>
    `;

    container.innerHTML = `
        <div class="comparison-title">★ = Better or Equal Performance</div>
        <div class="comparison-table-wrapper">
            <table class="comparison-table">
                <thead>
                    <tr>
                        <th>Process</th>
                        <th style="color:var(--accent-tertiary)">RR — WT</th>
                        <th style="color:var(--accent-warm)">PP — WT</th>
                        <th style="color:var(--accent-tertiary)">RR — TAT</th>
                        <th style="color:var(--accent-warm)">PP — TAT</th>
                    </tr>
                </thead>
                <tbody id="compTableBody">
                    ${rowsHTML}
                </tbody>
            </table>
        </div>
    `;

    // Animate rows
    const rows = container.querySelectorAll('tbody tr');
    rows.forEach((row, i) => {
        setTimeout(() => {
            row.classList.add('show');
        }, i * delays.stagger + 100);
    });
}

// ============================================
// Init
// ============================================

document.addEventListener('DOMContentLoaded', () => {
    initDefaults();

    // Add entrance animations for header and hero
    const header = document.getElementById('header');
    header.style.animation = 'fadeInUp 0.5s ease-out';

    const hero = document.getElementById('hero');
    hero.style.animation = 'fadeInUp 0.7s ease-out 0.1s both';
});