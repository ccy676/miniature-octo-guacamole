/* ============================================================
   家庭孩子积分管理网页应用
   ============================================================ */

const STORAGE_KEY = 'behaviorAppData';
const APP_VERSION = 2;

// 内置图标库（emoji）
const ICONS = [
  '📚', '📖', '🧹', '🛁', '🍽️', '🍛', '📝', '📜', '🎧', '🪥',
  '🦷', '📺', '🧸', '🎢', '🎡', '🍲', '🍜', '🎮', '🍦', '⭐',
  '🏆', '💰', '🧩', '🎨', '🎵', '🚲', '🐶', '🐱', '🐰', '🐼',
  '🦁', '🐯', '🦄', '🚀', '🌈', '🌟', '🥇', '🎁', '🍎', '🍉',
  '🥦', '🍚', '🥛', '🎒', '🛒', '🛏️', '💦', '💧', '🌙', '☀️',
  '🌸', '🍭', '🧁', '🎠', '🚗', '✈️', '⛵', '🏠', '🌳', '✅'
];

const DEFAULT_CHILDREN = [
  { id: 'child-1', name: '王瑾一', color: '#FF6B6B' },
  { id: 'child-2', name: '王行一', color: '#4D96FF' }
];

const DEFAULT_TASKS = [
  // 赚积分
  { id: 'task-learn', name: '学习20分钟', points: 10, type: 'earn', icon: '📖' },
  { id: 'task-sweep', name: '扫地', points: 10, type: 'earn', icon: '🧹' },
  { id: 'task-bath', name: '自主洗澡', points: 10, type: 'earn', icon: '🛁' },
  { id: 'task-plate', name: '光盘吃饭', points: 20, type: 'earn', icon: '🍛' },
  { id: 'task-recite', name: '背诵文章', points: 30, type: 'earn', icon: '📜' },
  { id: 'task-listen', name: '英语听力', points: 10, type: 'earn', icon: '🎧' },
  { id: 'task-brush', name: '自主刷牙', points: 10, type: 'earn', icon: '🦷' },

  // 花积分 / 兑换
  { id: 'task-tv', name: '看电视10分钟', points: 10, type: 'consume', icon: '📺' },
  { id: 'task-toy', name: '玩具购物100积分兑换5元', points: 100, type: 'consume', icon: '🧸' },
  { id: 'task-park', name: '300积分兑换游乐场', points: 300, type: 'consume', icon: '🎡' },
  { id: 'task-hotpot', name: '400积分海底捞一次', points: 400, type: 'consume', icon: '🍲' },
  { id: 'task-pants', name: '尿裤子', points: 20, type: 'consume', icon: '💦' },
  { id: 'task-bed', name: '尿床', points: 20, type: 'consume', icon: '🛏️' }
];

let state = { version: 1, children: [], tasks: [], records: [] };
let currentChildId = null;
let currentTab = 'home';
let selectedIcon = null;

/* ------------------- 工具函数 ------------------- */

function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 9);
}

function formatTime(iso) {
  const d = new Date(iso);
  const month = d.getMonth() + 1;
  const date = d.getDate();
  const h = String(d.getHours()).padStart(2, '0');
  const m = String(d.getMinutes()).padStart(2, '0');
  return `${month}月${date}日 ${h}:${m}`;
}

function isToday(iso) {
  const d = new Date(iso);
  const n = new Date();
  return d.getFullYear() === n.getFullYear() &&
         d.getMonth() === n.getMonth() &&
         d.getDate() === n.getDate();
}

function $(selector) {
  return document.querySelector(selector);
}

function $$(selector) {
  return document.querySelectorAll(selector);
}

/* ------------------- 状态管理 ------------------- */

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      state = JSON.parse(raw);
    } else {
      seedData();
    }
  } catch (e) {
    seedData();
  }

  if (!state.children || !state.children.length) {
    seedData();
  }

  migrateData();
  currentChildId = state.children[0].id;
}

function migrateData() {
  let changed = false;

  if (!state.version) {
    state.version = 1;
    changed = true;
  }

  if (state.version < APP_VERSION) {
    // 同步默认任务的最新图标/名称/积分
    DEFAULT_TASKS.forEach(defaultTask => {
      const task = state.tasks.find(t => t.id === defaultTask.id);
      if (task) {
        task.name = defaultTask.name;
        task.points = defaultTask.points;
        task.type = defaultTask.type;
        task.icon = defaultTask.icon;
        changed = true;
      }
    });

    state.version = APP_VERSION;
    changed = true;
  }

  if (changed) {
    saveState();
  }
}

