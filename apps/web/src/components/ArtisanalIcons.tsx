import React from 'react';

/**
 * Artisanal & Skeuomorphic Iconography System for Sri Krishna Swacch Aaharam
 * 
 * Inspired by traditional cold-pressed natural foods, heritage oil milling,
 * and high-end botanical apothecary aesthetics:
 * - Handcrafted leather-bound ledgers
 * - Natural apothecary glass bottles with cork stoppers
 * - Wax-sealed parchment scrolls
 * - Vintage wooden cargo delivery trucks
 * - Burlap drawstring coin pouches
 * - Antique brass & bronze interlocking gears
 * - Heraldic crest shields
 * - Artisanal painter's wooden palettes
 * - Delicate watercolor olive & gold botanical foliage
 */

export interface ArtisanalIconProps extends React.SVGProps<SVGSVGElement> {
  size?: number;
  className?: string;
}

/**
 * 0A. Dashboard — Antique Brass Analytics Gauge & Metrics Chart
 * Features vintage brass circular bezel, rising data bar columns, precision tick marks,
 * and an upward-trending gold indicator needle
 */
export function ArtisanalDashboardIcon({ size = 48, className = '', ...props }: ArtisanalIconProps): React.ReactElement {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
      {...props}
    >
      <defs>
        <linearGradient id="dashBrassBezel" x1="8" y1="8" x2="56" y2="56" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F9E29C" />
          <stop offset="35%" stopColor="#D4A843" />
          <stop offset="70%" stopColor="#8C6514" />
          <stop offset="100%" stopColor="#5E3F05" />
        </linearGradient>
        <radialGradient id="dashDialFace" cx="32" cy="32" r="24" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1E3326" />
          <stop offset="75%" stopColor="#0B1A12" />
          <stop offset="100%" stopColor="#050C08" />
        </radialGradient>
        <linearGradient id="barGold1" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#F9E29C" />
          <stop offset="100%" stopColor="#B38118" />
        </linearGradient>
        <linearGradient id="barGold2" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#86EFAC" />
          <stop offset="100%" stopColor="#16A34A" />
        </linearGradient>
        <linearGradient id="barGold3" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FDE047" />
          <stop offset="100%" stopColor="#CA8A04" />
        </linearGradient>
      </defs>

      {/* Outer Drop Shadow */}
      <circle cx="32" cy="34" r="24" fill="rgba(0, 0, 0, 0.35)" />

      {/* Brass Bezel Outer Ring */}
      <circle cx="32" cy="32" r="24" fill="url(#dashBrassBezel)" stroke="#3D2603" strokeWidth="1.2" />

      {/* Inset Stepped Rim */}
      <circle cx="32" cy="32" r="21" fill="#15241B" stroke="#8C6514" strokeWidth="0.8" />

      {/* Dark Dial Face */}
      <circle cx="32" cy="32" r="19.5" fill="url(#dashDialFace)" />

      {/* Gauge Arc Scale & Tick Marks */}
      <path
        d="M17 38 A16 16 0 1 1 47 38"
        fill="none"
        stroke="#4E6E58"
        strokeWidth="1.2"
        strokeDasharray="2.5 3"
        strokeLinecap="round"
      />

      {/* Analytics Rising Bar Columns */}
      <rect x="20" y="32" width="5" height="12" rx="1.5" fill="url(#barGold1)" stroke="#5E3F05" strokeWidth="0.5" />
      <rect x="27" y="25" width="5" height="19" rx="1.5" fill="url(#barGold2)" stroke="#14532D" strokeWidth="0.5" />
      <rect x="34" y="20" width="5" height="24" rx="1.5" fill="url(#barGold3)" stroke="#713F12" strokeWidth="0.5" />
      <rect x="41" y="27" width="5" height="17" rx="1.5" fill="url(#barGold1)" stroke="#5E3F05" strokeWidth="0.5" />

      {/* Metric Upward Trend Line */}
      <path
        d="M22 30 L29 23 L36 18 L43 24"
        fill="none"
        stroke="#FDE047"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <polyline points="40,24 43,24 43,21" fill="none" stroke="#FDE047" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />

      {/* Center Pivot Hub */}
      <circle cx="32" cy="45" r="3.5" fill="url(#dashBrassBezel)" stroke="#3D2603" strokeWidth="0.7" />
      <circle cx="32" cy="45" r="1.5" fill="#15241B" />

      {/* Glass Reflection Highlight */}
      <path
        d="M16 26 C20 18 28 15 36 15 C42 15 46 17 48 20 C42 18 34 18 24 23 C19 25 17 28 16 26 Z"
        fill="#FFFFFF"
        fillOpacity="0.22"
      />
    </svg>
  );
}

/**
 * 0B. Catalog — Handcrafted Wooden Inventory Display Box / Crate
 * Features cedar wood slats, brass rivets, catalog plate, and artisanal product vessels
 */
