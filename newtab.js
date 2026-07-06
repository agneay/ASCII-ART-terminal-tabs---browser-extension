// Configuration & Settings State
let settings = {
  scriptMode: 'random',
  permanentScript: 'alpha',
  searchEngine: 'google',
  customEngineUrl: '',
  theme: 'green',
  fontSize: 'medium',
  crtEffect: true,
  showPanels: true
};

// Global variables for bookmark/history shortcuts
window.bookmarkItems = [];
window.historyItems = [];
let allColorScripts = {};
let currentFolderId = '1'; // Default: Bookmarks Bar

// Search engines configuration
const SEARCH_ENGINES = {
  google: 'https://www.google.com/search?q=%s',
  duckduckgo: 'https://duckduckgo.com/?q=%s',
  bing: 'https://www.bing.com/search?q=%s',
  yahoo: 'https://search.yahoo.com/search?p=%s',
  ecosia: 'https://www.ecosia.org/search?q=%s'
};

// DOM Elements
const asciiRender = document.getElementById('ascii-art-render');
const searchInput = document.getElementById('search-input');
const settingsPanel = document.getElementById('settings-panel');
const settingsTrigger = document.getElementById('settings-trigger');
const settingsClose = document.getElementById('settings-close');
const settingsSave = document.getElementById('settings-save');
const settingsReset = document.getElementById('settings-reset');
// Settings Fields
const scriptModeSelect = document.getElementById('script-mode');
const permanentScriptSelect = document.getElementById('permanent-script');
const permanentScriptGroup = document.getElementById('permanent-script-group');
const searchEngineSelect = document.getElementById('search-engine');
const customEngineGroup = document.getElementById('custom-engine-group');
const customEngineUrlInput = document.getElementById('custom-engine-url');
const terminalThemeSelect = document.getElementById('terminal-theme');
const fontSizeSelect = document.getElementById('font-size');
const crtToggle = document.getElementById('crt-toggle');
const panelsToggle = document.getElementById('panels-toggle');

// Status Bar Displays
const engineDisplay = document.getElementById('engine-display');
const scriptDisplay = document.getElementById('script-display');

// Initialize New Tab
document.addEventListener('DOMContentLoaded', () => {
  initClock();
  loadSettings().then(() => {
    applySettings();
    loadColorScripts();
    initBookmarks();
    initHistory();
  });
  
  // Set up event listeners
  setupEventListeners();
});

// Clock & Calendar
function initClock() {
  const digitalClock = document.getElementById('digital-clock');
  const calendarDate = document.getElementById('calendar-date');
  if (!digitalClock && !calendarDate) return;
  
  const updateClock = () => {
    const now = new Date();
    
    // Time format: HH:MM:SS
    const hrs = String(now.getHours()).padStart(2, '0');
    const mins = String(now.getMinutes()).padStart(2, '0');
    const secs = String(now.getSeconds()).padStart(2, '0');
    if (digitalClock) digitalClock.textContent = `${hrs}:${mins}:${secs}`;
    
    // Date format: YYYY-MM-DD
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');
    if (calendarDate) calendarDate.textContent = `${yyyy}-${mm}-${dd}`;
  };
  
  updateClock();
  setInterval(updateClock, 1000);
}

// Storage Settings Management
function loadSettings() {
  return new Promise((resolve) => {
    if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
      chrome.storage.local.get(Object.keys(settings), (result) => {
        settings = { ...settings, ...result };
        resolve();
      });
    } else {
      // Local storage fallback for dev/testing
      const saved = localStorage.getItem('term_settings');
      if (saved) {
        settings = { ...settings, ...JSON.parse(saved) };
      }
      resolve();
    }
  });
}

function saveSettings() {
  if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
    chrome.storage.local.set(settings, () => {
      applySettings();
      toggleSettingsPanel(false);
    });
  } else {
    localStorage.setItem('term_settings', JSON.stringify(settings));
    applySettings();
    toggleSettingsPanel(false);
  }
}

function resetSettings() {
  settings = {
    scriptMode: 'random',
    permanentScript: 'alpha',
    searchEngine: 'google',
    customEngineUrl: '',
    theme: 'green',
    fontSize: 'medium',
    crtEffect: true,
    showPanels: true
  };
  saveSettings();
}