function seedData() {
  state = {
    version: APP_VERSION,
    children: JSON.parse(JSON.stringify(DEFAULT_CHILDREN)),
    tasks: JSON.parse(JSON.stringify(DEFAULT_TASKS)),
    records: []
  };
  saveState();
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (e) {
    console.warn('localStorage 保存失败', e);
  }
}

function getChild(id) {
  return state.children.find(c => c.id === id);
}

function childRecords(childId, type) {
  return state.records.filter(r => r.childId === childId && (!type || r.type === type));
}

function sumPoints(records) {
  return records.reduce((sum, r) => sum + r.points, 0);
}

function getCurrentPoints(childId) {
  return sumPoints(childRecords(childId, 'earn')) - sumPoints(childRecords(childId, 'consume'));
}

function getTotalEarned(childId) {
  return sumPoints(childRecords(childId, 'earn'));
}

function getTotalConsumed(childId) {
  return sumPoints(childRecords(childId, 'consume'));
}

function getTodayEarned(childId) {
  return sumPoints(childRecords(childId, 'earn').filter(r => isToday(r.timestamp)));
}

function getTodayConsumed(childId) {
  return sumPoints(childRecords(childId, 'consume').filter(r => isToday(r.timestamp)));
}

function addRecord(childId, task) {
  const record = {
    id: generateId(),
    childId,
    taskId: task.id,
    taskName: task.name,
    points: Number(task.points),
    type: task.type,
    icon: task.icon,
    timestamp: new Date().toISOString()
  };
  state.records.push(record);
  saveState();
  renderActive();
}

function deleteRecord(recordId) {
  state.records = state.records.filter(r => r.id !== recordId);
  saveState();
  renderActive();
}

function addTask(name, points, type, icon) {
  state.tasks.push({
    id: generateId(),
    name: name.trim(),
    points: Number(points),
    type,
    icon
  });
  saveState();
  renderActive();
}

function deleteTask(taskId) {
  if (confirm('确定删除这个任务吗？已有的积分记录仍会保留。')) {
    state.tasks = state.tasks.filter(t => t.id !== taskId);
    saveState();
    renderActive();
  }
}

/* ------------------- 渲染 ------------------- */

function renderChildSelector() {
  const container = $('#child-selector');
  container.innerHTML = '';

  state.children.forEach(child => {
    const btn = document.createElement('button');
    btn.className = 'child-btn' + (child.id === currentChildId ? ' active' : '');
    btn.textContent = child.name;

    if (child.id === currentChildId) {
      btn.style.backgroundColor = child.color;
      btn.style.borderColor = child.color;
      btn.style.color = '#fff';
    } else {
      btn.style.backgroundColor = '';
      btn.style.borderColor = '';
      btn.style.color = '';
    }

    btn.addEventListener('click', () => {
      currentChildId = child.id;
      renderAll();
    });

    container.appendChild(btn);
  });
}

function createTaskCard(task) {
  const card = document.createElement('div');
  card.className = 'task-card ' + task.type;

  const sign = task.type === 'earn' ? '+' : '-';
  card.innerHTML = `
    <div class="task-icon">${task.icon}</div>
    <div class="task-name">${task.name}</div>
    <div class="task-points ${task.type}">${sign}${task.points}</div>
  `;

  const btn = document.createElement('button');
  btn.className = `task-btn ${task.type}`;
  btn.textContent = sign;
  btn.addEventListener('click', (e) => handleTaskAction(e, task));

  card.appendChild(btn);
  return card;
}

function handleTaskAction(event, task) {
  const clientX = event.clientX;
  const clientY = event.clientY;
  showFloatingBadge(clientX, clientY, task.points, task.type);
  addRecord(currentChildId, task);
}

function renderHome() {
  const balance = getCurrentPoints(currentChildId);
  const balanceEl = $('#home-balance');
  $('#balance-value').textContent = balance;
  balanceEl.classList.remove('theme-child-1', 'theme-child-2');
  balanceEl.classList.add('theme-' + currentChildId);

  const earnGrid = $('#earn-grid');
  const consumeGrid = $('#consume-grid');
  earnGrid.innerHTML = '';
  consumeGrid.innerHTML = '';

  state.tasks.forEach(task => {
    const card = createTaskCard(task);
    if (task.type === 'earn') {
      earnGrid.appendChild(card);
    } else {
      consumeGrid.appendChild(card);
    }
  });
}

