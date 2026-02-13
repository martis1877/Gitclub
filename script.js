const screens = {
  boot: document.getElementById('boot-screen'),
  login: document.getElementById('login-screen'),
  desktop: document.getElementById('desktop-screen'),
  shutdown: document.getElementById('shutdown-screen')
};

const desktop = document.getElementById('desktop');
const desktopIcons = document.getElementById('desktop-icons');
const startButton = document.getElementById('start-button');
const startMenu = document.getElementById('start-menu');
const taskbarButtons = document.getElementById('taskbar-buttons');
const clock = document.getElementById('clock');
const bootProgress = document.getElementById('boot-progress');

const template = document.getElementById('window-template');
const windows = new Map();
const openWindowKeys = new Set();
let showSeconds = true;
let use24Hour = false;

const desktopEntries = [
  { key: 'my-computer', icon: '💻', name: 'My Computer' },
  { key: 'recycle-bin', icon: '🗑️', name: 'Recycle Bin' },
  { key: 'my-documents', icon: '📁', name: 'My Documents' },
  { key: 'my-network-places', icon: '🌐', name: 'My Network Places' },
  { key: 'control-panel', icon: '⚙️', name: 'Control Panel' },
  { key: 'media-player', icon: '🎵', name: 'Windows Media Player' },
  { key: 'picture-viewer', icon: '🖼️', name: 'Picture and Fax Viewer' },
  { key: 'internet-explorer', icon: '🧭', name: 'Internet Explorer 6' }
];

const controlPanelModules = [
  'Device Manager', 'Add and Remove Hardware', 'Network Connections', 'Sound and Audio Devices',
  'Taskbar and Start Menu', 'Windows Firewall', 'Mouse', 'User Accounts', 'Game Controllers',
  'System', 'Display', 'Administrative Tools', 'Keyboard', 'Scanners and Cameras',
  'Phone and Modem Options', 'Internet Options', 'Security Center', 'Regional and Language Options',
  'Folder Options', 'Fonts', 'Network Setup Wizard', 'Automatic Updates', 'Date and Time', 'Printers and Faxes'
];

const adminTools = ['Component Services', 'Computer Management', 'Performance', 'Services'];

const appBuilders = {
  'my-computer': () => `
    <h2>System</h2>
    <ul class="list"><li>OS: Windows XP Clone Professional</li><li>CPU: Pentium 4 (simulated)</li><li>RAM: 1024 MB</li></ul>
    <h3>Drives</h3>
    <ul class="list"><li>Local Disk (C:)</li><li>Data (D:)</li><li>DVD-RW (E:)</li></ul>`,
  'recycle-bin': () => '<h2>Recycle Bin</h2><p>The Recycle Bin is empty.</p>',
  'my-documents': () => '<h2>My Documents</h2><ul class="list"><li>readme.txt</li><li>holiday-photo.jpg</li><li>music-playlist.wpl</li></ul>',
  'my-network-places': () => '<h2>My Network Places</h2><ul class="list"><li>LAN Workgroup</li><li>Shared Printer</li><li>File Server (\\\\XP-SERVER)</li></ul>',
  'network-connections': () => '<h2>Network Connections</h2><ul class="list"><li>Local Area Connection - Connected</li><li>1394 Connection - Disabled</li><li>Dial-up - Not configured</li></ul>',
  'media-player': () => `
    <h2>Windows Media Player</h2>
    <div class="row"><strong>Now Playing:</strong> Retro Startup Tune</div>
    <audio controls style="width:100%"><source src="https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3" type="audio/mpeg"></audio>
    <p style="font-size:.86rem">Streaming sample track for demo purposes.</p>`,
  'picture-viewer': () => `
    <h2>Windows Picture and Fax Viewer</h2>
    <img src="https://picsum.photos/640/380" alt="Preview" style="max-width:100%;border:1px solid #888">
    <p style="font-size:.86rem">Use this previewer to browse photos.</p>`,
  'internet-explorer': () => `
    <h2>Internet Explorer 6</h2>
    <div class="row"><label>Address</label><input type="text" value="https://example.com" id="ie-url"></div>
    <button class="xp-btn" id="ie-go">Go</button>
    <iframe id="ie-frame" src="https://example.com" style="width:100%;height:320px;border:1px solid #8aa2ce;margin-top:8px"></iframe>`,
  'control-panel': () => {
    const moduleButtons = controlPanelModules
      .map((name) => `<button class="cp-item" data-module="${name}">${name}</button>`)
      .join('');
    return `
      <h2>Control Panel</h2>
      <div class="cp-grid">${moduleButtons}</div>
      <div id="cp-details" style="margin-top:12px;padding:10px;border:1px solid #9db7e8;background:#fff">
        Select an item to configure settings.
      </div>`;
  }
};

