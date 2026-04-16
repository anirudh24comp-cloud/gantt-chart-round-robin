/**
 * CPU Scheduling Algorithms
 * Round Robin (RR) and Preemptive Priority
 */

class Scheduler {
    /**
     * Round Robin Scheduling
     * @param {Array} processes - [{id, name, arrival, burst, priority}]
     * @param {number} quantum - Time quantum
     * @returns {Object} {gantt, stats, avgWT, avgTAT}
     */
    static roundRobin(processes, quantum) {
        const n = processes.length;
        const remaining = processes.map(p => p.burst);
        const completion = new Array(n).fill(0);
        const gantt = []; // [{process, start, end}]

        let time = 0;
        const queue = [];
        const arrived = new Array(n).fill(false);
        let completed = 0;

        // Find first arrival
        const minArrival = Math.min(...processes.map(p => p.arrival));
        time = minArrival;

        // Mark initially arrived processes
        for (let i = 0; i < n; i++) {
            if (processes[i].arrival <= time && !arrived[i]) {
                queue.push(i);
                arrived[i] = true;
            }
        }

        const maxTime = 200; // Safety limit
        while (completed < n && time < maxTime) {
            if (queue.length === 0) {
                // Find next arriving process
                let nextArrival = Infinity;
                for (let i = 0; i < n; i++) {
                    if (remaining[i] > 0 && processes[i].arrival > time) {
                        nextArrival = Math.min(nextArrival, processes[i].arrival);
                    }
                }
                if (nextArrival === Infinity) break;

                // Add idle block
                gantt.push({ process: null, start: time, end: nextArrival, idle: true });
                time = nextArrival;

                // Check arrivals
                for (let i = 0; i < n; i++) {
                    if (processes[i].arrival <= time && !arrived[i] && remaining[i] > 0) {
                        queue.push(i);
                        arrived[i] = true;
                    }
                }
                continue;
            }

            const idx = queue.shift();

            if (remaining[idx] <= 0) continue;

            const execTime = Math.min(quantum, remaining[idx]);
            const start = time;
            const end = time + execTime;

            gantt.push({
                process: processes[idx],
                processIndex: idx,
                start: start,
                end: end
            });

            remaining[idx] -= execTime;
            time = end;

            // Check arrivals during this execution
            for (let i = 0; i < n; i++) {
                if (processes[i].arrival > start && processes[i].arrival <= time && !arrived[i] && remaining[i] > 0) {
                    queue.push(i);
                    arrived[i] = true;
                }
            }

            if (remaining[idx] > 0) {
                queue.push(idx);
            } else {
                completion[idx] = time;
                completed++;
            }
        }

        // Calculate stats
        const stats = processes.map((p, i) => {
            const tat = completion[i] - p.arrival;
            const wt = tat - p.burst;
            return {
                process: p,
                completionTime: completion[i],
                turnaroundTime: tat,
                waitingTime: wt,
                responseTime: wt // Simplified
            };
        });

        // Calculate response times properly
        const firstExec = new Array(n).fill(-1);
        for (const g of gantt) {
            if (g.idle) continue;
            const idx = g.processIndex;
            if (firstExec[idx] === -1) {
                firstExec[idx] = g.start;
            }
        }
        stats.forEach((s, i) => {
            if (firstExec[i] !== -1) {
                s.responseTime = firstExec[i] - processes[i].arrival;
            }
        });

        const avgWT = stats.reduce((sum, s) => sum + s.waitingTime, 0) / n;
        const avgTAT = stats.reduce((sum, s) => sum + s.turnaroundTime, 0) / n;
        const avgRT = stats.reduce((sum, s) => sum + s.responseTime, 0) / n;

        return { gantt, stats, avgWT, avgTAT, avgRT };
    }

    /**
     * Preemptive Priority Scheduling
     * Lower priority number = higher priority
     * @param {Array} processes - [{id, name, arrival, burst, priority}]
     * @returns {Object} {gantt, stats, avgWT, avgTAT}
     */
    static preemptivePriority(processes) {
        const n = processes.length;
        const remaining = processes.map(p => p.burst);
        const completion = new Array(n).fill(0);
        const gantt = [];

        let time = 0;
        let completed = 0;
        const minArrival = Math.min(...processes.map(p => p.arrival));
        time = minArrival;

        const maxTime = 200;
        let prevProcess = -1;
        let blockStart = time;

        while (completed < n && time < maxTime) {
            // Find highest priority process that has arrived and has remaining burst
            let highestPriority = Infinity;
            let selectedIdx = -1;

            for (let i = 0; i < n; i++) {
                if (processes[i].arrival <= time && remaining[i] > 0) {
                    if (processes[i].priority < highestPriority ||
                        (processes[i].priority === highestPriority && processes[i].arrival < processes[selectedIdx].arrival)) {
                        highestPriority = processes[i].priority;
                        selectedIdx = i;
                    }
                }
            }

            if (selectedIdx === -1) {
                // No process available, find next arrival
                let nextArrival = Infinity;
                for (let i = 0; i < n; i++) {
                    if (remaining[i] > 0 && processes[i].arrival > time) {
                        nextArrival = Math.min(nextArrival, processes[i].arrival);
                    }
                }
                if (nextArrival === Infinity) break;

                // Close previous block if any
                if (prevProcess !== -1) {
                    gantt.push({
                        process: processes[prevProcess],
                        processIndex: prevProcess,
                        start: blockStart,
                        end: time
                    });
                }

                gantt.push({ process: null, start: time, end: nextArrival, idle: true });
                time = nextArrival;
                prevProcess = -1;
                blockStart = time;
                continue;
            }

            // Check if process changed (preemption)
            if (selectedIdx !== prevProcess) {
                if (prevProcess !== -1) {
                    gantt.push({
                        process: processes[prevProcess],
                        processIndex: prevProcess,
                        start: blockStart,
                        end: time
                    });
                }
                blockStart = time;
                prevProcess = selectedIdx;
            }

            // Execute for 1 unit
            remaining[selectedIdx]--;
            time++;

            if (remaining[selectedIdx] === 0) {
                completion[selectedIdx] = time;
                completed++;

                // Close block
                gantt.push({
                    process: processes[selectedIdx],
                    processIndex: selectedIdx,
                    start: blockStart,
                    end: time
                });
                prevProcess = -1;
                blockStart = time;
            }
        }

        // Calculate stats
        const stats = processes.map((p, i) => {
            const tat = completion[i] - p.arrival;
            const wt = tat - p.burst;
            return {
                process: p,
                completionTime: completion[i],
                turnaroundTime: tat,
                waitingTime: wt,
                responseTime: wt
            };
        });

        // Calculate response times
        const firstExec = new Array(n).fill(-1);
        for (const g of gantt) {
            if (g.idle) continue;
            const idx = g.processIndex;
            if (firstExec[idx] === -1) {
                firstExec[idx] = g.start;
            }
        }
        stats.forEach((s, i) => {
            if (firstExec[i] !== -1) {
                s.responseTime = firstExec[i] - processes[i].arrival;
            }
        });

        const avgWT = stats.reduce((sum, s) => sum + s.waitingTime, 0) / n;
        const avgTAT = stats.reduce((sum, s) => sum + s.turnaroundTime, 0) / n;
        const avgRT = stats.reduce((sum, s) => sum + s.responseTime, 0) / n;

        return { gantt, stats, avgWT, avgTAT, avgRT };
    }
}