export function ArtisanalCatalogIcon({ size = 48, className = '', ...props }: ArtisanalIconProps): React.ReactElement {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
      {...props}
    >
      <defs>
        <linearGradient id="crateWood" x1="10" y1="18" x2="54" y2="56" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#9C6B38" />
          <stop offset="50%" stopColor="#78481F" />
          <stop offset="100%" stopColor="#542F10" />
        </linearGradient>
        <linearGradient id="brassTag" x1="22" y1="36" x2="42" y2="46" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F9E29C" />
          <stop offset="50%" stopColor="#D4A843" />
          <stop offset="100%" stopColor="#8C6514" />
        </linearGradient>
        <linearGradient id="bottleGreen" x1="18" y1="12" x2="28" y2="34" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#4A7555" />
          <stop offset="100%" stopColor="#1B3E25" />
        </linearGradient>
        <linearGradient id="amberJar" x1="36" y1="16" x2="48" y2="34" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#B45309" />
        </linearGradient>
      </defs>

      {/* Crate Shadow */}
      <rect x="11" y="24" width="42" height="32" rx="4" fill="rgba(0,0,0,0.3)" />

      {/* Product 1: Green Glass Oil Bottle in Background */}
      <g>
        <rect x="20" y="10" width="6" height="4" rx="1" fill="#D2B48C" stroke="#78481F" strokeWidth="0.5" />
        <rect x="21" y="14" width="4" height="4" fill="#1B3E25" />
        <path d="M19 18 C17 20 16 23 16 27 V35 H28 V27 C28 23 27 20 25 18 Z" fill="url(#bottleGreen)" stroke="#0E2314" strokeWidth="0.8" />
        <rect x="18" y="24" width="8" height="7" rx="0.5" fill="#FAF6ED" stroke="#C5B293" strokeWidth="0.5" />
        <line x1="20" y1="27" x2="24" y2="27" stroke="#78481F" strokeWidth="0.6" />
      </g>

      {/* Product 2: Amber Harvest Jar in Background */}
      <g>
        <rect x="36" y="14" width="12" height="4" rx="1.5" fill="#8C6514" stroke="#5E3F05" strokeWidth="0.5" />
        <rect x="37" y="18" width="10" height="17" rx="2" fill="url(#amberJar)" stroke="#78350F" strokeWidth="0.8" />
        <circle cx="42" cy="26" r="3" fill="#FEF3C7" stroke="#D97706" strokeWidth="0.5" />
      </g>

      {/* Front Wooden Crate Slats */}
      <rect x="10" y="32" width="44" height="10" rx="2" fill="url(#crateWood)" stroke="#391C08" strokeWidth="1.2" />
      <rect x="10" y="44" width="44" height="11" rx="2" fill="url(#crateWood)" stroke="#391C08" strokeWidth="1.2" />

      {/* Vertical Corner Reinforcement Braces */}
      <rect x="10" y="31" width="5" height="25" rx="1.5" fill="#542F10" stroke="#391C08" strokeWidth="0.8" />
      <rect x="49" y="31" width="5" height="25" rx="1.5" fill="#542F10" stroke="#391C08" strokeWidth="0.8" />

      {/* Brass Rivets on Corners */}
      <circle cx="12.5" cy="35" r="1.2" fill="#D4A843" stroke="#391C08" strokeWidth="0.4" />
      <circle cx="12.5" cy="51" r="1.2" fill="#D4A843" stroke="#391C08" strokeWidth="0.4" />
      <circle cx="51.5" cy="35" r="1.2" fill="#D4A843" stroke="#391C08" strokeWidth="0.4" />
      <circle cx="51.5" cy="51" r="1.2" fill="#D4A843" stroke="#391C08" strokeWidth="0.4" />

      {/* Brass Catalog Plate in Center */}
      <rect x="23" y="38" width="18" height="9" rx="2" fill="url(#brassTag)" stroke="#5E3F05" strokeWidth="0.8" />
      <circle cx="25" cy="42.5" r="0.8" fill="#391C08" />
      <circle cx="39" cy="42.5" r="0.8" fill="#391C08" />
      <line x1="28" y1="41" x2="36" y2="41" stroke="#391C08" strokeWidth="0.8" strokeLinecap="round" />
      <line x1="29" y1="44" x2="35" y2="44" stroke="#391C08" strokeWidth="0.8" strokeLinecap="round" />
    </svg>
  );
}

/**
 * 1. Ledger — Leather-Bound Record Book
 * Features textured leather cover, gold embossed strap clasp, bookmark ribbon, and aged parchment edges
 */
