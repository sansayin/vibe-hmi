import createHhcModule from '/app/hhc_web.js';

const params = new URLSearchParams(window.location.search);
const authToken = params.get('token') || '';
const forceOffline = params.get('offline') === '1';
const manifestUrl = params.get('manifest') ||
  (authToken ? `/api/v1/hmi/manifest?token=${encodeURIComponent(authToken)}` : '/api/v1/hmi/manifest');
const kioskMode = params.get('kiosk') === '1';
const rendererParam = (params.get('renderer') || 'webgl').toLowerCase();
const preferWebgl = rendererParam === 'cpu' || rendererParam === 'canvas2d' ? 0 : 1;
const maxDprParam = Number(params.get('dpr'));
const maxDpr = (Number.isFinite(maxDprParam) && maxDprParam > 0) ? maxDprParam : 1.5;
const fpsParam = Number(params.get('fps'));
const targetFps = (Number.isFinite(fpsParam) && fpsParam > 0) ? Math.round(fpsParam) : 30;

const canvas = document.getElementById('hhc-canvas');
const overlay = document.getElementById('loading-overlay');
const barEl = document.getElementById('loader-bar');
const statusEl = document.getElementById('loader-status');
const errEl = document.getElementById('error-banner');
const hudBar = document.getElementById('hud-bar');
const hudMode = document.getElementById('hud-mode');
const hudRenderer = document.getElementById('hud-renderer');
const hudScreen = document.getElementById('hud-screen');
const btnTheme = document.getElementById('btn-theme');
const btnReset = document.getElementById('btn-reset');
const btnFs = document.getElementById('btn-fs');

if (kioskMode && hudBar) {
  hudBar.classList.add('hidden');
}

function setProgress(pct, text) {
  if (barEl) barEl.style.width = `${Math.max(0, Math.min(100, pct))}%`;
  if (statusEl && text) statusEl.textContent = text;
}

function showError(msg) {
  console.error('[hhc_web]', msg);
  if (errEl) {
    errEl.textContent = msg;
    errEl.style.display = 'block';
  }
}

function ensureDir(FS, fullPath) {
  const parts = fullPath.split('/').filter(Boolean);
  let cur = '';
  for (let i = 0; i < parts.length - 1; ++i) {
    cur += '/' + parts[i];
    try {
      FS.mkdir(cur);
    } catch (_) {
      /* already exists */
    }
  }
}

async function fetchBytes(url) {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} fetching ${url}`);
  }
  return new Uint8Array(await res.arrayBuffer());
}

function encodePathSegments(rel) {
  return rel.split('/').map(encodeURIComponent).join('/');
}

function resolveWsUrl(rawUrl) {
  if (!rawUrl) return '';
  let resolved = rawUrl;
  if (rawUrl.startsWith('/')) {
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    resolved = `${proto}//${window.location.host}${rawUrl}`;
  }
  if (authToken && !resolved.includes('token=')) {
    resolved += (resolved.includes('?') ? '&' : '?') + 'token=' + encodeURIComponent(authToken);
  }
  return resolved;
}

let currentTheme = 'dark';
let moduleRef = null;
let currentEntry = '';

