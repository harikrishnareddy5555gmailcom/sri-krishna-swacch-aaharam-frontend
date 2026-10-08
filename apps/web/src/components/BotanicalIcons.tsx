import React from 'react';

/**
 * Botanical Vector Icon System for Vishkaraa Naturals
 * 
 * Replaces generic emojis and random leaf clip-art with
 * coherent, high-precision SVG botanical illustrations.
 * 
 * Design Standards:
 * - Consistent stroke width: 1.5px (or 1.75px for focal outlines)
 * - Stroke cap / join: round
 * - Coherent palette: Forest green (#073327), Warm Gold (hsl(38, 70%, 48%)), Cream (#faf8f4)
 * - Responsive viewBox: 0 0 48 48 (scalable to 24px, 32px, 48px, 64px)
 */

interface IconProps extends React.SVGProps<SVGSVGElement> {
  size?: number;
  className?: string;
  color?: string;
  accentColor?: string;
}

/**
 * Groundnut / Peanut Botanical Illustration
 * Features peanut pod with dual kernels and warm oil drop
 */
export function GroundnutBotanicalIcon({
  size = 40,
  className = '',
  color = '#073327',
  accentColor = '#c48b28',
  ...props
}: IconProps): React.ReactElement {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      {/* Background soft circle */}
      <circle cx="24" cy="24" r="21" fill="hsl(38, 55%, 96%)" stroke={accentColor} strokeWidth="1" strokeOpacity="0.4" />
      {/* Peanut Pod Contour */}
      <path
        d="M17 14C13.5 17 13.5 22 17 25C16 27.5 16 31 18.5 33.5C21.5 36.5 26 36 29 33C31.5 30.5 31.5 27 30 24.5C33 21.5 33 17 29.5 14C26 11 20 11 17 14Z"
        stroke={color}
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Texture ridges on pod */}
      <path d="M19 19C20.5 19 22 20.5 23 21" stroke={color} strokeWidth="1.2" strokeLinecap="round" strokeOpacity="0.7" />
      <path d="M22 28C23.5 28.5 25 29 26.5 28" stroke={color} strokeWidth="1.2" strokeLinecap="round" strokeOpacity="0.7" />
      {/* Golden oil drop */}
      <path
        d="M32 28C32 28 28.5 33.5 28.5 36C28.5 37.9 30.1 39.5 32 39.5C33.9 39.5 35.5 37.9 35.5 36C35.5 33.5 32 28 32 28Z"
        fill={accentColor}
        stroke={accentColor}
        strokeWidth="0.8"
      />
    </svg>
  );
}

/**
 * Coconut Category Icon
 * Half-shell coconut with copra rim and pure oil droplet (zero generic leaf decoration)
 */
export function CoconutBotanicalIcon({
  size = 40,
  className = '',
  color = '#073327',
  accentColor = '#c48b28',
  ...props
}: IconProps): React.ReactElement {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      <circle cx="24" cy="24" r="21" fill="hsl(38, 55%, 96%)" stroke={accentColor} strokeWidth="1" strokeOpacity="0.4" />
      {/* Outer coconut shell bowl */}
      <path
        d="M13 22C13 31 18 36 24 36C30 36 35 31 35 22"
        stroke={color}
        strokeWidth="1.7"
        strokeLinecap="round"
      />
      {/* Coconut inner meat/copra layer */}
      <path
        d="M15.5 22C15.5 29 19 33 24 33C29 33 32.5 29 32.5 22"
        stroke={accentColor}
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      {/* Coconut top oval rim */}
      <ellipse cx="24" cy="22" rx="11" ry="4" stroke={color} strokeWidth="1.6" />
      {/* Internal copra center texture */}
      <ellipse cx="24" cy="22" rx="7.5" ry="2.2" stroke={accentColor} strokeWidth="1" strokeOpacity="0.6" />
      {/* Pure extracted drop in center */}
      <path
        d="M24 13C24 13 21.5 16 21.5 18C21.5 19.4 22.6 20.5 24 20.5C25.4 20.5 26.5 19.4 26.5 18C26.5 16 24 13 24 13Z"
        fill={accentColor}
      />
    </svg>
  );
}