export function ArtisanalLedgerIcon({ size = 48, className = '', ...props }: ArtisanalIconProps): React.ReactElement {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
      {...props}
    >
      <defs>
        <linearGradient id="leatherGrad" x1="12" y1="8" x2="52" y2="56" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#8B5A2B" />
          <stop offset="50%" stopColor="#6A3B18" />
          <stop offset="100%" stopColor="#4A250D" />
        </linearGradient>
        <linearGradient id="goldHasp" x1="42" y1="28" x2="56" y2="36" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F9E29C" />
          <stop offset="50%" stopColor="#D4A843" />
          <stop offset="100%" stopColor="#8C6514" />
        </linearGradient>
        <linearGradient id="pageEdges" x1="48" y1="14" x2="54" y2="50" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F4EBD9" />
          <stop offset="50%" stopColor="#DFD1B8" />
          <stop offset="100%" stopColor="#C5B293" />
        </linearGradient>
      </defs>

      {/* Book Drop Shadow */}
      <rect x="14" y="12" width="40" height="44" rx="5" fill="rgba(0,0,0,0.25)" />

      {/* Pages Edge Block */}
      <path d="M18 13 H50 Q53 13 53 16 V48 Q53 51 50 51 H18 Z" fill="url(#pageEdges)" />
      <line x1="52" y1="16" x2="52" y2="48" stroke="#A99577" strokeWidth="1" strokeDasharray="2 2" />

      {/* Main Leather Cover */}
      <rect x="12" y="10" width="38" height="44" rx="4" fill="url(#leatherGrad)" stroke="#391C08" strokeWidth="1.5" />

      {/* Woven / Embossed Cross-hatch Texture */}
      <g stroke="#9C6B38" strokeWidth="0.8" strokeOpacity="0.55">
        <line x1="17" y1="14" x2="45" y2="42" />
        <line x1="22" y1="14" x2="46" y2="38" />
        <line x1="27" y1="14" x2="47" y2="34" />
        <line x1="17" y1="22" x2="45" y2="50" />
        <line x1="17" y1="30" x2="39" y2="52" />

        <line x1="45" y1="14" x2="17" y2="42" />
        <line x1="40" y1="14" x2="17" y2="37" />
        <line x1="35" y1="14" x2="17" y2="32" />
        <line x1="47" y1="22" x2="19" y2="50" />
        <line x1="47" y1="30" x2="25" y2="52" />
      </g>

      {/* Spine Reinforcement */}
      <rect x="12" y="10" width="6" height="44" rx="2" fill="#3D1E0A" />
      <line x1="18" y1="10" x2="18" y2="54" stroke="#D4A843" strokeWidth="1" strokeOpacity="0.8" />

      {/* Bookmark Ribbon */}
      <path d="M26 10 V58 L30 54 L34 58 V10" fill="#B91C1C" />

      {/* Brass Corner Protectors */}
      <path d="M12 16 V10 H18 L12 16 Z" fill="url(#goldHasp)" />
      <path d="M12 48 V54 H18 L12 48 Z" fill="url(#goldHasp)" />
      <path d="M50 16 V10 H44 L50 16 Z" fill="url(#goldHasp)" />
      <path d="M50 48 V54 H44 L50 48 Z" fill="url(#goldHasp)" />

      {/* Brass Clasp & Strap */}
      <rect x="42" y="27" width="13" height="10" rx="3" fill="#4A250D" stroke="#D4A843" strokeWidth="1" />
      <circle cx="48" cy="32" r="3" fill="url(#goldHasp)" stroke="#6A450D" strokeWidth="0.8" />
      <circle cx="48" cy="32" r="1.2" fill="#2E1705" />
    </svg>
  );
}

/**
 * 2. Orders — Natural Apothecary Bottles
 * Features amber and sage glass bottles with real cork stoppers, kraft paper labels, and oil drops
 */
export function ArtisanalBottlesIcon({ size = 48, className = '', ...props }: ArtisanalIconProps): React.ReactElement {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
      {...props}
    >
      <defs>
        <linearGradient id="amberGlass" x1="24" y1="16" x2="40" y2="56" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#4A7555" />
          <stop offset="40%" stopColor="#2E543A" />
          <stop offset="100%" stopColor="#14301E" />
        </linearGradient>
        <linearGradient id="clearGlass" x1="12" y1="24" x2="24" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#D9822B" />
          <stop offset="60%" stopColor="#A35914" />
          <stop offset="100%" stopColor="#6E3707" />
        </linearGradient>
        <linearGradient id="corkGrad" x1="28" y1="10" x2="36" y2="18" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#D2B48C" />
          <stop offset="100%" stopColor="#9C7A4A" />
        </linearGradient>
      </defs>

      {/* Left Amber Bottle (Smaller) */}
      <g>
        {/* Cork */}
        <rect x="15" y="24" width="6" height="5" rx="1.5" fill="url(#corkGrad)" />
        {/* Neck */}
        <rect x="16" y="28" width="4" height="4" fill="#8C470D" />
        {/* Body */}
        <path d="M14 32 C12 34 11 37 11 41 V51 C11 53 12 54 14 54 H22 C24 54 25 53 25 51 V41 C25 37 24 34 22 32 Z" fill="url(#clearGlass)" />
        {/* Kraft Label */}
        <rect x="13" y="38" width="10" height="10" rx="1" fill="#F4EBD9" stroke="#A99577" strokeWidth="0.5" />
        <line x1="15" y1="41" x2="21" y2="41" stroke="#665239" strokeWidth="0.8" />
        <line x1="15" y1="44" x2="19" y2="44" stroke="#665239" strokeWidth="0.8" />
        {/* Glass Highlight */}
        <path d="M13 36 V48" stroke="#FFA74F" strokeWidth="0.8" strokeLinecap="round" strokeOpacity="0.6" />
      </g>

      {/* Center Master Bottle (Forest Green / Herb Oil) */}
      <g>
        {/* Cork */}
        <rect x="28" y="10" width="8" height="6" rx="1.5" fill="url(#corkGrad)" />
        {/* Glass Lip */}
        <rect x="27" y="15" width="10" height="2.5" rx="1" fill="#3D6847" />
        {/* Neck */}
        <rect x="29" y="17" width="6" height="6" fill="#2E543A" />
        {/* Shoulder & Body */}
        <path d="M26 23 C23 25 22 28 22 33 V52 C22 55 24 56 27 56 H37 C40 56 42 55 42 52 V33 C42 28 41 25 38 23 Z" fill="url(#amberGlass)" />
        {/* Label with "NATURAL" script */}
        <rect x="25" y="31" width="14" height="18" rx="1.5" fill="#FFFDF9" stroke="#C4A878" strokeWidth="0.8" />
        <line x1="27" y1="35" x2="37" y2="35" stroke="#0E4D2A" strokeWidth="1" />
        <line x1="28" y1="38" x2="36" y2="38" stroke="#8C6514" strokeWidth="0.7" />
        <circle cx="32" cy="43" r="2.5" fill="#D4A843" fillOpacity="0.3" stroke="#8C6514" strokeWidth="0.6" />
        {/* Bottle Gloss Reflex */}
        <path d="M24 28 V48" stroke="#A7F3D0" strokeWidth="1" strokeLinecap="round" strokeOpacity="0.4" />
      </g>

      {/* Right Dropper / Vial (Small) */}
      <g>
        <rect x="44" y="27" width="5" height="4" rx="1" fill="#7D7465" />
        <path d="M43 31 C42 33 41 35 41 38 V49 C41 51 42 52 44 52 H49 C51 52 52 51 52 49 V38 C52 35 51 33 50 31 Z" fill="#4B5563" />
        <rect x="43" y="37" width="7" height="9" fill="#E5E7EB" />
      </g>
    </svg>
  );
}

