import { useEffect, useState } from 'react';
import { getScreenshot } from '../lib/screenshotStore';

export function useScreenshotUrl(screenshotId: string | null | undefined): string | null {
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!screenshotId) {
      setUrl(null);
      return;
    }

    let cancelled = false;
    let createdUrl: string | null = null;

    void getScreenshot(screenshotId).then((record) => {
      if (cancelled || !record) {
        if (!cancelled) setUrl(null);
        return;
      }
      createdUrl = URL.createObjectURL(record.blob);
      setUrl(createdUrl);
    });

    return () => {
      cancelled = true;
      if (createdUrl) {
        URL.revokeObjectURL(createdUrl);
      }
    };
  }, [screenshotId]);

  return url;
}