window.__hhcOnScreenLoaded = (screenPath, themeName, rendererName) => {
  currentTheme = themeName || 'dark';
  const base = screenPath.replace(/^\/hmi\//, '');
  if (hudScreen) hudScreen.textContent = base;
  if (hudRenderer && rendererName) {
    const isGpu = rendererName === 'webgl2';
    hudRenderer.textContent = isGpu ? 'WebGL2' : 'CPU';
    hudRenderer.className = `hud-pill ${isGpu ? 'live' : 'offline'}`;
  }
  if (base && window.location.hash !== '#' + base) {
    history.replaceState(null, '', '#' + base);
  }
};

window.__hhcOnError = (msg) => {
  showError(msg);
};

/* Live WebSocket tag bridge (supports early connect before WASM finishes booting
 * and microtask-batched subscriptions so all screen tags subscribe in 1 WS frame) */
function setupWebSocket(wsUrl) {
  let ws = null;
  let reconnectTimer = null;
  let writeSeq = 1;
  let onVqt = null;
  let onState = null;
  let wasmReady = false;
  let isOpen = false;
  const queuedSubs = new Map();
  let subFlushScheduled = false;
  const bufferedVqtItems = [];

  const setHud = (cls, text) => {
    if (!hudMode) return;
    hudMode.className = `hud-pill ${cls}`;
    hudMode.textContent = text;
  };

  const sendJson = (obj) => {
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(obj));
      return true;
    }
    return false;
  };

  const flushSubBatch = () => {
    subFlushScheduled = false;
    if (!isOpen || queuedSubs.size === 0) return;
    const tags = [];
    for (const [path, ms] of queuedSubs.entries()) {
      tags.push({ path, ms });
    }
    queuedSubs.clear();
    sendJson({ op: 'sub', tags });
  };

  const scheduleSubFlush = () => {
    if (!subFlushScheduled && isOpen && queuedSubs.size > 0) {
      subFlushScheduled = true;
      queueMicrotask(flushSubBatch);
    }
  };

  const typeCodes = { none: 0, bool: 1, i64: 2, u64: 3, f64: 4, string: 5, str: 5 };

  const deliverItems = (items) => {
    if (!onVqt) {
      bufferedVqtItems.push(...items);
      return;
    }
    for (const it of items) {
      const [path, typeStr, val, qual, tsMs, ver] = it;
      const tc = typeCodes[typeStr] ?? 4;
      const numVal = (tc === 1) ? (val ? 1 : 0) : (tc === 5 ? 0 : Number(val || 0));
      const strVal = (tc === 5) ? String(val ?? '') : '';
      onVqt(path, tc, numVal, strVal, Number(qual ?? 1), Number(tsMs ?? 0), Number(ver ?? 0));
    }
  };

  window.__hhcWs = {
    subscribe(path, ms) {
      queuedSubs.set(path, ms || 100);
      scheduleSubFlush();
    },
    unsubscribe(path) {
      queuedSubs.delete(path);
      sendJson({ op: 'unsub', tags: [path] });
    },
    write(path, valType, numVal, strVal) {
      const typeNames = { 1: 'bool', 2: 'i64', 3: 'u64', 4: 'f64', 5: 'string' };
      const v = (valType === 1) ? (numVal !== 0) : (valType === 5 ? strVal : numVal);
      sendJson({ op: 'write', id: writeSeq++, path, type: typeNames[valType] || 'f64', v });
    }
  };

  function connect() {
    setHud('lost', 'CONNECTING');
    ws = new WebSocket(wsUrl);
    ws.onopen = () => {
      isOpen = true;
      setHud('live', 'LIVE');
      if (wasmReady && onState) {
        onState(1);
      }
      scheduleSubFlush();
    };
    ws.onmessage = (ev) => {
      try {
        const msg = JSON.parse(ev.data);
        if (msg.op === 'vqt' && Array.isArray(msg.items)) {
          deliverItems(msg.items);
        }
      } catch (e) {
        console.warn('[hhc_web] malformed ws frame:', e);
      }
    };
    ws.onclose = () => {
      isOpen = false;
      setHud('lost', 'DISCONNECTED');
      if (wasmReady && onState) {
        onState(0);
      }
      clearTimeout(reconnectTimer);
      reconnectTimer = setTimeout(connect, 1500);
    };
    ws.onerror = () => {
      try { ws.close(); } catch (_) {}
    };
  }

  connect();

  return {
    attachModule(Module) {
      onVqt = Module.cwrap('hhc_wasm_ws_on_vqt', null,
        ['string', 'number', 'number', 'string', 'number', 'number', 'number']);
      onState = Module.cwrap('hhc_wasm_ws_on_state', null, ['number']);
      wasmReady = true;
      if (bufferedVqtItems.length > 0) {
        const items = bufferedVqtItems.splice(0, bufferedVqtItems.length);
        deliverItems(items);
      }
      flushSubBatch();
    }
  };
}