function renderRecords() {
  const balance = getCurrentPoints(currentChildId);
  const recordsBalance = $('#records-balance');
  $('#records-balance-value').textContent = balance;
  recordsBalance.classList.remove('theme-child-1', 'theme-child-2');
  recordsBalance.classList.add('theme-' + currentChildId);

  const stats = $('#stats-container');
  stats.innerHTML = '';

  const statItems = [
    { label: '历史获取', value: getTotalEarned(currentChildId), cls: 'stat-earn' },
    { label: '历史消耗', value: getTotalConsumed(currentChildId), cls: 'stat-consume' },
    { label: '今天获取', value: getTodayEarned(currentChildId), cls: 'stat-today-earn' },
    { label: '今天消耗', value: getTodayConsumed(currentChildId), cls: 'stat-today-consume' }
  ];

  statItems.forEach(item => {
    const card = document.createElement('div');
    card.className = 'stat-card ' + item.cls;
    card.innerHTML = `
      <span class="stat-value">${item.value}</span>
      <span class="stat-label">${item.label}</span>
    `;
    stats.appendChild(card);
  });

  const list = $('#records-list');
  list.innerHTML = '';

  const records = state.records
    .filter(r => r.childId === currentChildId)
    .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

  $('#records-empty').style.display = records.length ? 'none' : 'block';

  records.forEach(record => {
    const li = document.createElement('li');
    li.className = 'record-item';
    li.dataset.recordId = record.id;

    const sign = record.type === 'earn' ? '+' : '-';
    li.innerHTML = `
      <div class="record-content">
        <div class="record-icon">${record.icon || '📝'}</div>
        <div class="record-info">
          <div class="record-name">${record.taskName}</div>
          <div class="record-time">${formatTime(record.timestamp)}</div>
        </div>
        <div class="record-points ${record.type}">${sign}${record.points}</div>
      </div>
      <div class="record-delete">删除</div>
    `;

    initSwipe(li);

    const deleteBtn = li.querySelector('.record-delete');
    deleteBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      deleteRecord(record.id);
    });

    list.appendChild(li);
  });
}

function renderTasks() {
  const earnList = $('#manage-earn-list');
  const consumeList = $('#manage-consume-list');
  earnList.innerHTML = '';
  consumeList.innerHTML = '';

  state.tasks.forEach(task => {
    const li = document.createElement('li');
    li.className = 'manage-item';
    li.innerHTML = `
      <div class="manage-icon">${task.icon}</div>
      <div class="manage-info">
        <div class="manage-name">${task.name}</div>
        <div class="manage-points">${task.type === 'earn' ? '获取' : '消耗'} ${task.points} 积分</div>
      </div>
      <button class="btn-delete" type="button">删除</button>
    `;

    li.querySelector('.btn-delete').addEventListener('click', () => deleteTask(task.id));

    if (task.type === 'earn') {
      earnList.appendChild(li);
    } else {
      consumeList.appendChild(li);
    }
  });
}

function renderActive() {
  renderChildSelector();
  if (currentTab === 'home') renderHome();
  else if (currentTab === 'records') renderRecords();
  else if (currentTab === 'tasks') renderTasks();
}

function renderAll() {
  renderChildSelector();
  renderHome();
  renderRecords();
  renderTasks();
}

/* ------------------- 动画与交互 ------------------- */

function showFloatingBadge(x, y, points, type) {
  const el = document.createElement('div');
  el.className = 'float-badge';
  el.textContent = (type === 'earn' ? '+' : '-') + points;
  el.style.color = type === 'earn' ? '#2ecc71' : '#ff5a5a';
  el.style.left = (x - 12) + 'px';
  el.style.top = (y - 28) + 'px';
  document.body.appendChild(el);

  el.addEventListener('animationend', () => {
    el.remove();
  });
}

