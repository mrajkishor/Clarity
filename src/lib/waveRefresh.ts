import { useProductivityStore } from '@/store/productivityStore';

/**
 * Waves start and end by date, not by anything the user does, so check when the
 * app opens, when it comes back into view, and every minute while it stays open.
 */
export function startWaveRefresh(): void {
  const refresh = () => useProductivityStore.getState().refreshWaveStatuses();
  refresh();
  document.addEventListener('visibilitychange', refresh);
  window.setInterval(refresh, 60_000);
}
