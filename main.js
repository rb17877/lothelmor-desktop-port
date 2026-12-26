const { app, BrowserWindow, Menu, session, shell } = require('electron');
const path = require('path');

const START_URL = 'https://lothelmor.com/akis';
const ALLOWED_HOSTS = ['lothelmor.com', 'www.lothelmor.com'];
// Sitenin ihtiyaç duyduğu izinler (sesli/görüntülü arama, bildirim, tam ekran)
const ALLOWED_PERMISSIONS = ['media', 'notifications', 'fullscreen', 'clipboard-sanitized-write'];

if (!app.requestSingleInstanceLock()) {
  app.quit();
}

let win;

function isAllowedUrl(url) {
  try {
    const u = new URL(url);
    return u.protocol === 'https:' && ALLOWED_HOSTS.includes(u.hostname);
  } catch {
    return false;
  }
}

// Dış bağlantıları yalnızca http/https ise tarayıcıda aç
function openExternalSafe(url) {
  try {
    const u = new URL(url);
    if (u.protocol === 'https:' || u.protocol === 'http:') {
      shell.openExternal(url);
    }
  } catch {
    /* geçersiz URL'yi yok say */
  }
}

function createWindow() {
  win = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 380,
    minHeight: 600,
    backgroundColor: '#0c1014',
    title: 'LothElmor',
    icon: path.join(__dirname, 'build', 'icon.png'),
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  Menu.setApplicationMenu(null);
  win.loadURL(START_URL);

  win.webContents.setWindowOpenHandler(({ url }) => {
    if (isAllowedUrl(url)) return { action: 'allow' };
    openExternalSafe(url);
    return { action: 'deny' };
  });

  win.webContents.on('will-navigate', (event, url) => {
    if (!isAllowedUrl(url)) {
      event.preventDefault();
      openExternalSafe(url);
    }
  });
}

app.on('second-instance', () => {
  if (win) {
    if (win.isMinimized()) win.restore();
    win.focus();
  }
});

app.whenReady().then(() => {
  session.defaultSession.setPermissionRequestHandler((_wc, permission, callback, details) => {
    callback(ALLOWED_PERMISSIONS.includes(permission) && isAllowedUrl(details.requestingUrl));
  });
  createWindow();
});

app.on('window-all-closed', () => app.quit());
