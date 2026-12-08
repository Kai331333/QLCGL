/**
 * Concept 04–only neutral grayscale baseline.
 * Differentiation comes from information models, not color themes.
 */
export const c04 = {
  pageTitle: 'text-[20px] leading-7 font-semibold tracking-tight text-[#303741]',
  sectionTitle: 'text-[15px] leading-6 font-semibold tracking-tight text-[#303741]',
  itemTitle: 'text-[14px] leading-5 font-medium text-[#303741]',
  taskTitle: 'text-[14px] leading-5 font-medium text-[#303741]',
  body: 'text-[13px] leading-5 font-normal text-[#66717D]',
  meta: 'text-[12px] leading-[18px] font-normal text-[#66717D]',
  metaSm: 'text-[12px] leading-[17px] font-normal text-[#9099A3]',
  label: 'text-[11px] leading-4 font-normal text-[#9099A3]',
  link: 'text-[12px] leading-[18px] font-normal text-[#66717D] underline-offset-2 hover:text-[#303741] hover:underline',

  pagePad: 'px-8 pt-4 pb-5',
  headerToContent: 'mt-2.5',
  moduleGap: 'gap-3',
  cardPad: 'p-4',
  cardRadius: 'rounded-md',
  cardBorder: 'border border-[#E6E9EC]',
  divider: 'border-[#E6E9EC]',
  railBg: 'bg-[#FAFAFB]',
  softSurface: 'bg-[#F8F9FA]',
  selectedBg: 'bg-[#F8F9FA]',
  mineColumn: 'bg-[#F8F9FA]',

  controlH: 'h-9',
  controlGap: 'gap-2',
  controlBorder: 'border-[#E6E9EC]',
  controlRadius: 'rounded-md',

  pathDone: 'bg-[#66717D]',
  pathFuture: 'bg-[#E6E9EC]',
  nodeDone: 'border-[#66717D] bg-[#66717D]',
  nodeCurrent: 'border-[#303741] bg-[#303741] ring-2 ring-[#303741]/10',
  nodeTodo: 'border-[#D7DCE2] bg-white',
  nodeBlocked: 'rounded-[2px] border-[#303741] bg-white',

  barDone: 'bg-[#9099A3]',
  barCurrent: 'bg-[#303741]',
  barFuture: 'bg-[#E6E9EC]',
  barBlocked: 'border border-dashed border-[#303741] bg-white',
} as const