/**
 * 3. Invoices — Rolled Parchment Scrolls with Wax Seal
 * Features aged rolled scrolls tied with cord and stamped with authentic red wax seals
 */
export function ArtisanalScrollsIcon({ size = 48, className = '', ...props }: ArtisanalIconProps): React.ReactElement {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
      {...props}
    >
      <defs>
        <linearGradient id="parchment1" x1="16" y1="12" x2="48" y2="52" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFF9EE" />
          <stop offset="60%" stopColor="#F2E6CE" />
          <stop offset="100%" stopColor="#D9C29A" />
        </linearGradient>
        <linearGradient id="waxSeal" x1="32" y1="30" x2="42" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#E02424" />
          <stop offset="60%" stopColor="#9B1C1C" />
          <stop offset="100%" stopColor="#5D1212" />
        </linearGradient>
      </defs>

      {/* Rear Scroll (Tilted Left) */}
      <g transform="rotate(-18 24 32)">
        <rect x="18" y="10" width="12" height="42" rx="6" fill="#DECBB0" stroke="#B19B7C" strokeWidth="1" />
        <ellipse cx="24" cy="10" rx="6" ry="2" fill="#CBB493" />
        <line x1="20" y1="18" x2="28" y2="18" stroke="#9A8261" strokeWidth="1" />
        <line x1="20" y1="26" x2="28" y2="26" stroke="#9A8261" strokeWidth="1" />
      </g>

      {/* Rear Scroll 2 (Tilted Right) */}
      <g transform="rotate(18 40 32)">
        <rect x="34" y="10" width="12" height="42" rx="6" fill="#DECBB0" stroke="#B19B7C" strokeWidth="1" />
        <ellipse cx="40" cy="10" rx="6" ry="2" fill="#CBB493" />
      </g>

      {/* Center Main Parchment Scroll */}
      <rect x="25" y="8" width="14" height="48" rx="6" fill="url(#parchment1)" stroke="#B3976E" strokeWidth="1.2" />
      <ellipse cx="32" cy="8" rx="7" ry="2.5" fill="#EAD9BC" stroke="#B3976E" strokeWidth="1" />
      <ellipse cx="32" cy="56" rx="7" ry="2.5" fill="#C5AA80" stroke="#B3976E" strokeWidth="1" />

      {/* Tie String / Ribbon */}
      <rect x="24" y="31" width="16" height="5" fill="#4B2A0E" />
      <line x1="24" y1="31" x2="40" y2="31" stroke="#D4A843" strokeWidth="0.8" />
      <line x1="24" y1="36" x2="40" y2="36" stroke="#D4A843" strokeWidth="0.8" />

      {/* Red Wax Seal */}
      <circle cx="32" cy="33.5" r="5.5" fill="url(#waxSeal)" stroke="#5A1010" strokeWidth="0.8" />
      <circle cx="32" cy="33.5" r="3.5" fill="#A81D1D" stroke="#EF4444" strokeWidth="0.5" strokeDasharray="1 1" />
      {/* Emblem in seal */}
      <circle cx="32" cy="33.5" r="1.5" fill="#FCA5A5" />

      {/* Ribbons hanging down */}
      <path d="M30 38 L27 46 L30 44 L33 46 Z" fill="#9B1C1C" />
    </svg>
  );
}

/**
 * 4. Shipments — Vintage Cargo Delivery Truck
 * Warm wooden delivery body, classic cabin with round headlights and brass radiator grill
 */