function initSwipe(item) {
  const content = item.querySelector('.record-content');
  const DELETE_WIDTH = 80;

  let startX = 0;
  let isDragging = false;

  function move(clientX) {
    const delta = clientX - startX;
    if (delta < 0) {
      content.style.transform = `translateX(${Math.max(delta, -DELETE_WIDTH)}px)`;
    } else {
      content.style.transform = 'translateX(0px)';
    }
  }

  function end(clientX) {
    if (!isDragging) return;
    isDragging = false;
    item.classList.remove('no-select');
    content.style.transform = '';

    const delta = clientX - startX;
    if (delta < -40) {
      item.classList.add('swiped');
    } else {
      item.classList.remove('swiped');
    }
  }

  // 移动端 touch 事件
  item.addEventListener('touchstart', (e) => {
    isDragging = true;
    startX = e.touches[0].clientX;
    item.classList.add('no-select');
  }, { passive: true });

  item.addEventListener('touchmove', (e) => {
    if (!isDragging) return;
    move(e.touches[0].clientX);
  }, { passive: true });

  item.addEventListener('touchend', (e) => {
    end(e.changedTouches[0].clientX);
  });

  item.addEventListener('touchcancel', () => {
    isDragging = false;
    item.classList.remove('no-select');
    content.style.transform = '';
  });

  // 桌面端 mouse 事件（挂到 window 防止拖出元素后丢失）
  item.addEventListener('mousedown', (e) => {
    if (e.button !== 0) return;
    isDragging = true;
    startX = e.clientX;
    item.classList.add('no-select');
  });

  window.addEventListener('mousemove', (e) => {
    if (!isDragging) return;
    move(e.clientX);
  });

  window.addEventListener('mouseup', (e) => {
    end(e.clientX);
  });
}

/* ------------------- 任务添加弹窗 ------------------- */

const modal = $('#task-modal');
const taskForm = $('#task-form');

function renderIconPicker() {
  const picker = $('#icon-picker');
  picker.innerHTML = '';

  ICONS.forEach(icon => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'icon-option' + (icon === selectedIcon ? ' selected' : '');
    btn.textContent = icon;
    btn.addEventListener('click', () => {
      selectedIcon = icon;
      $('#task-icon').value = icon;
      renderIconPicker();
    });
    picker.appendChild(btn);
  });
}

function openModal(type) {
  $('#task-type').value = type;
  $('#modal-title').textContent = type === 'earn' ? '添加赚积分任务' : '添加花积分任务';
  taskForm.reset();
  selectedIcon = null;
  $('#task-icon').value = '';
  renderIconPicker();
  modal.classList.add('active');
}

function closeModal() {
  modal.classList.remove('active');
  selectedIcon = null;
}

/* ------------------- 事件绑定 ------------------- */

function attachListeners() {
  // 底部导航切换
  $$('.nav-item').forEach(btn => {
    btn.addEventListener('click', () => {
      currentTab = btn.dataset.tab;
      $$('.nav-item').forEach(n => n.classList.toggle('active', n === btn));
      $$('.page').forEach(p => p.classList.toggle('active', p.id === 'page-' + currentTab));
      renderActive();
    });
  });

  // 添加任务按钮
  $$('.btn-add').forEach(btn => {
    btn.addEventListener('click', () => openModal(btn.dataset.type));
  });

  // 弹窗关闭
  $('#modal-close').addEventListener('click', closeModal);
  $('#modal-cancel').addEventListener('click', closeModal);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });

  // 添加任务表单
  taskForm.addEventListener('submit', (e) => {
    e.preventDefault();

    const type = $('#task-type').value;
    const name = $('#task-name').value.trim();
    const points = $('#task-points').value;
    const icon = $('#task-icon').value;

    if (!name) {
      alert('请输入任务名称');
      return;
    }
    if (!points || Number(points) < 1) {
      alert('请输入有效的积分（至少为 1）');
      return;
    }
    if (!icon) {
      alert('请选择一个图标');
      return;
    }

    addTask(name, points, type, icon);
    closeModal();
  });

  // 点击页面其他位置收回已展开的删除按钮
  document.addEventListener('click', (e) => {
    const swiped = e.target.closest('.record-item.swiped');
    if (!swiped) {
      $$('.record-item.swiped').forEach(item => item.classList.remove('swiped'));
    }
  });
}

/* ------------------- 启动 ------------------- */

document.addEventListener('DOMContentLoaded', () => {
  loadState();
  attachListeners();
  renderAll();
});
