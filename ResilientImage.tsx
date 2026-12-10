import { useCallback, useEffect, useRef, useState } from 'react';
import { WorldId } from '../types/unseen';
import { getPreloadedImageStatus } from '../utils/imagePreload';
import { PortalSigil } from './ArtifactGlyphs';

interface ResilientImageProps {
  src: string;
  alt: string;
  className?: string;
  worldId?: WorldId;
  fallbackTitle?: string;
  priority?: boolean;
  width?: number;
  height?: number;
  sizes?: string;
  fadeInOnReady?: boolean;
  onLoadStateChange?: (state: 'loading' | 'ready' | 'error') => void;
}

export function ResilientImage({
  src,
  alt,
  className = '',
  worldId = 'raindrop',
  fallbackTitle,
  priority = false,
  width,
  height,
  sizes,
  fadeInOnReady = false,
  onLoadStateChange,
}: ResilientImageProps) {
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);
  const [errorSrc, setErrorSrc] = useState<string | null>(null);

  const preloadedStatus = typeof window !== 'undefined' ? getPreloadedImageStatus(src) : 'idle';
  const hasError = errorSrc === src || preloadedStatus === 'error';
  const isReady = !fadeInOnReady || loadedSrc === src || preloadedStatus === 'ready';

  const decodeAndReveal = useCallback(
    (targetSrc: string) => {
      const img = imgRef.current;
      if (!img || img.getAttribute('src') !== targetSrc) return;

      const markReady = () => {
        setLoadedSrc(targetSrc);
        onLoadStateChange?.('ready');
      };

      if (typeof img.decode === 'function') {
        img
          .decode()
          .then(markReady)
          .catch(() => {
            if (img.naturalWidth > 0) {
              markReady();
            } else {
              setErrorSrc(targetSrc);
              onLoadStateChange?.('error');
            }
          });
      } else {
        markReady();
      }
    },
    [onLoadStateChange]
  );

  useEffect(() => {
    if (preloadedStatus === 'ready') {
      setLoadedSrc(src);
      onLoadStateChange?.('ready');
      return;
    }
    if (preloadedStatus === 'error') {
      setErrorSrc(src);
      onLoadStateChange?.('error');
      return;
    }

    const img = imgRef.current;
    if (img && img.complete) {
      if (img.naturalWidth > 0) {
        decodeAndReveal(src);
        return;
      }
      setErrorSrc(src);
      onLoadStateChange?.('error');
      return;
    }

    onLoadStateChange?.('loading');
  }, [src, preloadedStatus, decodeAndReveal, onLoadStateChange]);

  if (hasError) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#0A2030] via-[#06131E] to-[#030810] text-[#2EE6D6] ${className}`}
        role="img"
        aria-label={alt}
      >
        <PortalSigil worldId={worldId} className="h-12 w-12 opacity-75" />
        {fallbackTitle && (
          <span className="mt-3 font-serif text-lg tracking-wide text-[#E6F4F8]/85">
            {fallbackTitle}
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      ref={imgRef}
      src={src}
      alt={alt}
      width={width}
      height={height}
      sizes={sizes}
      referrerPolicy="no-referrer"
      loading={priority ? 'eager' : 'lazy'}
      decoding="async"
      fetchPriority={priority ? 'high' : 'auto'}
      onLoad={() => decodeAndReveal(src)}
      onError={() => {
        setErrorSrc(src);
        onLoadStateChange?.('error');
      }}
      className={`${className}${
        fadeInOnReady
          ? ` transition-opacity duration-300 ease-out ${isReady ? 'opacity-100' : 'opacity-0'}`
          : ''
      }`}
    />
  );
}