export function ArtisanalTruckIcon({ size = 48, className = '', ...props }: ArtisanalIconProps): React.ReactElement {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
      {...props}
    >
      <defs>
        <linearGradient id="cabinWood" x1="12" y1="20" x2="40" y2="48" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#D9822B" />
          <stop offset="60%" stopColor="#A35914" />
          <stop offset="100%" stopColor="#6E3707" />
        </linearGradient>
        <linearGradient id="cargoCrate" x1="24" y1="14" x2="54" y2="44" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#C49A6C" />
          <stop offset="50%" stopColor="#A57A4C" />
          <stop offset="100%" stopColor="#785028" />
        </linearGradient>
      </defs>

      {/* Shadow */}
      <ellipse cx="33" cy="53" rx="24" ry="4" fill="rgba(0,0,0,0.22)" />

      {/* Cargo Wooden Box Container */}
      <rect x="25" y="15" width="28" height="26" rx="2" fill="url(#cargoCrate)" stroke="#4A2F13" strokeWidth="1.2" />
      {/* Wood Paneling Lines */}
      <line x1="25" y1="23" x2="53" y2="23" stroke="#5A3A19" strokeWidth="0.8" />
      <line x1="25" y1="31" x2="53" y2="31" stroke="#5A3A19" strokeWidth="0.8" />
      <line x1="39" y1="15" x2="39" y2="41" stroke="#5A3A19" strokeWidth="0.8" />

      {/* Truck Chassis / Mudguards */}
      <rect x="10" y="38" width="44" height="6" rx="2" fill="#2E2E2E" />

      {/* Cabin Hood & Front */}
      <path d="M12 40 V33 C12 30 14 27 18 26 H22 V40 Z" fill="url(#cabinWood)" stroke="#532B09" strokeWidth="1" />
      {/* Cabin Upper Cab / Windshield */}
      <path d="M18 26 L22 19 H26 V40 H22 Z" fill="#6E3707" stroke="#4A2505" strokeWidth="1" />
      <polygon points="19,25 22,20 25,20 25,25" fill="#BFDBFE" fillOpacity="0.85" stroke="#1E3A8A" strokeWidth="0.6" />

      {/* Brass Radiator Grill */}
      <rect x="10" y="32" width="3" height="8" rx="1" fill="#F59E0B" stroke="#B45309" strokeWidth="0.6" />

      {/* Headlight */}
      <circle cx="12" cy="30" r="2.2" fill="#FEF08A" stroke="#CA8A04" strokeWidth="0.8" />

      {/* Wheels */}
      {/* Front Wheel */}
      <circle cx="18" cy="46" r="6" fill="#1F2937" stroke="#111827" strokeWidth="1.2" />
      <circle cx="18" cy="46" r="3.2" fill="#D4A843" stroke="#78350F" strokeWidth="0.8" />
      <circle cx="18" cy="46" r="1.2" fill="#1F2937" />

      {/* Rear Wheel Dual */}
      <circle cx="44" cy="46" r="6" fill="#1F2937" stroke="#111827" strokeWidth="1.2" />
      <circle cx="44" cy="46" r="3.2" fill="#D4A843" stroke="#78350F" strokeWidth="0.8" />
      <circle cx="44" cy="46" r="1.2" fill="#1F2937" />
    </svg>
  );
}

/**
 * 5. Expenses — Antique Drawstring Burlap Coin Pouch
 * Features textured burlap sack tied with rope, spilling golden cold-pressed coins
 */
export function ArtisanalCoinPouchIcon({ size = 48, className = '', ...props }: ArtisanalIconProps): React.ReactElement {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
      {...props}
    >
      <defs>
        <linearGradient id="burlapGrad" x1="16" y1="18" x2="48" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#C49A6C" />
          <stop offset="60%" stopColor="#9C7244" />
          <stop offset="100%" stopColor="#6E4B25" />
        </linearGradient>
        <linearGradient id="goldCoin" x1="10" y1="44" x2="26" y2="56" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FDE68A" />
          <stop offset="50%" stopColor="#D97706" />
          <stop offset="100%" stopColor="#92400E" />
        </linearGradient>
      </defs>

      {/* Shadow */}
      <ellipse cx="34" cy="54" rx="18" ry="4" fill="rgba(0,0,0,0.22)" />

      {/* Bag Body */}
      <path
        d="M26 24 C18 26 14 34 14 43 C14 51 22 55 34 55 C46 55 53 51 53 43 C53 34 48 26 40 24 Z"
        fill="url(#burlapGrad)"
        stroke="#4E3113"
        strokeWidth="1.2"
      />

      {/* Burlap Cross Stitches Texture */}
      <path d="M22 36 L26 38 M30 35 L34 37 M38 36 L42 38" stroke="#E5D3B8" strokeWidth="0.8" strokeLinecap="round" strokeOpacity="0.6" />
      <path d="M24 45 L28 47 M32 44 L36 46 M40 45 L44 47" stroke="#E5D3B8" strokeWidth="0.8" strokeLinecap="round" strokeOpacity="0.6" />

      {/* Gathered Ruffled Top Neck */}
      <path d="M25 24 C22 20 20 14 26 13 C30 15 34 14 36 13 C42 14 41 20 38 24 Z" fill="#B08354" stroke="#4E3113" strokeWidth="1" />

      {/* Tied Cord */}
      <rect x="24" y="22" width="16" height="3" rx="1.5" fill="#451A03" />
      <circle cx="32" cy="23.5" r="2.5" fill="#D4A843" stroke="#78350F" strokeWidth="0.8" />
      {/* Hanging rope ends */}
      <path d="M30 25 C29 28 27 30 28 33" stroke="#451A03" strokeWidth="1.2" strokeLinecap="round" />
      <path d="M33 25 C34 28 36 30 35 33" stroke="#451A03" strokeWidth="1.2" strokeLinecap="round" />

      {/* Spilled Gold Coins */}
      <circle cx="16" cy="48" r="5" fill="url(#goldCoin)" stroke="#78350F" strokeWidth="0.8" />
      <circle cx="16" cy="48" r="3.2" stroke="#FEF3C7" strokeWidth="0.5" strokeDasharray="1 1" />

      <circle cx="21" cy="52" r="4.5" fill="url(#goldCoin)" stroke="#78350F" strokeWidth="0.8" />
      <circle cx="48" cy="51" r="4" fill="url(#goldCoin)" stroke="#78350F" strokeWidth="0.8" />
    </svg>
  );
}

/**
 * 6. Finance Reports — Antique Gold Coin Stack & Scales
 */