async function boot() {
  try {
    setProgress(8, 'Loading manifest and WebAssembly engine...');

    /* Start WASM download+compile AND manifest fetch simultaneously */
    const modulePromise = createHhcModule({
      locateFile: (path) => `/app/${path}`,
      print: (txt) => console.log('[hhc]', txt),
      printErr: (txt) => console.warn('[hhc]', txt)
    });

    const manifest = await fetch(manifestUrl).then(async (r) => {
      if (!r.ok) throw new Error(`HTTP ${r.status} fetching ${manifestUrl}`);
      return r.json();
    });

    const hmiFiles = Array.isArray(manifest.files) ? manifest.files : [];
    const fontFiles = Array.isArray(manifest.fonts) ? manifest.fonts : [];
    const hmiBase = manifest.hmiBase || '/hmi';
    const fontBase = manifest.fontBase || '/fonts';

    /* Open WebSocket immediately in parallel with WASM + asset downloads */
    const rawWsUrl = forceOffline ? '' : (params.get('ws') || manifest.wsUrl || '');
    const wsUrl = resolveWsUrl(rawWsUrl);
    const liveWs = wsUrl ? 1 : 0;
    const wsBridge = liveWs ? setupWebSocket(wsUrl) : null;

    /* Fetch all HMI & font bytes in parallel WHILE WASM is still downloading/compiling */
    const total = Math.max(1, hmiFiles.length + fontFiles.length + 1);
    let done = 0;
    const bump = (label) => {
      done += 1;
      setProgress(12 + Math.round((done / total) * 80), `Loading ${label} (${done}/${total})...`);
    };

    const hmiDataPromise = Promise.all(hmiFiles.map(async (rel) => {
      const bytes = await fetchBytes(`${hmiBase}/${encodePathSegments(rel)}`);
      bump(rel);
      return [rel, bytes];
    }));
    const fontDataPromise = Promise.all(fontFiles.map(async (f) => {
      const bytes = await fetchBytes(`${fontBase}/${encodePathSegments(f)}`);
      bump(f);
      return [f, bytes];
    }));
    const modTracked = modulePromise.then((m) => {
      bump('hhc_web.wasm');
      return m;
    });

    const [Module, hmiEntries, fontEntries] = await Promise.all([
      modTracked,
      hmiDataPromise,
      fontDataPromise
    ]);

    moduleRef = Module;
    const FS = Module.FS;

    try { FS.mkdir('/hmi'); } catch (_) {}
    try { FS.mkdir('/fonts'); } catch (_) {}

    for (const [rel, bytes] of hmiEntries) {
      const dst = `/hmi/${rel}`;
      ensureDir(FS, dst);
      FS.writeFile(dst, bytes);
    }
    for (const [f, bytes] of fontEntries) {
      const dst = `/fonts/${f}`;
      ensureDir(FS, dst);
      FS.writeFile(dst, bytes);
    }

    const hashScreen = window.location.hash ? window.location.hash.slice(1) : '';
    const entryRel = (hashScreen && hmiFiles.includes(hashScreen))
      ? hashScreen
      : (manifest.entry || hmiFiles.find((f) => f.endsWith('.hmi')) || 'overview.hmi');
    currentEntry = `/hmi/${entryRel}`;

    setProgress(95, `Starting ${entryRel}...`);
    const getDpr = () => Math.min(window.devicePixelRatio || 1, maxDpr);
    const dpr = getDpr();
    const w = Math.max(320, Math.round(window.innerWidth * dpr));
    const h = Math.max(240, Math.round(window.innerHeight * dpr));

    const startFn = Module.cwrap('hhc_web_start', 'number',
      ['string', 'string', 'number', 'number', 'number', 'number', 'number']);
    const resizeFn = Module.cwrap('hhc_web_resize', null, ['number', 'number', 'number']);
    const navFn = Module.cwrap('hhc_web_navigate', 'number', ['string']);
    const themeFn = Module.cwrap('hhc_web_set_theme', null, ['string']);
    const resetFn = Module.cwrap('hhc_web_reset_view', null, []);
    const setVisibleFn = Module.cwrap('hhc_web_set_visible', null, ['number']);
    const setMaxFpsFn = Module.cwrap('hhc_web_set_max_fps', null, ['number']);

    setMaxFpsFn(targetFps);
    const rc = startFn(currentEntry, '/fonts', w, h, dpr, liveWs, preferWebgl);
    if (rc !== 0) {
      throw new Error(`hhc_web_start failed with code ${rc}`);
    }
    if (wsBridge) {
      wsBridge.attachModule(Module);
    }
    setVisibleFn(document.hidden ? 0 : 1);

    setProgress(100, 'Ready');
    if (overlay) overlay.classList.add('hidden');
    if (canvas) canvas.focus();

    document.addEventListener('visibilitychange', () => {
      setVisibleFn(document.hidden ? 0 : 1);
    });

    let resizeTimer = null;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        const ndpr = getDpr();
        const nw = Math.max(320, Math.round(window.innerWidth * ndpr));
        const nh = Math.max(240, Math.round(window.innerHeight * ndpr));
        resizeFn(nw, nh, ndpr);
      }, 50);
    });

    window.addEventListener('hashchange', () => {
      const target = window.location.hash ? window.location.hash.slice(1) : '';
      if (target && hmiFiles.includes(target)) {
        navFn(target);
      }
    });

    if (btnTheme) {
      btnTheme.addEventListener('click', () => {
        currentTheme = currentTheme === 'dark' ? 'light' : 'dark';
        themeFn(currentTheme);
      });
    }
    if (btnReset) {
      btnReset.addEventListener('click', () => resetFn());
    }
    if (btnFs) {
      btnFs.addEventListener('click', () => {
        if (!document.fullscreenElement) {
          document.documentElement.requestFullscreen?.().catch(() => {});
        } else {
          document.exitFullscreen?.().catch(() => {});
        }
      });
    }
  } catch (err) {
    showError(err instanceof Error ? err.message : String(err));
    setProgress(100, 'Load failed');
  }
}

boot();