function applySettings() {
  // Apply theme class
  document.body.className = '';
  document.body.classList.add(`theme-${settings.theme}`);
  
  // Font Size
  document.body.classList.add(`font-${settings.fontSize}`);
  
  // CRT Effects Toggle
  if (settings.crtEffect) {
    document.body.classList.add('crt-on');
  } else {
    document.body.classList.remove('crt-on');
  }
  
  // Bookmarks/History panels toggle
  const panelsGrid = document.getElementById('quick-access-section');
  if (settings.showPanels) {
    panelsGrid.classList.remove('hidden');
  } else {
    panelsGrid.classList.add('hidden');
  }
  
  // Update status bar
  engineDisplay.textContent = settings.searchEngine === 'custom' ? 'Custom' : settings.searchEngine.charAt(0).toUpperCase() + settings.searchEngine.slice(1);
  scriptDisplay.textContent = settings.scriptMode === 'random' ? 'random' : settings.permanentScript;
  
  // Update Settings UI inputs to match loaded settings
  scriptModeSelect.value = settings.scriptMode;
  permanentScriptSelect.value = settings.permanentScript;
  searchEngineSelect.value = settings.searchEngine;
  customEngineUrlInput.value = settings.customEngineUrl;
  terminalThemeSelect.value = settings.theme;
  fontSizeSelect.value = settings.fontSize;
  crtToggle.checked = settings.crtEffect;
  panelsToggle.checked = settings.showPanels;
  
  // Trigger conditional groups visibility
  toggleConditionalGroups();
}

function toggleConditionalGroups() {
  permanentScriptGroup.style.display = scriptModeSelect.value === 'permanent' ? 'flex' : 'none';
  customEngineGroup.style.display = searchEngineSelect.value === 'custom' ? 'flex' : 'none';
}

function toggleSettingsPanel(show) {
  if (show) {
    settingsPanel.classList.add('open');
  } else {
    settingsPanel.classList.remove('open');
  }
}

// Fetch and load compiled color scripts JSON
function loadColorScripts() {
  fetch('colorscripts.json')
    .then(res => res.json())
    .then(data => {
      allColorScripts = data;
      populateScriptsDropdown();
      displayColorScript();
    })
    .catch(err => {
      console.error('Error loading colorscripts:', err);
      asciiRender.innerHTML = '<span class="ansi-fg-1">Error: Failed to load colorscripts.json. Make sure render.js was run.</span>';
    });
}

function populateScriptsDropdown() {
  permanentScriptSelect.innerHTML = '';
  Object.keys(allColorScripts).sort().forEach(name => {
    const opt = document.createElement('option');
    opt.value = name;
    opt.textContent = name;
    permanentScriptSelect.appendChild(opt);
  });
  
  // Set current selected script
  if (allColorScripts[settings.permanentScript]) {
    permanentScriptSelect.value = settings.permanentScript;
  }
}

function displayColorScript(forcedScript = null) {
  let scriptName = forcedScript;
  
  if (!scriptName) {
    if (settings.scriptMode === 'random') {
      const keys = Object.keys(allColorScripts);
      if (keys.length > 0) {
        scriptName = keys[Math.floor(Math.random() * keys.length)];
      }
    } else {
      scriptName = settings.permanentScript;
    }
  }
  
  if (scriptName && allColorScripts[scriptName]) {
    const rawAnsi = allColorScripts[scriptName];
    asciiRender.innerHTML = ansiToHtml(rawAnsi);
    scriptDisplay.textContent = scriptName;
    document.title = `guest@localhost:~/colorscripts/${scriptName}`;
  } else {
    asciiRender.textContent = 'Welcome to Terminal Tab. Type help for list of commands.';
  }
}

// Bookmarks Panel Logic
function initBookmarks() {
  loadBookmarksFolder('1'); // Begin at Bookmarks Bar
}

