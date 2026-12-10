import { Hotspot, WorldId } from '../types/unseen';

export function PortalSigil({
  worldId,
  className = 'w-7 h-7',
  styleColor,
}: {
  worldId: WorldId;
  className?: string;
  styleColor?: string;
}) {
  const svgStyle = styleColor ? { color: styleColor } : undefined;
  switch (worldId) {
    case 'raindrop':
      return (
        <svg viewBox="0 0 36 36" fill="none" className={className} style={svgStyle} aria-hidden="true">
          <path
            d="M18 4C18 4 8 15.5 8 22.5C8 28.023 12.477 32.5 18 32.5C23.523 32.5 28 28.023 28 22.5C28 15.5 18 4 18 4Z"
            stroke="currentColor"
            strokeWidth="1.25"
          />
          <path
            d="M14 23C14 25.5 15.8 27.5 18 27.5"
            stroke="currentColor"
            strokeWidth="1.1"
            strokeLinecap="round"
            opacity="0.7"
          />
          <circle cx="18" cy="19" r="1.5" fill="currentColor" opacity="0.8" />
        </svg>
      );
    case 'leaf':
      return (
        <svg viewBox="0 0 36 36" fill="none" className={className} style={svgStyle} aria-hidden="true">
          <path
            d="M29 7C17 7 8 15.5 8 27C19.5 27 29 19 29 7Z"
            stroke="currentColor"
            strokeWidth="1.25"
            strokeLinejoin="round"
          />
          <path
            d="M7 29L23 13M14 22H20M18 18V12.5"
            stroke="currentColor"
            strokeWidth="1.1"
            strokeLinecap="round"
            opacity="0.75"
          />
        </svg>
      );
    case 'stone':
      return (
        <svg viewBox="0 0 36 36" fill="none" className={className} style={svgStyle} aria-hidden="true">
          <path
            d="M9 22L12 10L21 7L28 14L26 26L15 29L9 22Z"
            stroke="currentColor"
            strokeWidth="1.25"
            strokeLinejoin="round"
          />
          <path
            d="M12 10L18 18L28 14M18 18L15 29"
            stroke="currentColor"
            strokeWidth="1.05"
            opacity="0.65"
          />
        </svg>
      );
    case 'flower':
      return (
        <svg viewBox="0 0 36 36" fill="none" className={className} style={svgStyle} aria-hidden="true">
          <path
            d="M18 6C21 11 21 15 18 18C15 15 15 11 18 6Z"
            stroke="currentColor"
            strokeWidth="1.2"
          />
          <path
            d="M18 18C23 15 27 15 30 18C27 21 23 21 18 18Z"
            stroke="currentColor"
            strokeWidth="1.2"
          />
          <path
            d="M18 18C21 23 21 27 18 30C15 27 15 23 18 18Z"
            stroke="currentColor"
            strokeWidth="1.2"
          />
          <path
            d="M18 18C13 21 9 21 6 18C9 15 13 15 18 18Z"
            stroke="currentColor"
            strokeWidth="1.2"
          />
          <circle cx="18" cy="18" r="2" fill="currentColor" />
        </svg>
      );
    case 'key':
      return (
        <svg viewBox="0 0 36 36" fill="none" className={className} style={svgStyle} aria-hidden="true">
          <circle cx="12.5" cy="18" r="5.5" stroke="currentColor" strokeWidth="1.25" />
          <circle cx="12.5" cy="18" r="2" stroke="currentColor" strokeWidth="1" opacity="0.7" />
          <path
            d="M18 18H30M25 18V23M29 18V21.5"
            stroke="currentColor"
            strokeWidth="1.25"
            strokeLinecap="round"
          />
        </svg>
      );
  }
}

export function SpecimenGlyph({
  glyph,
  className = 'w-12 h-12',
}: {
  glyph: Hotspot['glyph'];
  className?: string;
}) {
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      <circle cx="32" cy="32" r="29" stroke="currentColor" strokeWidth="0.75" opacity="0.25" />
      <circle
        cx="32"
        cy="32"
        r="24"
        stroke="currentColor"
        strokeWidth="0.75"
        strokeDasharray="2 3"
        opacity="0.35"
      />
      {(glyph === 'jelly' || glyph === 'sprite' || glyph === 'moth' || glyph === 'pollen') && (
        <>
          <path
            d="M20 30C20 22 25.5 17 32 17C38.5 17 44 22 44 30C40 31.5 36 31.5 32 30C28 31.5 24 31.5 20 30Z"
            stroke="currentColor"
            strokeWidth="1.3"
          />
          <path
            d="M25 31C24 37 26 42 23 47M32 30V48M39 31C40 37 38 42 41 47"
            stroke="currentColor"
            strokeWidth="1.1"
            strokeLinecap="round"
            opacity="0.8"
          />
          <circle cx="32" cy="24" r="2" fill="currentColor" />
        </>
      )}
      {(glyph === 'spire' || glyph === 'arch' || glyph === 'obelisk' || glyph === 'stair' || glyph === 'library') && (
        <>
          <path
            d="M20 46H44M24 46V28C24 22 27.5 18 32 16C36.5 18 40 22 40 28V46"
            stroke="currentColor"
            strokeWidth="1.3"
            strokeLinecap="round"
          />
          <path d="M32 12V16M27 34H37M27 40H37" stroke="currentColor" strokeWidth="1.1" opacity="0.75" />
          <circle cx="32" cy="26" r="2.2" stroke="currentColor" strokeWidth="1.1" />
        </>
      )}
      {(glyph === 'crystal' || glyph === 'quartz' || glyph === 'astrolabe') && (
        <>
          <path
            d="M32 13L42 24L38 47L26 47L22 24L32 13Z"
            stroke="currentColor"
            strokeWidth="1.3"
            strokeLinejoin="round"
          />
          <path d="M32 13V47M22 24L42 24" stroke="currentColor" strokeWidth="1" opacity="0.6" />
        </>
      )}
      {(glyph === 'kelp' || glyph === 'lantern' || glyph === 'bridge' || glyph === 'sap' || glyph === 'petal' || glyph === 'island' || glyph === 'lake' || glyph === 'candle') && (
        <>
          <path
            d="M32 48C32 48 22 39 22 29C22 22.5 26.5 17 32 15C37.5 17 42 22.5 42 29C42 39 32 48 32 48Z"
            stroke="currentColor"
            strokeWidth="1.3"
          />
          <path
            d="M32 15V47M32 28L38 23M32 34L26 29"
            stroke="currentColor"
            strokeWidth="1"
            strokeLinecap="round"
            opacity="0.75"
          />
        </>
      )}
      {(glyph === 'sanctuary' || glyph === 'canopy' || glyph === 'vault' || glyph === 'crescent' || glyph === 'keyhole') && (
        <>
          <path
            d="M32 13L35.8 25.2L48 29L35.8 32.8L32 45L28.2 32.8L16 29L28.2 25.2L32 13Z"
            stroke="currentColor"
            strokeWidth="1.3"
            strokeLinejoin="round"
          />
          <circle cx="32" cy="29" r="3" fill="currentColor" opacity="0.85" />
        </>
      )}
    </svg>
  );
}