export function ArtisanalFinanceIcon({ size = 48, className = '', ...props }: ArtisanalIconProps): React.ReactElement {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
      {...props}
    >
      <defs>
        <linearGradient id="finCoin" x1="16" y1="20" x2="48" y2="52" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FDE68A" />
          <stop offset="50%" stopColor="#D97706" />
          <stop offset="100%" stopColor="#78350F" />
        </linearGradient>
      </defs>

      {/* Large Central Antique Medallion */}
      <circle cx="32" cy="28" r="16" fill="url(#finCoin)" stroke="#78350F" strokeWidth="1.5" />
      <circle cx="32" cy="28" r="13" stroke="#FEF3C7" strokeWidth="0.8" strokeDasharray="2 1.5" />
      
      {/* Ghani Urn / Tree of Wealth Silhouette */}
      <path d="M26 34 L38 34 L36 31 L28 31 Z" fill="#78350F" />
      <path d="M28 31 C26 27 25 24 28 21 C30 19 34 19 36 21 C39 24 38 27 36 31 Z" fill="#78350F" />
      <circle cx="32" cy="18" r="2" fill="#78350F" />

      {/* Coin Stack Below */}
      <g>
        {/* Coin 1 */}
        <ellipse cx="22" cy="46" rx="9" ry="3.5" fill="#D97706" stroke="#78350F" strokeWidth="1" />
        <rect x="13" y="46" width="18" height="3" fill="#B45309" stroke="#78350F" strokeWidth="0.8" />
        <ellipse cx="22" cy="49" rx="9" ry="3.5" fill="#FDE68A" stroke="#78350F" strokeWidth="1" />
      </g>
      <g>
        {/* Coin 2 */}
        <ellipse cx="42" cy="46" rx="9" ry="3.5" fill="#D97706" stroke="#78350F" strokeWidth="1" />
        <rect x="33" y="46" width="18" height="3" fill="#B45309" stroke="#78350F" strokeWidth="0.8" />
        <ellipse cx="42" cy="49" rx="9" ry="3.5" fill="#FDE68A" stroke="#78350F" strokeWidth="1" />
      </g>
    </svg>
  );
}

/**
 * 7. User Management — Handcrafted Wooden Figurines / Portraits
 */
export function ArtisanalFigurinesIcon({ size = 48, className = '', ...props }: ArtisanalIconProps): React.ReactElement {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
      {...props}
    >
      <defs>
        <linearGradient id="woodFigurine" x1="16" y1="12" x2="48" y2="52" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#C49A6C" />
          <stop offset="60%" stopColor="#9C7244" />
          <stop offset="100%" stopColor="#5C3B18" />
        </linearGradient>
      </defs>

      {/* Left Smaller Figurine */}
      <circle cx="21" cy="23" r="6" fill="#A57A4C" stroke="#4A2F13" strokeWidth="1" />
      <path d="M13 47 C13 37 17 32 21 32 C25 32 29 37 29 47 Z" fill="#A57A4C" stroke="#4A2F13" strokeWidth="1" />

      {/* Main Center Figurine */}
      <circle cx="34" cy="18" r="8" fill="url(#woodFigurine)" stroke="#4A2F13" strokeWidth="1.2" />
      {/* Wood grain line */}
      <path d="M31 14 C35 15 36 21 33 22" stroke="#E5D3B8" strokeWidth="0.8" strokeLinecap="round" strokeOpacity="0.5" />
      <path d="M23 48 C23 35 28 29 34 29 C40 29 45 35 45 48 Z" fill="url(#woodFigurine)" stroke="#4A2F13" strokeWidth="1.2" />

      {/* Right Figurine / Assistant */}
      <circle cx="47" cy="24" r="5.5" fill="#8C6239" stroke="#3D240D" strokeWidth="1" />
      <path d="M40 48 C40 39 43 33 47 33 C51 33 54 39 54 48 Z" fill="#8C6239" stroke="#3D240D" strokeWidth="1" />
    </svg>
  );
}

/**
 * 8. Storefront Content — Hand-Carved Artist's Palette & Oil Wells
 */
export function ArtisanalPaletteIcon({ size = 48, className = '', ...props }: ArtisanalIconProps): React.ReactElement {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
      {...props}
    >
      <defs>
        <linearGradient id="paletteWood" x1="12" y1="12" x2="52" y2="52" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#B68555" />
          <stop offset="60%" stopColor="#8C5C2E" />
          <stop offset="100%" stopColor="#5C3B18" />
        </linearGradient>
      </defs>

      {/* Palette Body */}
      <path
        d="M28 10 C42 10 54 18 54 31 C54 41 46 45 42 45 C38 45 36 49 38 52 C39 53 38 54 36 54 C22 54 10 44 10 30 C10 18 18 10 28 10 Z"
        fill="url(#paletteWood)"
        stroke="#3F250C"
        strokeWidth="1.5"
      />

      {/* Thumb Hole */}
      <ellipse cx="44" cy="38" rx="4" ry="5.5" fill="#1C1813" stroke="#3F250C" strokeWidth="1" />

      {/* Natural Pigment Wells (Oil Droplets) */}
      {/* 1. Golden Honey Oil */}
      <circle cx="21" cy="18" r="4" fill="#F59E0B" stroke="#B45309" strokeWidth="0.8" />
      <circle cx="20" cy="17" r="1.2" fill="#FEF3C7" />

      {/* 2. Forest Green (Cold Pressed Neem/Herbal) */}
      <circle cx="32" cy="16" r="3.8" fill="#15803D" stroke="#14532D" strokeWidth="0.8" />
      <circle cx="31" cy="15" r="1.2" fill="#BBF7D0" />

      {/* 3. Deep Sesame / Amber */}
      <circle cx="43" cy="20" r="3.8" fill="#D97706" stroke="#92400E" strokeWidth="0.8" />
      <circle cx="42" cy="19" r="1.2" fill="#FDE68A" />

      {/* 4. Rich Terracotta / Wood Earth */}
      <circle cx="49" cy="29" r="3.5" fill="#B91C1C" stroke="#7F1D1D" strokeWidth="0.8" />

      {/* 5. Coconut Ivory White */}
      <circle cx="18" cy="28" r="3.5" fill="#FDFBF7" stroke="#D1D5DB" strokeWidth="0.8" />

      {/* 6. Mustard Yellow */}
      <circle cx="20" cy="38" r="3.2" fill="#EAB308" stroke="#A16207" strokeWidth="0.8" />
    </svg>
  );
}