function loadBookmarksFolder(folderId) {
  if (typeof chrome === 'undefined' || !chrome.bookmarks) {
    document.getElementById('bookmarks-list').innerHTML = `
      <li><span class="shortcut">N/A</span> <span class="url-text">Bookmarks permission not granted.</span></li>
    `;
    return;
  }
  
  chrome.bookmarks.getChildren(folderId, (children) => {
    const list = document.getElementById('bookmarks-list');
    list.innerHTML = '';
    currentFolderId = folderId;
    window.bookmarkItems = [];
    
    // Parent folder navigation ".."
    if (folderId !== '1' && folderId !== '0') {
      const li = document.createElement('li');
      li.innerHTML = `<span class="shortcut">b0</span> <span class="url-text">📂 .. (parent folder)</span>`;
      li.addEventListener('click', () => {
        chrome.bookmarks.get(folderId, (results) => {
          if (results && results[0]) {
            loadBookmarksFolder(results[0].parentId);
          }
        });
      });
      list.appendChild(li);
    }
    
    if (!children || children.length === 0) {
      const li = document.createElement('li');
      li.innerHTML = `<span class="shortcut">-</span> <span class="url-text">(empty folder)</span>`;
      list.appendChild(li);
      return;
    }
    
    let bookmarkCount = 1;
    children.forEach((item) => {
      // Cap at 8 shortcuts to prevent terminal overflow
      if (bookmarkCount > 8) return;
      
      window.bookmarkItems.push(item);
      const idx = bookmarkCount++;
      const li = document.createElement('li');
      
      if (item.url) {
        li.innerHTML = `<span class="shortcut">b${idx}</span> <span class="url-text">🔗 ${item.title || item.url}</span>`;
        li.addEventListener('click', () => {
          window.location.href = item.url;
        });
      } else {
        li.innerHTML = `<span class="shortcut">b${idx}</span> <span class="url-text">📂 [DIR] ${item.title}</span>`;
        li.addEventListener('click', () => {
          loadBookmarksFolder(item.id);
        });
      }
      list.appendChild(li);
    });
  });
}

// History Panel Logic
function initHistory() {
  if (typeof chrome === 'undefined' || !chrome.history) {
    document.getElementById('history-list').innerHTML = `
      <li><span class="shortcut">N/A</span> <span class="url-text">History permission not granted.</span></li>
    `;
    return;
  }
  
  chrome.history.search({ text: '', maxResults: 8 }, (results) => {
    const list = document.getElementById('history-list');
    list.innerHTML = '';
    window.historyItems = results || [];
    
    if (!results || results.length === 0) {
      list.innerHTML = `<li><span class="shortcut">N/A</span> <span class="url-text">No recent history.</span></li>`;
      return;
    }
    
    results.forEach((item, index) => {
      const idx = index + 1;
      const li = document.createElement('li');
      li.innerHTML = `<span class="shortcut">h${idx}</span> <span class="url-text">📄 ${item.title || item.url}</span>`;
      li.addEventListener('click', () => {
        window.location.href = item.url;
      });
      list.appendChild(li);
    });
  });
}

// Event Listeners
function setupEventListeners() {
  // Focus lock
  document.addEventListener('click', (e) => {
    // Only autofocus if user didn't click inside settings panel, links, or buttons
    if (!settingsPanel.contains(e.target) && 
        !settingsTrigger.contains(e.target) && 
        !e.target.closest('a') && 
        !e.target.closest('.directory-list li')) {
      searchInput.focus();
    }
  });
  
  // Settings slide-out
  settingsTrigger.addEventListener('click', () => toggleSettingsPanel(true));
  settingsClose.addEventListener('click', () => toggleSettingsPanel(false));
  
  // Save/Reset
  settingsSave.addEventListener('click', () => {
    settings.scriptMode = scriptModeSelect.value;
    settings.permanentScript = permanentScriptSelect.value;
    settings.searchEngine = searchEngineSelect.value;
    settings.customEngineUrl = customEngineUrlInput.value;
    settings.theme = terminalThemeSelect.value;
    settings.fontSize = fontSizeSelect.value;
    settings.crtEffect = crtToggle.checked;
    settings.showPanels = panelsToggle.checked;
    
    saveSettings();
    displayColorScript();
  });
  
  settingsReset.addEventListener('click', resetSettings);
  
  scriptModeSelect.addEventListener('change', toggleConditionalGroups);
  searchEngineSelect.addEventListener('change', toggleConditionalGroups);
  
  // Command input handler
  searchInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      const cmd = searchInput.value.trim();
      if (cmd) {
        handleTerminalCommand(cmd);
      }
    }
  });
}

