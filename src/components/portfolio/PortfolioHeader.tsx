import { usePortfolio } from '@/state/portfolio-context'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'

export function PortfolioHeader() {
  const { filteredProjects, query, setQuery, region, setRegion, health, setHealth } = usePortfolio()

  return (
    <header className="shrink-0 px-6 pt-4 pb-3">
      <div className="flex flex-wrap items-end gap-x-6 gap-y-3">
        <div className="min-w-0">
          <div className="text-[11px] tracking-wide text-muted-foreground">商务中央 · 协议签署负责人</div>
          <h1 className="text-[18px] font-semibold tracking-tight text-foreground">项目组合</h1>
        </div>

        <div className="text-[12px] text-muted-foreground">
          {filteredProjects.length} 个进行中项目 · 我的环节：协议签署
        </div>

        <div className="ml-auto flex flex-wrap items-center gap-2">
          <Select value={region} onChange={(e) => setRegion(e.target.value)} aria-label="区域筛选">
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
          >
            <option value="全部">全部健康度</option>
            <option value="正常">正常</option>
            <option value="需要关注">需要关注</option>
            <option value="存在风险">存在风险</option>
          </Select>
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="搜索项目 / 负责人…"
            className="w-[200px] bg-transparent"
            aria-label="项目搜索"
          />
          <Button type="button" size="sm">
            新建项目
          </Button>
        </div>
      </div>
    </header>
  )
}