/**
 * Sesame Category Icon
 * Traditional sesame seed capsule and scattered whole seeds (zero generic leaf decoration)
 */
export function SesameBotanicalIcon({
  size = 40,
  className = '',
  color = '#073327',
  accentColor = '#c48b28',
  ...props
}: IconProps): React.ReactElement {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      <circle cx="24" cy="24" r="21" fill="hsl(38, 55%, 96%)" stroke={accentColor} strokeWidth="1" strokeOpacity="0.4" />
      {/* Vertical capsule pillar / stem */}
      <path d="M24 37V27" stroke={color} strokeWidth="1.6" strokeLinecap="round" />
      {/* Sesame Seed Pod / Capsule with vertical ribs */}
      <rect x="20" y="13" width="8" height="14" rx="3" stroke={color} strokeWidth="1.6" fill="#FAF8F4" />
      <path d="M24 13V27" stroke={accentColor} strokeWidth="1.2" strokeLinecap="round" />
      <path d="M21 16H27" stroke={color} strokeWidth="1" strokeOpacity="0.4" />
      <path d="M21 24H27" stroke={color} strokeWidth="1" strokeOpacity="0.4" />
      {/* Teardrop sesame seeds */}
      <ellipse cx="15" cy="30" rx="1.8" ry="3" transform="rotate(-35 15 30)" fill={accentColor} />
      <ellipse cx="33" cy="30" rx="1.8" ry="3" transform="rotate(35 33 30)" fill={accentColor} />
      <ellipse cx="19" cy="36" rx="1.6" ry="2.6" transform="rotate(-15 19 36)" fill={accentColor} />
      <ellipse cx="29" cy="36" rx="1.6" ry="2.6" transform="rotate(15 29 36)" fill={accentColor} />
    </svg>
  );
}

/**
 * Mustard Category Icon
 * 4-Petaled geometric blossom, distinct mustard seeds and oil droplet
 */
export function MustardBotanicalIcon({
  size = 40,
  className = '',
  color = '#073327',
  accentColor = '#c48b28',
  ...props
}: IconProps): React.ReactElement {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      <circle cx="24" cy="24" r="21" fill="hsl(38, 55%, 96%)" stroke={accentColor} strokeWidth="1" strokeOpacity="0.4" />
      {/* 4-Petaled geometric mustard blossom */}
      <circle cx="24" cy="16" r="3.2" stroke={accentColor} strokeWidth="1.4" fill="#FAF8F4" />
      <circle cx="24" cy="24" r="3.2" stroke={accentColor} strokeWidth="1.4" fill="#FAF8F4" />
      <circle cx="20" cy="20" r="3.2" stroke={accentColor} strokeWidth="1.4" fill="#FAF8F4" />
      <circle cx="28" cy="20" r="3.2" stroke={accentColor} strokeWidth="1.4" fill="#FAF8F4" />
      <circle cx="24" cy="20" r="2" fill={color} />
      {/* Distinct spherical black mustard seeds */}
      <circle cx="16" cy="33" r="2.2" fill={color} />
      <circle cx="22" cy="36" r="2.4" fill={color} />
      <circle cx="28" cy="34" r="2.2" fill={color} />
      <circle cx="34" cy="36" r="2" fill={color} />
      {/* Golden oil drop */}
      <path
        d="M24 27C24 27 22.2 29.2 22.2 30.5C22.2 31.5 23 32.3 24 32.3C25 32.3 25.8 31.5 25.8 30.5C25.8 29.2 24 27 24 27Z"
        fill={accentColor}
      />
    </svg>
  );
}

/**
 * Cold-Pressed Oils All-Collection Icon
 * Artisanal glass cruet with golden oil drop
 */
