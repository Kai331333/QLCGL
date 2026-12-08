import { usePortfolio } from '@/state/portfolio-context'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { useCommand04Ui } from './Command04UiContext'
import { c04 } from './tokens'
import { cn } from '@/lib/utils'

/** Concept 04 header — Layout A gets compact 18px toolbar treatment. */
export function Concept04Header() {
  const { query, setQuery, region, setRegion, health, setHealth } = usePortfolio()
  const { layout } = useCommand04Ui()
  const isA = layout === 'A'

  if (isA) {
    return (
      <header className="shrink-0 border-b border-[#E3E7EA] px-8">
        <div className="flex h-14 items-center gap-x-4">
          <h1 className="text-[18px] leading-[26px] font-semibold tracking-tight text-[#303741]">
            工作总览
          </h1>
          <div className="ml-auto flex flex-wrap items-center gap-2">
            <Select
              value={region}
              onChange={(e) => setRegion(e.target.value)}
              aria-label="区域筛选"
              className="h-9 min-w-[112px] rounded-lg border-[#E3E7EA] bg-white px-2.5 text-[13px] text-[#303741]"
            >
              <option value="全部">全部区域</option>
              <option value="全国">全国</option>
              <option value="华北">华北</option>
              <option value="华东">华东</option>
              <option value="华南">华南</option>
            </Select>
            <Select
              value={health}
              onChange={(e) => setHealth(e.target.value as typeof health)}
              aria-label="健康度筛选"
              className="h-9 min-w-[112px] rounded-lg border-[#E3E7EA] bg-white px-2.5 text-[13px] text-[#303741]"
            >
              <option value="全部">全部健康度</option>
              <option value="正常">正常</option>
              <option value="需要关注">需要关注</option>
              <option value="存在风险">存在风险</option>
            </Select>
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="搜索项目…"
              className="h-9 w-[168px] rounded-lg border-[#E3E7EA] bg-white text-[13px] text-[#303741] placeholder:text-[#8A95A0]"
              aria-label="项目搜索"
            />
          </div>
        </div>
      </header>
    )
  }

  // Layouts B/C/D — unchanged prior header treatment
  return (
    <header className={cn('shrink-0 border-b', c04.divider, 'px-8')}>
      <div className="flex h-14 items-center gap-x-4">
        <h1 className={c04.pageTitle}>工作总览</h1>
        <div className={cn('ml-auto flex flex-wrap items-center', c04.controlGap)}>
          <Select
            value={region}
            onChange={(e) => setRegion(e.target.value)}
            aria-label="区域筛选"
            className={cn(
              c04.controlH,
              c04.controlRadius,
              c04.controlBorder,
              'min-w-[112px] bg-white px-2.5 text-[13px] text-[#303741]',
            )}
          >
            <option value="全部">全部区域</option>
            <option value="全国">全国</option>
            <option value="华北">华北</option>
            <option value="华东">华东</option>
            <option value="华南">华南</option>
          </Select>
          <Select
            value={health}
            onChange={(e) => setHealth(e.target.value as typeof health)}
            aria-label="健康度筛选"
            className={cn(
              c04.controlH,
              c04.controlRadius,
              c04.controlBorder,
              'min-w-[112px] bg-white px-2.5 text-[13px] text-[#303741]',
            )}
          >
            <option value="全部">全部健康度</option>
            <option value="正常">正常</option>
            <option value="需要关注">需要关注</option>
            <option value="存在风险">存在风险</option>
          </Select>
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="搜索项目…"
            className={cn(
              c04.controlH,
              c04.controlRadius,
              c04.controlBorder,
              'w-[168px] bg-white text-[13px] text-[#303741] placeholder:text-[#9099A3]',
            )}
            aria-label="项目搜索"
          />
        </div>
      </div>
    </header>
  )
}