// Terminal Commands Processor
function handleTerminalCommand(input) {
  const parts = input.split(' ');
  const cmd = parts[0].toLowerCase();
  
  // 1. Check Bookmark Shortcuts (b0, b1-b8)
  if (cmd.startsWith('b') && cmd.length === 2) {
    const index = parseInt(cmd.substring(1), 10);
    if (index === 0 && currentFolderId !== '1' && currentFolderId !== '0') {
      chrome.bookmarks.get(currentFolderId, (results) => {
        if (results && results[0]) {
          loadBookmarksFolder(results[0].parentId);
          searchInput.value = '';
        }
      });
      return;
    } else if (index >= 1 && index <= window.bookmarkItems.length) {
      const item = window.bookmarkItems[index - 1];
      if (item.url) {
        window.location.href = item.url;
      } else {
        loadBookmarksFolder(item.id);
        searchInput.value = '';
      }
      return;
    }
  }
  
  // 2. Check History Shortcuts (h1-h8)
  if (cmd.startsWith('h') && cmd.length === 2) {
    const index = parseInt(cmd.substring(1), 10);
    if (index >= 1 && index <= window.historyItems.length) {
      const item = window.historyItems[index - 1];
      window.location.href = item.url;
      return;
    }
  }
  
  // 3. Custom terminal commands
  if (cmd === 'help') {
    printToScreen(`
--- TERMINAL TABS CHEATSHEET --------------------------------
 b0-b8        : Navigate bookmarks. b0 goes up. b1-b8 opens link or directory.
 h1-h8        : Open history item by shortcut index.
 ls           : Refresh directories (bookmarks/history).
 clear        : Wipes screen contents.
 random       : Load a random color script art.
 script [name]: Displays a specific colorscript (e.g., script pacman).
 theme [color]: Sets theme (green, amber, cyan, purple, white, matrix).
 settings     : Open configuration settings drawer.
 github       : Navigates to developer GitHub profile.
 about        : Navigates to developer portfolio website.
 
 <any search> : Perform a web search on the configured engine.
-------------------------------------------------------------
    `);
    searchInput.value = '';
    return;
  }
  
  if (cmd === 'ls') {
    initBookmarks();
    initHistory();
    searchInput.value = '';
    return;
  }
  
  if (cmd === 'clear') {
    asciiRender.innerHTML = '';
    searchInput.value = '';
    return;
  }
  
  if (cmd === 'random') {
    displayColorScript();
    searchInput.value = '';
    return;
  }
  
  if (cmd === 'script') {
    const targetScript = parts[1];
    if (targetScript && allColorScripts[targetScript]) {
      displayColorScript(targetScript);
    } else {
      printToScreen(`<span class="ansi-fg-1">Error: colorscript "${targetScript || ''}" not found.</span>`);
    }
    searchInput.value = '';
    return;
  }
  
  if (cmd === 'theme') {
    const t = parts[1];
    if (['green', 'amber', 'cyan', 'purple', 'white', 'matrix'].includes(t)) {
      settings.theme = t;
      saveSettings();
    } else {
      printToScreen(`<span class="ansi-fg-1">Invalid theme. Try green, amber, cyan, purple, white, matrix.</span>`);
    }
    searchInput.value = '';
    return;
  }
  
  if (cmd === 'settings') {
    toggleSettingsPanel(true);
    searchInput.value = '';
    return;
  }
  
  if (cmd === 'github') {
    window.location.href = 'https://github.com/agneay';
    return;
  }
  
  if (cmd === 'about') {
    window.location.href = 'https://www.agneay.tech';
    return;
  }
  
  // 4. Default: Web Search
  let searchUrlPattern = SEARCH_ENGINES[settings.searchEngine] || SEARCH_ENGINES.google;
  if (settings.searchEngine === 'custom' && settings.customEngineUrl) {
    searchUrlPattern = settings.customEngineUrl;
  }
  
  const searchUrl = searchUrlPattern.replace('%s', encodeURIComponent(input));
  window.location.href = searchUrl;
}

function printToScreen(text) {
  // Formats text block and puts it in the terminal body above the prompt
  const container = document.createElement('div');
  container.className = 'ansi-art-container';
  container.style.marginTop = '10px';
  container.style.fontFamily = 'var(--font-mono)';
  container.style.fontSize = '0.85rem';
  container.style.borderStyle = 'solid';
  container.innerHTML = `<pre>${text}</pre>`;
  
  // Insert before the prompt line
  const promptLine = document.querySelector('.terminal-prompt-line');
  document.getElementById('terminal-body').insertBefore(container, promptLine);
  
  // Scroll to bottom of terminal
  document.getElementById('terminal-body').scrollTop = document.getElementById('terminal-body').scrollHeight;
}

