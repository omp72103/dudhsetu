// Phone support: installed app (PWA) on Android/iOS, native Android/iOS shell via Capacitor,
// hardware back button, offline service worker, install prompt, and file sharing.
// Follows the same approach as the Dudh Dairy app (CapacitorHandler + PWAInstallPrompt + sw.js).
import React, { useEffect, useRef, useState } from 'react';
import { LangCtx } from './i18n.js';

export const isNative = () => !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
export const isStandalone = () => isNative() || window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
export const isIOS = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
export const isAndroid = () => /Android/i.test(navigator.userAgent);
export const isPhone = () => isNative() || isIOS() || isAndroid();

// ---------- Service worker (offline + fast start) ----------
export function registerSW() {
  if (!('serviceWorker' in navigator) || isNative()) return;
  if (location.protocol !== 'https:' && location.hostname !== 'localhost') return;
  if (window.self !== window.top) return; // not inside previews / iframes
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').then((reg) => {
      navigator.serviceWorker.ready.then((r) => {
        const urls = [location.href.split('#')[0], ...performance.getEntriesByType('resource').map((x) => x.name)]
          .filter((u) => u.startsWith(location.origin) && !u.endsWith('/sw.js'));
        r.active && r.active.postMessage({ type: 'CACHE_URLS', urls });
      });
      reg.addEventListener('updatefound', () => {
        const w = reg.installing;
        w && w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) w.postMessage('SKIP_WAITING'); });
      });
    }).catch(() => {});
  });
}

// ---------- Back button ----------
// Every open dialog or drawer adds one history entry, so the phone's back button closes it
// instead of leaving the app. Pages are #hash entries, so back goes to the previous screen.
export function useBackClose(open, onClose) {
  const closeRef = useRef(onClose); closeRef.current = onClose;
  useEffect(() => {
    if (!open) return;
    let popped = false;
    history.pushState({ dsLayer: true }, '');
    const onPop = () => { popped = true; closeRef.current(); };
    window.addEventListener('popstate', onPop);
    return () => {
      window.removeEventListener('popstate', onPop);
      if (!popped && history.state && history.state.dsLayer) history.back();
    };
  }, [open]);
}

// Native Android hardware back: go back through screens/dialogs, exit from the first screen.
export function useNativeBackButton() {
  useEffect(() => {
    if (!isNative()) return;
    let handle;
    (async () => {
      try {
        const { App } = await import('@capacitor/app');
        handle = await App.addListener('backButton', ({ canGoBack }) => {
          if (canGoBack && history.length > 1) history.back(); else App.exitApp();
        });
      } catch (e) { console.warn('[DudhSetu] back button not available', e); }
    })();
    return () => { handle && handle.remove(); };
  }, []);
}

// ---------- Files: share on phones, download on computers ----------
export async function saveFile(name, blob) {
  const file = new File([blob], name, { type: blob.type });
  if (isPhone() && navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title: name }); return 'shared'; } catch (e) { if (e && e.name === 'AbortError') return 'cancelled'; }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  return 'downloaded';
}

// ---------- Install prompt ----------
export function InstallPrompt() {
  const lang = React.useContext(LangCtx);
  const en = lang === 'en';
  const [deferred, setDeferred] = useState(null);
  const [show, setShow] = useState(false);
  const [iosHelp, setIosHelp] = useState(false);
  useEffect(() => {
    if (isStandalone() || window.self !== window.top) return;
    let dismissed = 0;
    try { dismissed = Number(localStorage.getItem('ds_install_dismissed') || 0); } catch { /* ignore */ }
    if (Date.now() - dismissed < 3 * 864e5) return;
    const onBIP = (e) => { e.preventDefault(); setDeferred(e); setShow(true); };
    window.addEventListener('beforeinstallprompt', onBIP);
    const onInstalled = () => setShow(false);
    window.addEventListener('appinstalled', onInstalled);
    let t;
    if (isIOS()) t = setTimeout(() => setShow(true), 2500);
    return () => { window.removeEventListener('beforeinstallprompt', onBIP); window.removeEventListener('appinstalled', onInstalled); clearTimeout(t); };
  }, []);
  if (!show) return null;
  const dismiss = () => { try { localStorage.setItem('ds_install_dismissed', String(Date.now())); } catch { /* ignore */ } setShow(false); setIosHelp(false); };
  const install = async () => {
    if (deferred) { deferred.prompt(); const r = await deferred.userChoice.catch(() => null); setDeferred(null); if (r && r.outcome === 'accepted') setShow(false); }
    else setIosHelp(true);
  };
  return (
    <div className="install no-print" role="dialog" aria-label="Install DudhSetu">
      <div className="install-row">
        <img src="./icons/icon-192.png" alt="" width="44" height="44" />
        <div className="grow"><b>DudhSetu</b><small>{en ? 'Install on your phone – works offline' : 'फोनवर अ‍ॅप इन्स्टॉल करा – इंटरनेटशिवाय चालते'}</small></div>
        <button className="btn primary small" onClick={install}>{en ? 'Install' : 'इन्स्टॉल'}</button>
        <button className="btn ghost small" onClick={dismiss} aria-label="close">✕</button>
      </div>
      {iosHelp && (
        <ol className="install-ios">
          <li>{en ? 'Open this page in Safari' : 'हे पान Safari मध्ये उघडा'}</li>
          <li>{en ? 'Tap the Share button' : 'खाली शेअर बटण दाबा'} <span aria-hidden="true">⬆️</span></li>
          <li>{en ? 'Choose “Add to Home Screen”' : '“Add to Home Screen” निवडा'}</li>
          <li>{en ? 'Tap “Add”' : '“Add” दाबा'}</li>
        </ol>
      )}
    </div>
  );
}

// Online / offline badge
export function NetStatus() {
  const lang = React.useContext(LangCtx);
  const [on, setOn] = useState(navigator.onLine);
  useEffect(() => { const a = () => setOn(true), b = () => setOn(false); window.addEventListener('online', a); window.addEventListener('offline', b); return () => { window.removeEventListener('online', a); window.removeEventListener('offline', b); }; }, []);
  if (on) return null;
  return <div className="offline-bar no-print">{lang === 'en' ? 'Offline – entries are saved on this phone' : 'इंटरनेट नाही – नोंदी या फोनवर जतन होत आहेत'}</div>;
}