/**
 * 9. Permissions — Heraldic Bronze & Gold Shield
 */
export function ArtisanalShieldIcon({ size = 48, className = '', ...props }: ArtisanalIconProps): React.ReactElement {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
      {...props}
    >
      <defs>
        <linearGradient id="shieldBronze" x1="16" y1="10" x2="48" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#D4A843" />
          <stop offset="40%" stopColor="#9C7228" />
          <stop offset="100%" stopColor="#5E3E0B" />
        </linearGradient>
      </defs>

      {/* Heraldic Shield Contour */}
      <path
        d="M32 10 L48 16 V32 C48 43 41 51 32 55 C23 51 16 43 16 32 V16 L32 10 Z"
        fill="url(#shieldBronze)"
        stroke="#452C06"
        strokeWidth="1.5"
      />

      {/* Inner Rim */}
      <path
        d="M32 14 L44 19 V31 C44 40 38 47 32 50 C26 47 20 40 20 31 V19 L32 14 Z"
        stroke="#FDE68A"
        strokeWidth="1"
        strokeOpacity="0.8"
      />

      {/* Center Royal Cold-Pressed Ghani Emblem */}
      <path d="M28 35 H36 L35 32 H29 Z" fill="#FDE68A" />
      <path d="M29 32 C28 28 27 25 29 22 C30 20 34 20 35 22 C37 25 36 28 35 32 Z" fill="#FDE68A" />
      <circle cx="32" cy="18" r="1.5" fill="#FDE68A" />
    </svg>
  );
}

/**
 * 10. Settings — Interlocking Antique Brass & Bronze Gears
 */
export function ArtisanalGearsIcon({ size = 48, className = '', ...props }: ArtisanalIconProps): React.ReactElement {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
      {...props}
    >
      <defs>
        <linearGradient id="gearBrass1" x1="16" y1="12" x2="48" y2="44" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F9E29C" />
          <stop offset="50%" stopColor="#D4A843" />
          <stop offset="100%" stopColor="#784E0F" />
        </linearGradient>
        <linearGradient id="gearBronze2" x1="30" y1="26" x2="56" y2="52" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#D99B52" />
          <stop offset="60%" stopColor="#A86824" />
          <stop offset="100%" stopColor="#693B0A" />
        </linearGradient>
      </defs>

      {/* Large Gear (Top-Left) */}
      <g>
        <circle cx="28" cy="26" r="14" fill="url(#gearBrass1)" stroke="#5A3A0B" strokeWidth="1.2" />
        {/* Teeth */}
        <rect x="26" y="9" width="4" height="4" rx="1" fill="#D4A843" stroke="#5A3A0B" strokeWidth="0.8" />
        <rect x="26" y="39" width="4" height="4" rx="1" fill="#D4A843" stroke="#5A3A0B" strokeWidth="0.8" />
        <rect x="11" y="24" width="4" height="4" rx="1" fill="#D4A843" stroke="#5A3A0B" strokeWidth="0.8" />
        <rect x="41" y="24" width="4" height="4" rx="1" fill="#D4A843" stroke="#5A3A0B" strokeWidth="0.8" />
        <rect x="16" y="14" width="4" height="4" rx="1" transform="rotate(45 18 16)" fill="#D4A843" stroke="#5A3A0B" strokeWidth="0.8" />
        <rect x="36" y="34" width="4" height="4" rx="1" transform="rotate(45 38 36)" fill="#D4A843" stroke="#5A3A0B" strokeWidth="0.8" />
        <rect x="36" y="14" width="4" height="4" rx="1" transform="rotate(-45 38 16)" fill="#D4A843" stroke="#5A3A0B" strokeWidth="0.8" />
        <rect x="16" y="34" width="4" height="4" rx="1" transform="rotate(-45 18 36)" fill="#D4A843" stroke="#5A3A0B" strokeWidth="0.8" />

        {/* Center Axle & Spokes */}
        <circle cx="28" cy="26" r="5" fill="#422906" stroke="#D4A843" strokeWidth="1" />
        <circle cx="28" cy="26" r="2" fill="#FDE68A" />
      </g>

      {/* Small Interlocking Gear (Bottom-Right) */}
      <g>
        <circle cx="44" cy="42" r="10" fill="url(#gearBronze2)" stroke="#4A2603" strokeWidth="1" />
        {/* Teeth */}
        <rect x="42.5" y="30" width="3" height="3" rx="0.8" fill="#A86824" stroke="#4A2603" strokeWidth="0.6" />
        <rect x="42.5" y="51" width="3" height="3" rx="0.8" fill="#A86824" stroke="#4A2603" strokeWidth="0.6" />
        <rect x="32" y="40.5" width="3" height="3" rx="0.8" fill="#A86824" stroke="#4A2603" strokeWidth="0.6" />
        <rect x="53" y="40.5" width="3" height="3" rx="0.8" fill="#A86824" stroke="#4A2603" strokeWidth="0.6" />

        {/* Center Axle */}
        <circle cx="44" cy="42" r="3.5" fill="#3D1D02" stroke="#F9E29C" strokeWidth="0.8" />
        <circle cx="44" cy="42" r="1.5" fill="#F9E29C" />
      </g>
    </svg>
  );
}

