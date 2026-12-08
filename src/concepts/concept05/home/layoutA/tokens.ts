/**
 * Layout A tokens — fused with DM Digital Platform brand.
 * Navy (#002D54) = structure / progress / titles
 * Magenta (#E20044) = primary actions / current focus
 */
export const dm = {
  navy: '#002D54',
  navyHover: '#003A6B',
  navySoft: '#E8EEF4',
  navyMuted: 'rgba(0,45,84,0.12)',
  magenta: '#E20044',
  magentaHover: '#C4003A',
  magentaSoft: '#FDE8EF',
  page: '#F8F9FA',
  headerBg: '#F4F7F9',
  surface: '#FFFFFF',
  border: '#E3E7EA',
  text: '#1F2A37',
  textSecondary: '#66717D',
  textMuted: '#9099A3',
} as const

/** Layout A — DM-aligned product tokens. */
export const a04 = {
  page: 'bg-[#F8F9FA]',
  surface: 'bg-white',
  subtle: 'bg-[#F4F7F9]',
  hover: 'bg-[#F4F7F9]',
  rowHover: 'hover:bg-[#F4F7F9]',
  selected: 'bg-[#E8EEF4]',
  inset: 'bg-[#002D54]',
  primary: 'text-[#002D54]',
  secondary: 'text-[#66717D]',
  tertiary: 'text-[#9099A3]',
  border: 'border-[#E3E7EA]',
  accent: dm.navy,
  accentSoft: dm.navyMuted,
  charcoal: dm.navy,
  pathDone: dm.navy,
  pathFuture: '#E3E7EA',
  nodeDone: dm.navy,
  nodeFutureBorder: '#D7DCE2',
  /** Ambient ownership — soft navy wash */
  mineCol: 'bg-[rgba(0,45,84,0.04)]',
  btnPrimary:
    'bg-[#E20044] text-white hover:bg-[#C4003A] active:bg-[#A80032] focus-visible:ring-2 focus-visible:ring-[#E20044]/35',
  btnSecondary:
    'border border-[#E3E7EA] bg-white text-[#002D54] hover:bg-[#F4F7F9] focus-visible:ring-2 focus-visible:ring-[#002D54]/25',
  link: 'text-[13px] font-medium text-[#66717D] transition-colors duration-150 hover:text-[#002D54]',
  sectionTitle: 'text-[15px] leading-6 font-semibold tracking-[-0.01em] text-[#002D54]',
  itemTitle: 'text-[14px] leading-5 font-medium tracking-[-0.01em] text-[#1F2A37]',
  meta: 'text-[12px] leading-[18px] font-normal text-[#66717D]',
  metaSm: 'text-[12px] leading-[17px] font-normal text-[#9099A3]',
  label: 'text-[11px] leading-4 font-medium tracking-[0.01em] text-[#9099A3]',
} as const

/** @deprecated Prefer ownershipColStyle(index) — was hardcoded to 协议签署 (5). */
export const OWNERSHIP_STAGE_INDEX = 5

export const OWNERSHIP_COL = {
  left: `calc(${OWNERSHIP_STAGE_INDEX} * 100% / 7)`,
  width: 'calc(100% / 7)',
} as const

/** Ambient “my stages” column band for a 7-col lifecycle rail. */
export function ownershipColStyle(stageIndex: number): { left: string; width: string } {
  return {
    left: `calc(${stageIndex} * 100% / 7)`,
    width: 'calc(100% / 7)',
  }
}
