/** Layout A — crisp product tokens (Linear-precision, not muted-green). */
export const a04 = {
  page: 'bg-[#F7F7F8]',
  surface: 'bg-white',
  subtle: 'bg-[#FAFAFA]',
  hover: 'bg-[#FAFAFA]',
  rowHover: 'hover:bg-[#FAFAFA]',
  selected: 'bg-[#F4F4F5]',
  inset: 'bg-[#5E6AD2]',
  primary: 'text-[#18181B]',
  secondary: 'text-[#71717A]',
  tertiary: 'text-[#A1A1AA]',
  border: 'border-[#E4E4E7]',
  accent: '#5E6AD2',
  accentSoft: 'rgba(94,106,210,0.14)',
  charcoal: '#18181B',
  pathDone: '#18181B',
  pathFuture: '#E4E4E7',
  nodeDone: '#18181B',
  nodeFutureBorder: '#D4D4D8',
  /** Ambient ownership — ~3% charcoal, no hard box */
  mineCol: 'bg-[rgba(24,24,27,0.03)]',
  btnPrimary:
    'bg-[#5E6AD2] text-white hover:bg-[#4F5AC0] active:bg-[#4550B0] focus-visible:ring-2 focus-visible:ring-[#5E6AD2]/40',
  btnSecondary:
    'border border-[#E4E4E7] bg-white text-[#18181B] hover:bg-[#FAFAFA] focus-visible:ring-2 focus-visible:ring-[#5E6AD2]/35',
  link: 'text-[13px] font-medium text-[#71717A] transition-colors duration-150 hover:text-[#18181B]',
  sectionTitle: 'text-[15px] leading-6 font-semibold tracking-[-0.01em] text-[#18181B]',
  itemTitle: 'text-[14px] leading-5 font-medium tracking-[-0.01em] text-[#18181B]',
  meta: 'text-[12px] leading-[18px] font-normal text-[#71717A]',
  metaSm: 'text-[12px] leading-[17px] font-normal text-[#A1A1AA]',
  label: 'text-[11px] leading-4 font-medium tracking-[0.01em] text-[#A1A1AA]',
} as const

export const OWNERSHIP_STAGE_INDEX = 5

export const OWNERSHIP_COL = {
  left: `calc(${OWNERSHIP_STAGE_INDEX} * 100% / 7)`,
  width: 'calc(100% / 7)',
} as const