/**
 * 11. Delicate Botanical Olive & Gold Leaf Corner Foliage
 * As featured in the user's reference image for card corners and parchment backgrounds
 */
export function ArtisanalFoliageCorner({
  size = 56,
  className = '',
  color = '#7A8C5B',
  goldColor = '#C48B28',
  ...props
}: ArtisanalIconProps & { color?: string; goldColor?: string }): React.ReactElement {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
      {...props}
    >
      {/* Branch Stem */}
      <path
        d="M62 4 C50 12 36 28 22 56"
        stroke={goldColor}
        strokeWidth="1.2"
        strokeLinecap="round"
        strokeOpacity="0.75"
      />

      {/* Leaves Group */}
      {/* Leaf 1 (Gold) */}
      <path
        d="M56 12 C48 10 44 16 46 20 C48 24 54 22 56 12 Z"
        fill={goldColor}
        fillOpacity="0.45"
        stroke={goldColor}
        strokeWidth="0.8"
      />
      {/* Leaf 2 (Olive green) */}
      <path
        d="M48 22 C40 22 38 30 42 34 C46 36 50 32 48 22 Z"
        fill={color}
        fillOpacity="0.4"
        stroke={color}
        strokeWidth="0.8"
      />
      {/* Leaf 3 (Gold) */}
      <path
        d="M38 30 C30 28 28 35 31 39 C34 42 39 39 38 30 Z"
        fill={goldColor}
        fillOpacity="0.45"
        stroke={goldColor}
        strokeWidth="0.8"
      />
      {/* Leaf 4 (Olive green) */}
      <path
        d="M30 40 C22 41 22 48 26 51 C30 53 33 48 30 40 Z"
        fill={color}
        fillOpacity="0.4"
        stroke={color}
        strokeWidth="0.8"
      />
      {/* Small Berry / Drop */}
      <circle cx="51" cy="18" r="1.5" fill={goldColor} />
      <circle cx="43" cy="28" r="1.5" fill={goldColor} />
    </svg>
  );
}

/**
 * 12. Dark Botanical Leaf Watermark
 * Subtle leaf veins watermark overlay as seen in the dark sidebar of the user's reference image
 */
export function ArtisanalSidebarLeafWatermark({
  className = '',
  ...props
}: React.SVGProps<SVGSVGElement>): React.ReactElement {
  return (
    <svg
      viewBox="0 0 200 400"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
      preserveAspectRatio="none"
      {...props}
    >
      <g stroke="#3D5243" strokeOpacity="0.32" strokeWidth="1.2">
        {/* Large leaf main vein */}
        <path d="M180 50 C120 120 80 220 140 380" strokeWidth="1.8" />
        {/* Side veins */}
        <path d="M165 90 C130 95 105 115 90 140" />
        <path d="M145 150 C110 160 85 185 75 220" />
        <path d="M130 210 C95 225 75 260 65 300" />
        <path d="M125 280 C100 300 85 340 80 370" />

        <path d="M175 110 C185 130 195 160 200 190" />
        <path d="M150 180 C165 205 180 240 190 270" />
        <path d="M135 250 C150 280 165 320 175 350" />
      </g>
    </svg>
  );
}

/**
 * 13. Artisanal Tile Icon Wrapper
 * Renders any icon inside a dark slate tile with an antique gold beveled border,
 * matching the 3x3 icon grid in the right panel of the user's reference image.
 */
export function ArtisanalTileIcon({
  children,
  size = 40,
  tilePadding = 5,
  isActive = false,
  className = '',
}: {
  children: React.ReactNode;
  size?: number;
  tilePadding?: number;
  isActive?: boolean;
  className?: string;
}): React.ReactElement {
  return (
    <div
      className={`artisanal-tile-icon ${isActive ? 'artisanal-tile-icon--active' : ''} ${className}`.trim()}
      style={{
        width: `${size}px`,
        height: `${size}px`,
        borderRadius: size > 48 ? '14px' : '10px',
        background: 'linear-gradient(145deg, #242c26 0%, #151b17 100%)',
        border: isActive ? '1.5px solid #E5B246' : '1.5px solid rgba(196, 139, 40, 0.45)',
        boxShadow: isActive
          ? '0 0 12px rgba(229, 178, 70, 0.35), inset 0 1px 1px rgba(255, 255, 255, 0.2)'
          : '0 4px 10px rgba(0, 0, 0, 0.35), inset 0 1px 1px rgba(255, 255, 255, 0.12)',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: `${tilePadding}px`,
        flexShrink: 0,
        boxSizing: 'border-box',
        transition: 'all 0.2s ease',
      }}
    >
      {children}
    </div>
  );
}
