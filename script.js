        // --- 1. STATE MANAGEMENT ---
        // 'tasks' holds all task data. 'currentFilter' tracks which tasks to show.
        let tasks = [];
        let currentFilter = 'All';

        const form = document.getElementById('task-form');
        const taskList = document.getElementById('task-list');

        // --- 2. INITIALIZATION ---
        // Sets the current date and loads saved tasks when the app starts
        function init() {
            updateDate();
            loadTasks();
        }

        // --- 3. CLOUD SYNC SIMULATION (API MOCKING) ---
        // Simulates network latency and UI updates to represent saving data to a server
        async function mockCloudDelay(ms = 300) {
            const status = document.getElementById('cloud-status');
            status.className = 'cloud-status syncing';
            status.innerHTML = '☁️ Syncing...';
            return new Promise(resolve => setTimeout(resolve, ms));
        }
        function resolveCloud() {
            const status = document.getElementById('cloud-status');
            status.className = 'cloud-status connected';
            status.innerHTML = '☁️ Synced';
        }

        // --- 4. DATA PERSISTENCE (LOCAL STORAGE) ---
        // Functions to save and retrieve tasks from the browser's local storage
        async function loadTasks() {
            await mockCloudDelay(400);
            const saved = localStorage.getItem('timeflow_demo_tasks');
            if (saved) tasks = JSON.parse(saved);
            resolveCloud();
            renderTasks();
            updateStats();
        }

        async function saveTasks() {
            await mockCloudDelay(300);
            localStorage.setItem('timeflow_demo_tasks', JSON.stringify(tasks));
            resolveCloud();
        }

        // --- 5. VIEW ROUTING (SPA NAVIGATION) ---
        // Swaps the active display between the landing page and the main task app
        function switchView(view) {
            document.getElementById('landing-view').classList.remove('active');
            document.getElementById('app-view').classList.remove('active');
            setTimeout(() => document.getElementById(view).classList.add('active'), 200);
        }

        function showArchitecture() {
            const aboutSection = document.getElementById('about');
            if (aboutSection.style.display === 'none') {
                aboutSection.style.display = 'block';
                aboutSection.classList.add('fade-in-up');
            }
            setTimeout(() => {
                aboutSection.scrollIntoView({ behavior: 'smooth' });
            }, 50);
        }

        function format12Hour(time) {
            if (!time) return '';
            let [h, m] = time.split(':');
            h = parseInt(h);
            const ampm = h >= 12 ? 'PM' : 'AM';
            h = h % 12 || 12;
            return `${h}:${m} ${ampm}`;
        }

        // --- 6. TASK CRUD OPERATIONS (CREATE, UPDATE, DELETE) ---
        
        // CREATE: Handles form submission to create a new task object
        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            const title = document.getElementById('task-title').value.trim();
            if (!title) return;

            tasks.unshift({
                id: Date.now().toString(),
                title,
                date: document.getElementById('task-date').value,
                time: document.getElementById('task-time').value,
                priority: document.getElementById('task-priority').value,
                completed: false
            });

            form.reset();
            document.getElementById('task-priority').value = 'Medium';
            renderTasks();
            updateStats();

            await saveTasks();
            showToast('Task cloud synced ✨');
        });

        // UPDATE: Marks a task as complete/incomplete
        async function toggleTask(id) {
            const t = tasks.find(x => x.id == id);
            if (t) t.completed = !t.completed;
            renderTasks(); updateStats();
            await saveTasks();
        }

        // DELETE: Removes a task from the array by its ID
        async function deleteTask(id) {
            tasks = tasks.filter(x => x.id != id);
            renderTasks(); updateStats();
            await saveTasks();
            showToast('Task removed 🗑️');
        }

        // --- 7. FILTERING LOGIC ---
        // Switches the active filter (All, Pending, Completed) and triggers re-render
        document.querySelectorAll('.filter-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                currentFilter = e.target.dataset.filter;
                document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                renderTasks();
            });
        });

        // --- 8. UI RENDERING ENGINE ---
        // Generates the HTML for the task list based on the current state and filter
        function renderTasks() {
            taskList.innerHTML = '';
            let filtered = tasks.filter(t => currentFilter === 'All' ? true : currentFilter === 'Pending' ? !t.completed : t.completed);

            filtered.forEach((task, i) => {
                const li = document.createElement('li');
                li.className = `task-card ${task.completed ? 'completed' : ''}`;
                li.style.animationDelay = `${i * 0.05}s`;

                let timeStr = task.time ? format12Hour(task.time) : '';
                let metaStr = task.date && timeStr ? `${task.date} - ${timeStr}` : task.date || timeStr;

                li.innerHTML = `
                    <div class="task-main">
                        <div class="task-checkbox" onclick="toggleTask(${task.id})"></div>
                        <div class="task-content">
                            <div class="task-title">${task.title}</div>
                            ${metaStr ? `<div class="task-meta">🗓️ ${metaStr}</div>` : ''}
                        </div>
                    </div>
                    <div class="task-actions">
                        <span class="badge badge-${task.priority}">${task.priority}</span>
                        <button class="icon-btn" onclick="deleteTask(${task.id})">🗑</button>
                    </div>
                `;
                taskList.appendChild(li);
            });
        }

        // --- 9. ANALYTICS & STATS ENGINE ---
        // Calculates progress, counters, and animates the SVG progress ring
        function updateStats() {
            const total = tasks.length;
            const completed = tasks.filter(t => t.completed).length;
            const pending = total - completed;

            document.getElementById('stat-total').innerText = total;
            document.getElementById('stat-completed').innerText = completed;
            document.getElementById('stat-pending').innerText = pending;

            // Update Progress Ring
            const progress = total === 0 ? 0 : (completed / total) * 100;
            const circle = document.getElementById('progress-ring');
            if (circle) {
                const radius = circle.r.baseVal.value;
                const circumference = radius * 2 * Math.PI;
                const offset = circumference - (progress / 100) * circumference;
                circle.style.strokeDasharray = `${circumference} ${circumference}`;
                circle.style.strokeDashoffset = offset;
                document.getElementById('progress-text').innerText = `${Math.round(progress)}%`;
            }
        }

        // --- 10. UTILITIES ---
        
        // Updates the header date display
        function updateDate() {
            document.getElementById('current-date').innerText = new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
        }

        // Displays a temporary success message to the user
        function showToast(msg) {
            const el = document.getElementById('toast');
            el.innerText = msg;
            el.classList.add('show');
            setTimeout(() => el.classList.remove('show'), 3000);
        }

        init();