function switchScreen(target) {
  Object.values(screens).forEach((screen) => screen.classList.remove('active'));
  screens[target].classList.add('active');
}

function buildDesktopIcons() {
  desktopEntries.forEach((entry) => {
    const button = document.createElement('button');
    button.className = 'desktop-icon';
    button.innerHTML = `<span>${entry.icon}</span><strong>${entry.name}</strong>`;
    button.addEventListener('dblclick', () => openWindow(entry.key, entry.name));
    desktopIcons.appendChild(button);
  });
}

function ensureWindow(key, title) {
  if (windows.has(key)) return windows.get(key);

  const node = template.content.firstElementChild.cloneNode(true);
  node.dataset.window = key;
  node.querySelector('.title').textContent = title;
  node.querySelector('.window-content').innerHTML = appBuilders[key]?.() || `<h2>${title}</h2><p>Coming soon.</p>`;

  node.querySelector('.close').addEventListener('click', () => closeWindow(key));
  node.querySelector('.minimize').addEventListener('click', () => node.classList.add('hidden'));
  node.addEventListener('mousedown', () => focusWindow(node));
  makeDraggable(node);
  desktop.appendChild(node);

  if (key === 'control-panel') wireControlPanel(node);
  if (key === 'internet-explorer') wireInternetExplorer(node);

  windows.set(key, node);
  return node;
}

function focusWindow(node) {
  const top = [...desktop.querySelectorAll('.window')].reduce((max, w) => Math.max(max, Number(w.style.zIndex || 3)), 3);
  node.style.zIndex = top + 1;
}

function openWindow(key, title) {
  const node = ensureWindow(key, title || key);
  node.classList.remove('hidden');
  openWindowKeys.add(key);
  focusWindow(node);
  renderTaskbarButtons();
}

function closeWindow(key) {
  const node = windows.get(key);
  if (!node) return;
  node.classList.add('hidden');
  openWindowKeys.delete(key);
  renderTaskbarButtons();
}

function renderTaskbarButtons() {
  taskbarButtons.innerHTML = '';
  openWindowKeys.forEach((key) => {
    const btn = document.createElement('button');
    btn.className = 'task-btn';
    btn.textContent = key.replaceAll('-', ' ');
    btn.addEventListener('click', () => openWindow(key));
    taskbarButtons.appendChild(btn);
  });
}

function makeDraggable(node) {
  const bar = node.querySelector('.window-titlebar');
  let drag = false;
  let dx = 0;
  let dy = 0;

  bar.addEventListener('mousedown', (event) => {
    drag = true;
    const rect = node.getBoundingClientRect();
    dx = event.clientX - rect.left;
    dy = event.clientY - rect.top;
    focusWindow(node);
  });

  window.addEventListener('mousemove', (event) => {
    if (!drag) return;
    const maxX = window.innerWidth - node.offsetWidth;
    const maxY = window.innerHeight - node.offsetHeight - 42;
    node.style.left = `${Math.min(Math.max(event.clientX - dx, 0), maxX)}px`;
    node.style.top = `${Math.min(Math.max(event.clientY - dy, 0), maxY)}px`;
  });

  window.addEventListener('mouseup', () => {
    drag = false;
  });
}

function updateClock() {
  const now = new Date();
  const options = {
    hour: '2-digit',
    minute: '2-digit',
    second: showSeconds ? '2-digit' : undefined,
    hour12: !use24Hour
  };
  clock.textContent = now.toLocaleTimeString([], options);
  clock.title = now.toLocaleDateString();
}

function wireControlPanel(node) {
  const detail = node.querySelector('#cp-details');
  node.querySelectorAll('[data-module]').forEach((btn) => {
    btn.addEventListener('click', () => {
      detail.innerHTML = buildModuleUI(btn.dataset.module);
      wireModuleActions(detail, btn.dataset.module);
    });
  });
}

