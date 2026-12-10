type PreloadStatus = 'ready' | 'error';

const inFlight = new Map<string, Promise<PreloadStatus>>();
const completed = new Map<string, PreloadStatus>();
const pinnedImages = new Map<string, HTMLImageElement>();

export function getPreloadedImageStatus(src: string): 'idle' | 'loading' | 'ready' | 'error' {
  const done = completed.get(src);
  if (done) return done;
  if (inFlight.has(src)) return 'loading';
  return 'idle';
}

export function isSaveDataEnabled(): boolean {
  if (typeof navigator === 'undefined') return false;
  const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  return Boolean(conn?.saveData);
}

export function preloadImage(
  src: string,
  options: { priority?: 'high' | 'low' } = {}
): Promise<PreloadStatus> {
  if (typeof window === 'undefined' || !src) {
    return Promise.resolve('ready');
  }

  const done = completed.get(src);
  if (done) {
    return Promise.resolve(done);
  }

  const existing = inFlight.get(src);
  if (existing) {
    return existing;
  }

  const promise = new Promise<PreloadStatus>((resolve) => {
    const img = new Image();
    img.decoding = 'async';
    img.referrerPolicy = 'no-referrer';
    if ('fetchPriority' in img) {
      (img as HTMLImageElement & { fetchPriority?: string }).fetchPriority =
        options.priority === 'high' ? 'high' : 'low';
    }

    let settled = false;
    const finish = (status: PreloadStatus) => {
      if (settled) return;
      settled = true;
      inFlight.delete(src);
      completed.set(src, status);
      if (status === 'ready') {
        pinnedImages.set(src, img);
      }
      resolve(status);
    };

    const finalizeDecode = () => {
      if (typeof img.decode === 'function') {
        img
          .decode()
          .then(() => finish('ready'))
          .catch(() => {
            finish(img.naturalWidth > 0 ? 'ready' : 'error');
          });
      } else {
        finish(img.naturalWidth > 0 ? 'ready' : 'error');
      }
    };

    img.onload = finalizeDecode;
    img.onerror = () => finish('error');
    img.src = src;

    if (img.complete) {
      if (img.naturalWidth > 0) {
        finalizeDecode();
      } else {
        finish('error');
      }
    }
  });

  inFlight.set(src, promise);
  return promise;
}
