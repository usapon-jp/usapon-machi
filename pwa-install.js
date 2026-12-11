(() => {
  const button = document.getElementById('pwa-install');
  const guide = document.getElementById('pwa-install-guide');
  const steps = document.getElementById('pwa-install-steps');
  const extra = document.getElementById('pwa-install-extra');

  const ua = navigator.userAgent;
  const ios = /iPhone|iPad|iPod/.test(ua)
    || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const android = /Android/i.test(ua);
  const inApp = /Instagram|FBAN|FBAV|FB_IAB|Line\/|TikTok|BytedanceWebview|Threads|\bwv\b/i.test(ua)
    || (ios && !/Safari|CriOS|FxiOS|EdgiOS/i.test(ua));
  const appMode = matchMedia('(display-mode: standalone), (display-mode: fullscreen), (display-mode: minimal-ui)');
  let installEvent;
  let installed = false;
  const checkInstallation = !inApp && !appMode.matches && navigator.standalone !== true
    && typeof navigator.getInstalledRelatedApps === 'function';
  let checkingInstallation = checkInstallation;

  function syncButton() {
    button.hidden = installed || checkingInstallation || appMode.matches || navigator.standalone === true
      || !(ios || android || inApp || installEvent);
  }

  window.addEventListener('beforeinstallprompt', (event) => {
    if (inApp) return;
    event.preventDefault();
    installEvent = event;
    syncButton();
  });

  function markInstalled() {
    installed = true;
    installEvent = undefined;
    syncButton();
    if (guide.open) guide.close();
  }

  window.addEventListener('appinstalled', markInstalled);
  guide.addEventListener('keydown', (event) => event.stopPropagation());
  appMode.addEventListener('change', syncButton);
  syncButton();

  if (checkInstallation) {
    navigator.getInstalledRelatedApps()
      .then((apps) => {
        if (apps.some((app) => app.platform === 'webapp')) markInstalled();
      })
      .catch(() => {
        // Keep the regular installation guide when the browser cannot check.
      })
      .finally(() => {
        checkingInstallation = false;
        syncButton();
      });
  }

  function showGuide() {
    let detail = '';
    if (inApp) {
      const browser = ios ? 'Safari' : 'Chrome';
      steps.textContent = '「…」→「' + browser + 'で開く」。';
      detail = '見つからないときは、リンクをコピーして' + browser + 'で開いてください。';
    } else if (ios) {
      steps.textContent = 'Safariの共有ボタン →「ホーム画面に追加」→「追加」。';
      detail = '「ウェブアプリとして開く」が表示されたら、オンにします。';
    } else {
      steps.textContent = 'Chromeの「⋮」→「ホーム画面に追加」または「アプリをインストール」。';
    }
    extra.textContent = detail;
    extra.hidden = !detail;
    guide.showModal();
  }

  button.addEventListener('click', async () => {
    if (!installEvent) {
      showGuide();
      return;
    }

    const event = installEvent;
    installEvent = undefined;
    button.disabled = true;
    try {
      const { outcome } = await event.prompt();
      if (outcome === 'accepted') markInstalled();
    } catch {
      if (!installed) showGuide();
    } finally {
      button.disabled = false;
      syncButton();
    }
  });
})();