export function ColdPressedAllIcon({
  size = 40,
  className = '',
  color = '#073327',
  accentColor = '#c48b28',
  ...props
}: IconProps): React.ReactElement {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      <circle cx="24" cy="24" r="21" fill="hsl(38, 55%, 96%)" stroke={accentColor} strokeWidth="1" strokeOpacity="0.4" />
      {/* Bottle silhouette */}
      <path d="M22 13H26V17L31 23V34C31 35.7 29.7 37 28 37H20C18.3 37 17 35.7 17 34V23L22 17V13Z" stroke={color} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      {/* Cork cap */}
      <rect x="21" y="10" width="6" height="3" rx="1" fill={accentColor} stroke={color} strokeWidth="1.2" />
      {/* Internal oil surface line */}
      <path d="M19 28C22 27 26 29 29 28" stroke={accentColor} strokeWidth="1.3" strokeLinecap="round" />
      {/* Center drop accent */}
      <path
        d="M24 22C24 22 22 24.5 22 26C22 27.1 22.9 28 24 28C25.1 28 26 27.1 26 26C26 24.5 24 22 24 22Z"
        fill={accentColor}
      />
    </svg>
  );
}

/**
 * Traditional Wooden Chekku Press Icon
 * Wooden mortar and pestle cold-extraction machinery
 */
export function WoodChekkuIcon({
  size = 40,
  className = '',
  color = '#073327',
  accentColor = '#c48b28',
  ...props
}: IconProps): React.ReactElement {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      {/* Mortar basin */}
      <path
        d="M14 26C14 33 18.5 37 24 37C29.5 37 34 33 34 26H14Z"
        stroke={color}
        strokeWidth="1.6"
        fill="#f4f1e8"
        strokeLinejoin="round"
      />
      {/* Wooden Pestle */}
      <path
        d="M22 11H26L25 28H23L22 11Z"
        stroke={color}
        strokeWidth="1.5"
        fill="#e6dfcc"
        strokeLinejoin="round"
      />
      {/* Mortar Rim */}
      <ellipse cx="24" cy="26" rx="10" ry="2.5" stroke={color} strokeWidth="1.5" />
      {/* Base platform */}
      <path d="M11 39H37" stroke={color} strokeWidth="2" strokeLinecap="round" />
      {/* Oil outflow spout & stream */}
      <path d="M33 30L36 32" stroke={color} strokeWidth="1.4" strokeLinecap="round" />
      <path
        d="M37 34C37 34 36 35.5 36 36.5C36 37.3 36.7 38 37.5 38C38.3 38 39 37.3 39 36.5C39 35.5 37 34 37 34Z"
        fill={accentColor}
      />
    </svg>
  );
}

/**
 * Purity Seal Icon (Restrained Warm Gold with Botanical Leaves)
 */
export function PuritySealIcon({
  size = 40,
  className = '',
  color = '#073327',
  accentColor = '#c48b28',
  ...props
}: IconProps): React.ReactElement {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      <circle cx="24" cy="24" r="20" stroke={accentColor} strokeWidth="1.5" strokeDasharray="2 3" />
      <circle cx="24" cy="24" r="16" stroke={color} strokeWidth="1.4" fill="#faf8f4" />
      {/* Centered Check & Drop */}
      <path
        d="M24 16C24 16 20 20.5 20 23.5C20 25.7 21.8 27.5 24 27.5C26.2 27.5 28 25.7 28 23.5C28 20.5 24 16 24 16Z"
        fill={accentColor}
      />
      <path d="M19 31L22 33.5L29 28" stroke={color} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/**
 * Sun Drying Step Icon
 */
export function SunDryingIcon({
  size = 40,
  className = '',
  color = '#073327',
  accentColor = '#c48b28',
  ...props
}: IconProps): React.ReactElement {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      <circle cx="24" cy="18" r="6" stroke={accentColor} strokeWidth="1.6" fill="hsl(38, 70%, 92%)" />
      {/* Rays */}
      <path d="M24 8V10" stroke={accentColor} strokeWidth="1.5" strokeLinecap="round" />
      <path d="M24 26V28" stroke={accentColor} strokeWidth="1.5" strokeLinecap="round" />
      <path d="M14 18H16" stroke={accentColor} strokeWidth="1.5" strokeLinecap="round" />
      <path d="M32 18H34" stroke={accentColor} strokeWidth="1.5" strokeLinecap="round" />
      {/* Drying tray */}
      <path d="M12 34L24 38L36 34L24 30L12 34Z" stroke={color} strokeWidth="1.5" fill="#faf8f4" strokeLinejoin="round" />
    </svg>
  );
}