function buildModuleUI(module) {
  const common = `<h3>${module}</h3>`;
  switch (module) {
    case 'Display':
      return `${common}<div class="row"><label>Wallpaper Theme</label><select id="display-theme"><option value="bliss">Bliss</option><option value="night">Night</option><option value="forest">Forest</option><option value="sunset">Sunset</option></select></div><button class="xp-btn" id="apply-display">Apply</button>`;
    case 'Taskbar and Start Menu':
      return `${common}<div class="row"><label>Taskbar Color</label><input type="color" id="taskbar-color" value="#245edc"></div><button class="xp-btn" id="apply-taskbar">Apply</button>`;
    case 'Date and Time':
      return `${common}<div class="row"><label>Date</label><input type="date" id="dt-date"></div><div class="row"><label>Time</label><input type="time" id="dt-time"></div><div class="row"><label><input type="checkbox" id="clock-seconds" checked> Show seconds</label></div><div class="row"><label><input type="checkbox" id="clock-24h"> Use 24-hour clock</label></div><button class="xp-btn" id="apply-dt">Apply</button>`;
    case 'Administrative Tools':
      return `${common}<ul class="list">${adminTools.map((tool) => `<li>${tool}</li>`).join('')}</ul>`;
    case 'Windows Firewall':
      return `${common}<div class="row"><label><input type="checkbox" id="fw-enabled" checked> Help protect my computer</label></div><div class="row"><label><input type="checkbox" id="fw-notify" checked> Notify me when blocked</label></div><button class="xp-btn" id="apply-fw">Save</button>`;
    case 'Internet Options':
      return `${common}<div class="row"><label>Home page</label><input type="text" id="home-page" value="https://example.com"></div><button class="xp-btn" id="apply-ie-home">Set home page</button>`;
    default:
      return `${common}<p>This module is available in the clone for navigation and demonstration.</p><ul class="list"><li>Status: Ready</li><li>Mock actions can be expanded</li></ul>`;
  }
}

function wireModuleActions(detail, module) {
  if (module === 'Display') {
    detail.querySelector('#apply-display').addEventListener('click', () => {
      desktop.className = `theme-${detail.querySelector('#display-theme').value}`;
    });
  }
  if (module === 'Taskbar and Start Menu') {
    detail.querySelector('#apply-taskbar').addEventListener('click', () => {
      const color = detail.querySelector('#taskbar-color').value;
      document.documentElement.style.setProperty('--taskbar-color', color);
      document.documentElement.style.setProperty('--taskbar-dark', shadeColor(color, -20));
    });
  }
  if (module === 'Date and Time') {
    detail.querySelector('#apply-dt').addEventListener('click', () => {
      showSeconds = detail.querySelector('#clock-seconds').checked;
      use24Hour = detail.querySelector('#clock-24h').checked;
      updateClock();
    });
  }
  if (module === 'Internet Options') {
    detail.querySelector('#apply-ie-home').addEventListener('click', () => {
      const home = detail.querySelector('#home-page').value;
      const ie = windows.get('internet-explorer');
      if (ie) {
        ie.querySelector('#ie-url').value = home;
        ie.querySelector('#ie-frame').src = home;
      }
    });
  }
}

function wireInternetExplorer(node) {
  node.querySelector('#ie-go').addEventListener('click', () => {
    const urlInput = node.querySelector('#ie-url');
    let url = urlInput.value.trim();
    if (!/^https?:\/\//.test(url)) url = `https://${url}`;
    node.querySelector('#ie-frame').src = url;
  });
}

function shadeColor(color, percent) {
  const num = parseInt(color.slice(1), 16);
  const amt = Math.round(2.55 * percent);
  const r = Math.max(0, Math.min(255, (num >> 16) + amt));
  const g = Math.max(0, Math.min(255, ((num >> 8) & 0x00ff) + amt));
  const b = Math.max(0, Math.min(255, (num & 0x0000ff) + amt));
  return `#${(0x1000000 + r * 0x10000 + g * 0x100 + b).toString(16).slice(1)}`;
}

startButton.addEventListener('click', () => startMenu.classList.toggle('hidden'));
document.getElementById('login-btn').addEventListener('click', () => switchScreen('desktop'));
document.getElementById('shutdown-btn').addEventListener('click', () => switchScreen('shutdown'));
document.getElementById('restart-btn').addEventListener('click', () => {
  switchScreen('boot');
  bootSequence();
});

startMenu.querySelectorAll('[data-open]').forEach((btn) => {
  btn.addEventListener('click', () => {
    openWindow(btn.dataset.open, btn.textContent.trim());
    startMenu.classList.add('hidden');
  });
});

window.addEventListener('click', (event) => {
  if (!startMenu.contains(event.target) && event.target !== startButton) startMenu.classList.add('hidden');
});

function bootSequence() {
  bootProgress.style.width = '0%';
  let progress = 0;
  const timer = setInterval(() => {
    progress += 8;
    bootProgress.style.width = `${Math.min(progress, 100)}%`;
    if (progress >= 100) {
      clearInterval(timer);
      switchScreen('login');
    }
  }, 150);
}

buildDesktopIcons();
updateClock();
setInterval(updateClock, 1000);
bootSequence();
