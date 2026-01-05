// --- LOGIC CORE ---
const app = {
    state: {
        isRunning: false,
        mode: 'bad', // 'bad' | 'good'
        eventsA: [],
        eventsB: [],
        lastProcessed: { A: null, B: null }, // Track processed events to handle injections
        step: 0,
        timer: null,
        speed: 1000 // Animation speed in ms
    },
    
    // UI References
    ui: {
        calA: document.getElementById('cal-a-list'),
        calB: document.getElementById('cal-b-list'),
        countA: document.getElementById('count-a'),
        countB: document.getElementById('count-b'),
        secA: document.getElementById('sec-a'),
        secB: document.getElementById('sec-b'),
        packet: document.getElementById('packet'),
        console: document.getElementById('console-output'),
        statusBubble: document.getElementById('status-bubble'),
        chartStatus: document.getElementById('chart-status'),
        chart: null
    },

    // Initialize
    init() {
        this.setupChart();
        this.reset();
    },

    setupChart() {
        const ctx = document.getElementById('eventChart').getContext('2d');
        this.ui.chart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: ['Start'],
                datasets: [{
                    label: '總事件數 (Total Events)',
                    data: [1],
                    borderColor: '#ef4444', // Red-500
                    backgroundColor: 'rgba(239, 68, 68, 0.1)',
                    borderWidth: 2,
                    tension: 0.4,
                    fill: true,
                    pointRadius: 4
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false, // Important for container fitting
                scales: {
                    y: { beginAtZero: true, title: { display: true, text: 'Count' } }
                },
                animation: { duration: 0 } // Disable chart animation for performance during loop
            }
        });
    },

    reset() {
        this.stop();
        this.state.eventsA = [{ id: 1, title: '19:00 Vibe Coding 發想', tag: null, origin: 'A', time: '19:00' }];
        this.state.eventsB = [];
        this.state.lastProcessed = { A: null, B: null };
        this.state.step = 0;
        
        // Clear UI
        this.ui.calA.innerHTML = '';
        this.ui.calB.innerHTML = '';
        this.ui.console.innerHTML = '<div class="text-stone-500 mb-2"># System Reset. Ready.</div>';
        
        // Reset Chart
        this.ui.chart.data.labels = ['Start'];
        this.ui.chart.data.datasets[0].data = [1];
        this.ui.chart.data.datasets[0].borderColor = '#f97316'; // Reset color
        this.ui.chart.update();

        // Initial Render
        this.renderEvent(this.ui.calA, this.state.eventsA[0]);
        this.updateCounts();
        this.log('系統重置完成。A 行事曆初始行程：19:00 Vibe Coding 發想');
    },

    startSimulation(mode) {
        if (this.state.isRunning) return;
        this.reset();
        this.state.mode = mode;
        this.state.isRunning = true;
        
        // Set speed based on mode - Bad mode should be faster/chaotic
        this.state.speed = mode === 'bad' ? 300 : 1200; 

        // Update Chart Color
        this.ui.chart.data.datasets[0].borderColor = mode === 'bad' ? '#ef4444' : '#10b981';
        this.ui.chart.data.datasets[0].backgroundColor = mode === 'bad' ? 'rgba(239, 68, 68, 0.1)' : 'rgba(16, 185, 129, 0.1)';
        this.ui.chart.update();
        
        this.log(`🚀 開始模擬：${mode === 'bad' ? '災難劇本 (無標籤)' : 'Vibe 解法 (有標籤)'}`);
        this.ui.chartStatus.innerText = "Simulation Running...";
        this.ui.chartStatus.className = "text-xs text-white bg-green-500 px-3 py-1 rounded-full animate-pulse";
        
        this.loop();
    },

    stop() {
        this.state.isRunning = false;
        clearTimeout(this.state.timer);
        this.ui.chartStatus.innerText = "Simulation Stopped";
        this.ui.chartStatus.className = "text-xs text-stone-500 bg-stone-100 px-3 py-1 rounded-full";
    },

    async loop() {
        if (!this.state.isRunning) return;

        // Stop conditions / Disaster limits
        const totalEvents = this.state.eventsA.length + this.state.eventsB.length;
        if (this.state.mode === 'bad' && totalEvents > 50) {
            this.log('🚨 系統崩潰！事件過多 (Quota Exceeded)，模擬停止。', 'error');
            this.showStatus('💥 SYSTEM CRASHED', 'bg-red-600');
            document.body.classList.add('animate-pulse'); 
            setTimeout(() => document.body.classList.remove('animate-pulse'), 500);
            this.stop();
            return;
        }
        
        // Good mode stop condition: extended to allow bi-directional demo
        if (this.state.mode === 'good' && this.state.step > 4) {
            this.log('✅ 系統穩定。雙向同步驗證完成，同步結束。', 'success');
            this.showStatus('✨ SYNC COMPLETE', 'bg-emerald-600');
            this.stop();
            return;
        }

        // Phase 1: A -> B
        await this.syncPhase('A', 'B');
        
        // --- INJECTION EVENT FOR BI-DIRECTIONAL DEMO ---
        // Inject an event into B after the first full cycle (Step 1) in Good Mode
        if (this.state.isRunning && this.state.mode === 'good' && this.state.step === 1) {
            this.log('✨ [模擬] 使用者在 Bob 日曆新增了行程：12:00 午餐約會', 'info');
            const userEvent = { 
                id: Date.now() + 999, 
                title: '12:00 午餐約會', 
                tag: null, 
                origin: 'B',
                time: '12:00'
            };
            this.state.eventsB.push(userEvent);
            this.renderEvent(this.ui.calB, userEvent);
            this.updateCounts();
            this.ui.secB.classList.add('ring-4', 'ring-emerald-300'); // Highlight Bob
            await this.wait(600);
            this.ui.secB.classList.remove('ring-4', 'ring-emerald-300');
        }
        
        // Phase 2: B -> A
        if (this.state.isRunning) {
            await this.syncPhase('B', 'A');
        }

        this.state.step++;
        
        // Recursive loop with delay
        if (this.state.isRunning) {
            // Accelerate speed in bad mode
            let delay = this.state.speed;
            if(this.state.mode === 'bad') delay = Math.max(50, delay * 0.8);
            
            this.state.timer = setTimeout(() => this.loop(), delay);
        }
    },

    async syncPhase(source, target) {
        const sourceEvents = source === 'A' ? this.state.eventsA : this.state.eventsB;
        const targetEvents = source === 'A' ? this.state.eventsB : this.state.eventsA;
        const sourceEl = source === 'A' ? this.ui.secA : this.ui.secB;
        const targetEl = source === 'A' ? this.ui.secB : this.ui.secA;
        const targetCalEl = source === 'A' ? this.ui.calB : this.ui.calA;
        const ignoreTag = source === 'A' ? 'FROM_B' : 'FROM_A';
        const myTag = source === 'A' ? 'FROM_A' : 'FROM_B';

        // Highlight Secretary
        sourceEl.classList.add('scale-110', 'ring-4', 'ring-orange-300');
        if(this.state.mode === 'good' || this.state.step < 3) {
             this.showStatus(`秘書 ${source} 檢查行程中...`, 'bg-stone-800');
        }
        await this.wait(this.state.mode === 'bad' ? 100 : 500);

        // --- VIBE LOGIC CHECK ---
        
        // Logic: Look at the last event. If it's already been processed by this sync direction, skip it.
        // This simulates "Checking for new changes" without re-processing old ones in this simplified loop.
        const lastEvent = sourceEvents[sourceEvents.length - 1];
        
        if (!lastEvent) {
            sourceEl.classList.remove('scale-110', 'ring-4', 'ring-orange-300');
            return; 
        }

        // If we already processed this exact event ID for this direction, skip to avoid "dumb" looping on the same item
        // UNLESS we are in bad mode, where we want to act dumb and re-copy things if they "look" new (but here we just use infinite growing tail)
        if (this.state.mode === 'good' && this.state.lastProcessed[source] === lastEvent.id) {
             // Nothing new to sync
             sourceEl.classList.remove('scale-110', 'ring-4', 'ring-orange-300');
             return;
        }

        let shouldCopy = true;
        let reason = '';

        if (this.state.mode === 'good') {
            if (lastEvent.tag === ignoreTag) {
                shouldCopy = false;
                reason = `發現標籤 ${ignoreTag}，這是回音。忽略。`;
            }
        } else {
            reason = '判定為新行程。';
        }

        // Mark as processed for this direction so we don't check it again in next loop step
        this.state.lastProcessed[source] = lastEvent.id;

        if (shouldCopy) {
            if(this.state.mode === 'good' || this.state.step < 3) {
                this.log(`秘書 ${source}: ${reason} 準備複製...`);
            }
            
            // Animate Packet
            await this.animatePacket(sourceEl, targetEl);

            // Create Event
            const newEvent = {
                id: Date.now(),
                title: lastEvent.title,
                tag: this.state.mode === 'good' ? myTag : null,
                origin: source,
                time: lastEvent.time || '19:00'
            };
            
            targetEvents.push(newEvent);
            this.renderEvent(targetCalEl, newEvent);
            this.updateCounts();
            
            if(this.state.mode === 'good' || this.state.step < 2) {
                this.log(`✅ 秘書 ${source}: 已複製到 ${target} ${newEvent.tag ? '(貼上標籤 '+newEvent.tag+')' : ''}`);
            }
        } else {
            this.log(`🛑 秘書 ${source}: ${reason}`, 'success');
            sourceEl.classList.add('border-red-500'); // Brief flash
            await this.wait(200);
            sourceEl.classList.remove('border-red-500');
        }

        sourceEl.classList.remove('scale-110', 'ring-4', 'ring-orange-300');
        await this.wait(this.state.mode === 'bad' ? 50 : 200);
    },

    // --- UI HELPERS ---

    renderEvent(container, event) {
        const el = document.createElement('div');
        // Styling to look like a Google Calendar Event block
        el.className = 'pop-in p-2 rounded text-xs shadow-sm border-l-4 mb-1 flex justify-between items-center ' + 
                       (event.tag === 'FROM_A' ? 'bg-blue-50 border-blue-500 text-blue-900' : 
                        event.tag === 'FROM_B' ? 'bg-emerald-50 border-emerald-500 text-emerald-900' : 
                        'bg-orange-50 border-orange-500 text-orange-900'); // Default/Bad is Orange
        
        const tagHtml = event.tag 
            ? `<span class="text-[10px] px-1 py-0.5 rounded font-mono ${event.tag === 'FROM_A' ? 'bg-blue-200 text-blue-800' : 'bg-emerald-200 text-emerald-800'}">🏷️ ${event.tag}</span>` 
            : '<span class="text-[10px] text-red-500 font-bold font-mono">⚠️ No Tag</span>';
        
        const timeDisplay = event.time ? `${event.time} - ${parseInt(event.time)+1}:00` : '19:00 - 20:00';

        // The visual representation of "19:00 Vibe Coding 發想"
        el.innerHTML = `
            <div class="flex flex-col truncate">
                <span class="font-bold truncate">${event.title}</span>
                <span class="text-[10px] opacity-75">${timeDisplay}</span>
            </div>
            ${tagHtml}
        `;
        container.appendChild(el);
        
        // Auto scroll to bottom to see the "infinite growth"
        container.scrollTop = container.scrollHeight;
    },

    log(msg, type = 'info') {
        const el = document.createElement('div');
        el.className = `mb-1 font-mono ${type === 'error' ? 'text-red-400 font-bold' : type === 'success' ? 'text-emerald-400' : 'text-stone-300'}`;
        const time = new Date().toLocaleTimeString('zh-TW', {hour12: false, hour:'2-digit', minute:'2-digit', second:'2-digit'});
        el.innerHTML = `<span class="opacity-50">[${time}]</span> ${msg}`;
        this.ui.console.appendChild(el);
        this.ui.console.scrollTop = this.ui.console.scrollHeight;
    },

    updateCounts() {
        const cA = this.state.eventsA.length;
        const cB = this.state.eventsB.length;
        this.ui.countA.innerText = cA;
        this.ui.countB.innerText = cB;

        // Update Chart
        const total = cA + cB;
        this.ui.chart.data.labels.push('');
        this.ui.chart.data.datasets[0].data.push(total);
        this.ui.chart.update();
    },

    showStatus(msg, bgClass) {
        const bubble = this.ui.statusBubble;
        bubble.innerText = msg;
        bubble.className = `absolute top-10 text-white text-xs px-4 py-2 rounded-full shadow-lg transition-all duration-300 z-50 whitespace-nowrap ${bgClass}`;
        bubble.style.opacity = '1';
        setTimeout(() => { bubble.style.opacity = '0'; }, 1000);
    },

    async animatePacket(fromEl, toEl) {
        return new Promise(resolve => {
            const packet = this.ui.packet;
            const fromRect = fromEl.getBoundingClientRect();
            const toRect = toEl.getBoundingClientRect();
            const containerRect = fromEl.offsetParent.getBoundingClientRect(); 

            // Calculate positions relative to container
            const startX = fromRect.left - containerRect.left + (fromRect.width / 2) - 28;
            const startY = fromRect.top - containerRect.top + (fromRect.height / 2) - 28;
            const endX = toRect.left - containerRect.left + (toRect.width / 2) - 28;
            const endY = toRect.top - containerRect.top + (toRect.height / 2) - 28;

            // Set initial state
            packet.style.left = `${startX}px`;
            packet.style.top = `${startY}px`;
            packet.style.opacity = '1';
            packet.style.transform = 'scale(1)';
            packet.style.transition = 'none';

            // Force reflow
            packet.offsetHeight;

            // Animate - faster in bad mode
            const duration = this.state.mode === 'bad' ? 0.2 : 0.5;
            packet.style.transition = `all ${duration}s cubic-bezier(0.4, 0.0, 0.2, 1)`;
            packet.style.left = `${endX}px`;
            packet.style.top = `${endY}px`;

            setTimeout(() => {
                packet.style.opacity = '0';
                packet.style.transform = 'scale(0.5)';
                resolve();
            }, duration * 1000);
        });
    },

    wait(ms) { return new Promise(r => setTimeout(r, ms)); }
};

// Start
window.addEventListener('load', () => app.init());