// 256-Color Palette Mapper
function get256Color(n) {
  if (n >= 0 && n <= 7) {
    const stdColors = [
      '#2e3436', '#cc0000', '#4e9a06', '#c4a000', 
      '#3465a4', '#75507b', '#06989a', '#d3d7cf'
    ];
    return stdColors[n];
  }
  if (n >= 8 && n <= 15) {
    const brightColors = [
      '#555753', '#ef2929', '#8ae234', '#fce94f', 
      '#729fcf', '#ad7fa8', '#34e2e2', '#eeeeec'
    ];
    return brightColors[n - 8];
  }
  if (n >= 16 && n <= 231) {
    let offset = n - 16;
    let r = Math.floor(offset / 36);
    let g = Math.floor((offset % 36) / 6);
    let b = offset % 6;
    let r_val = r === 0 ? 0 : 55 + r * 40;
    let g_val = g === 0 ? 0 : 55 + g * 40;
    let b_val = b === 0 ? 0 : 55 + b * 40;
    return `rgb(${r_val},${g_val},${b_val})`;
  }
  if (n >= 232 && n <= 255) {
    let gray = (n - 232) * 10 + 8;
    return `rgb(${gray},${gray},${gray})`;
  }
  return null;
}

// Full ANSI Escape Codes Parser to HTML/CSS
function ansiToHtml(ansiStr) {
  // Match code patterns: \x1b[ (numbers separated by ;) m
  const regex = /(\x1b|\\x1b|\\u001b|\u001b)\[([0-9;]*)m/g;
  
  let html = '';
  let lastIndex = 0;
  
  let bold = false;
  let italic = false;
  let underline = false;
  let inverse = false;
  let fg = null;
  let bg = null;
  
  function getSpan(text) {
    if (!text) return '';
    let classes = [];
    let styles = [];
    
    if (bold) classes.push('ansi-bold');
    if (italic) classes.push('ansi-italic');
    if (underline) classes.push('ansi-underline');
    if (inverse) classes.push('ansi-inverse');
    
    if (fg !== null) {
      if (typeof fg === 'number') {
        classes.push(`ansi-fg-${fg}`);
      } else if (fg.startsWith('rgb') || fg.startsWith('#')) {
        styles.push(`color: ${fg}`);
      }
    }
    
    if (bg !== null) {
      if (typeof bg === 'number') {
        classes.push(`ansi-bg-${bg}`);
      } else if (bg.startsWith('rgb') || bg.startsWith('#')) {
        styles.push(`background-color: ${bg}`);
      }
    }
    
    let classAttr = classes.length > 0 ? ` class="${classes.join(' ')}"` : '';
    let styleAttr = styles.length > 0 ? ` style="${styles.join('; ')}"` : '';
    
    let escapedText = text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
      
    return `<span${classAttr}${styleAttr}>${escapedText}</span>`;
  }
  
  let match;
  while ((match = regex.exec(ansiStr)) !== null) {
    let text = ansiStr.substring(lastIndex, match.index);
    html += getSpan(text);
    
    let codes = match[2].split(';').map(x => parseInt(x, 10));
    
    for (let i = 0; i < codes.length; i++) {
      let code = codes[i];
      if (isNaN(code) || code === 0) {
        bold = false;
        italic = false;
        underline = false;
        inverse = false;
        fg = null;
        bg = null;
      } else if (code === 1) {
        bold = true;
      } else if (code === 3) {
        italic = true;
      } else if (code === 4) {
        underline = true;
      } else if (code === 7) {
        inverse = true;
      } else if (code === 22) {
        bold = false;
      } else if (code === 23) {
        italic = false;
      } else if (code === 24) {
        underline = false;
      } else if (code === 27) {
        inverse = false;
      } else if (code >= 30 && code <= 37) {
        fg = code - 30;
      } else if (code === 39) {
        fg = null;
      } else if (code >= 40 && code <= 47) {
        bg = code - 40;
      } else if (code === 49) {
        bg = null;
      } else if (code >= 90 && code <= 97) {
        fg = code - 90 + 8;
      } else if (code >= 100 && code <= 107) {
        bg = code - 100 + 8;
      } else if (code === 38) {
        if (codes[i + 1] === 5) {
          fg = get256Color(codes[i + 2]);
          i += 2;
        } else if (codes[i + 1] === 2) {
          fg = `rgb(${codes[i + 2]},${codes[i + 3]},${codes[i + 4]})`;
          i += 4;
        }
      } else if (code === 48) {
        if (codes[i + 1] === 5) {
          bg = get256Color(codes[i + 2]);
          i += 2;
        } else if (codes[i + 1] === 2) {
          bg = `rgb(${codes[i + 2]},${codes[i + 3]},${codes[i + 4]})`;
          i += 4;
        }
      }
    }
    
    lastIndex = regex.lastIndex;
  }
  
  html += getSpan(ansiStr.substring(lastIndex));
  return html;
}