/**
 * Natural Cloth Filtration Icon
 */
export function ClothFiltrationIcon({
  size = 40,
  className = '',
  color = '#073327',
  accentColor = '#c48b28',
  ...props
}: IconProps): React.ReactElement {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      {/* Funnel cloth weave */}
      <path d="M15 16H33L26 27V34L22 34V27L15 16Z" stroke={color} strokeWidth="1.5" strokeLinejoin="round" />
      {/* Pure falling drop */}
      <path
        d="M24 38C24 38 22 40 22 41.5C22 42.6 22.9 43.5 24 43.5C25.1 43.5 26 42.6 26 41.5C26 40 24 38 24 38Z"
        fill={accentColor}
      />
    </svg>
  );
}

/**
 * Sri Krishna Swacch Aaharam Master Brandmark
 * Traditional circular medallion featuring the natural ghani / urn emblem,
 * cold-pressed drop, and forest green + gold palette.
 */
export function SriKrishnaBrandMark({
  size = 36,
  className = '',
  color = '#0E4D2A',
  accentColor = '#D49F2B',
  ...props
}: IconProps): React.ReactElement {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      {/* Outer rim */}
      <circle cx="24" cy="24" r="22.5" stroke={color} strokeWidth="2" fill="#FAF6ED" />
      <circle cx="24" cy="24" r="19.5" stroke={accentColor} strokeWidth="1" strokeDasharray="2 1.5" />

      {/* Traditional Ghani / Urn Silhouette */}
      <path d="M17 35 L31 35 L29 32 L19 32 Z" fill={accentColor} />
      <path
        d="M19 32 C17 27 16 23 19 18 C21 15 27 15 29 18 C32 23 31 27 29 32 Z"
        fill={color}
        stroke={accentColor}
        strokeWidth="0.8"
      />
      <ellipse cx="24" cy="17" rx="5" ry="1.5" fill={accentColor} />

      {/* Cold Pressed Golden Oil Nectar Drop */}
      <path
        d="M24 9 C24 9 20.5 13.5 20.5 15.5 C20.5 17.4 22 19 24 19 C26 19 27.5 17.4 27.5 15.5 C27.5 13.5 24 9 24 9 Z"
        fill={accentColor}
      />

      {/* Brand Monogram Arc "SKSA" */}
      <text
        x="24"
        y="41"
        fontFamily="system-ui, sans-serif"
        fontSize="5"
        fontWeight="800"
        fill={color}
        textAnchor="middle"
        letterSpacing="0.8"
      >
        SKSA
      </text>
    </svg>
  );
}

/** Legacy alias for backwards compatibility */
export const VishkaraaBrandMark = SriKrishnaBrandMark;

/**
 * Refined Wishlist Heart Icon
 */
export function WishlistHeartIcon({
  size = 20,
  filled = false,
  className = '',
  color = 'currentColor',
  ...props
}: {
  size?: number;
  filled?: boolean;
  className?: string;
  color?: string;
} & React.SVGProps<SVGSVGElement>): React.ReactElement {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={filled ? '#b83232' : 'none'}
      stroke={filled ? '#b83232' : color}
      strokeWidth={filled ? '1' : '1.75'}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
    </svg>
  );
}

