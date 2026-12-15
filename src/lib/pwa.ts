import { useEffect, useState } from 'react';

/**
 * Makes the web app installable and usable offline.
 *
 * Only for the app opened from a web address. The Windows and Android apps
 * already carry their own copy, so they skip this.
 */

const inShell = () =>
  Boolean(
    (window as { clarityDesktop?: unknown }).clarityDesktop ||
      (window as { ReactNativeWebView?: unknown }).ReactNativeWebView ||
      !/^https?:$/.test(location.protocol) ||
      location.hostname === 'app.local'
  );

export const UPDATE_READY_EVENT = 'clarity:update-ready';

let waitingWorker: ServiceWorker | null = null;

/** Switch to the new version and reload, once the user agrees */
export function applyUpdate() {
  if (!waitingWorker) return location.reload();
  navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), { once: true });
  waitingWorker.postMessage('skip-waiting');
}

export function registerServiceWorker() {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator) || inShell()) return;
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('./sw.js')
      .then((registration) => {
        const announce = (worker: ServiceWorker | null) => {
          // A first install is not an update: only announce when an older version is running
          if (!worker || !navigator.serviceWorker.controller) return;
          waitingWorker = worker;
          window.dispatchEvent(new Event(UPDATE_READY_EVENT));
        };
        announce(registration.waiting);
        registration.addEventListener('updatefound', () => {
          const worker = registration.installing;
          worker?.addEventListener('statechange', () => worker.state === 'installed' && announce(worker));
        });
      })
      .catch(() => {
        // Offline support is a bonus; the app works without it
      });
  });
}

interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

/** The browser's "Install" offer, when it has one for this app */
export function useInstallPrompt() {
  const [offer, setOffer] = useState<InstallPromptEvent | null>(null);

  useEffect(() => {
    const onOffer = (e: Event) => {
      e.preventDefault();
      setOffer(e as InstallPromptEvent);
    };
    const onInstalled = () => setOffer(null);
    window.addEventListener('beforeinstallprompt', onOffer);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onOffer);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  return {
    canInstall: offer !== null,
    install: async () => {
      if (!offer) return;
      await offer.prompt();
      await offer.userChoice;
      setOffer(null);
    },
  };
}
