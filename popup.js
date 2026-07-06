document.getElementById('open-tab-btn').addEventListener('click', (e) => {
  e.preventDefault();
  if (typeof chrome !== 'undefined' && chrome.tabs) {
    chrome.tabs.create({});
    window.close(); // Close the popup window
  } else {
    window.open('newtab.html', '_blank');
  }
});

document.getElementById('help-btn').addEventListener('click', () => {
  alert('Terminal Tabs overrides your New Tab page with a retro terminal shell. It features:\n\n- Custom color scripts from dwt1/shell-color-scripts\n- Full ANSI text parser\n- Live search engine settings\n- Folder-browsing bookmark directory panel\n- Interactive keyboard commands (try typing "help" in the tab)\n\nDeveloped by Agneay B Nair (https://www.agneay.tech).');
});
