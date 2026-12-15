import { useEffect } from 'react';
import { ToastAction } from '@/components/ui/toast';
import { toast } from '@/hooks/use-toast';
import { applyUpdate, UPDATE_READY_EVENT } from '@/lib/pwa';

// "A new version is ready": asks before reloading, so nothing you are typing is lost
export function UpdateNotice() {
  useEffect(() => {
    const show = () =>
      toast({
        title: 'A new version is ready',
        description: 'Reload to get it. Your data stays as it is.',
        duration: 60000,
        action: (
          <ToastAction altText="Reload" onClick={applyUpdate} data-testid="update-reload">
            Reload
          </ToastAction>
        ),
      });
    window.addEventListener(UPDATE_READY_EVENT, show);
    return () => window.removeEventListener(UPDATE_READY_EVENT, show);
  }, []);
  return null;
}
