import { PlatformShell } from '@/components/layout/PlatformShell'

/** DM 平台首页，版式对齐现有准入罗盘截图。 */
export function PlatformHomePage() {
  return (
    <PlatformShell>
      <div className="min-h-0 flex-1 overflow-auto bg-[#F7F8FA] px-4 py-3">
        <div className="mb-3 flex items-center justify-between">
          <span className="rounded-t-md bg-[#2F6FED] px-5 py-1.5 text-[13px] text-white">首页</span>
          <button type="button" className="inline-flex items-center gap-1 text-[13px] text-[#5C6B7A]">
            <RefreshIcon />
            更多操作
            <span className="text-[10px]">▼</span>
          </button>
        </div>

        <div className="grid min-w-0 grid-cols-1 gap-3 xl:grid-cols-[minmax(0,1fr)_248px]">
          <div className="flex min-w-0 flex-col gap-3">
            <div className="grid grid-cols-1 gap-3 lg:grid-cols-[minmax(0,1.4fr)_minmax(220px,0.8fr)]">
              <TodoCard />
              <ReportBanner />
            </div>
            <RiskCard />
            <FlowCard />
          </div>
          <div className="flex flex-col gap-3">
            <SideCard title="工作手册" />
            <SideCard title="文档资料" />
          </div>
        </div>
      </div>
    </PlatformShell>
  )
}

function SectionTicks() {
  return (
    <span className="inline-flex gap-0.5" aria-hidden>
      <i className="h-3 w-1 bg-[#7ED321]" />
      <i className="h-3 w-1 bg-[#B7EB8F]" />
      <i className="h-3 w-1 bg-[#E8F8D8]" />
    </span>
  )
}

function TodoCard() {
  return (
    <section className="rounded-md border border-[#EEF1F4] bg-white px-4 py-3">
      <div className="flex items-center gap-2 text-[14px] font-medium text-[#314155]">
        <SectionTicks />
        我的待办
      </div>
      <div className="mt-4 grid grid-cols-3 items-end gap-2">
        <div className="text-[40px] leading-none font-semibold text-[#3D7EFF]">4</div>
        <div>
          <div className="text-[12px] text-[#8A97A6]">新增</div>
          <div className="mt-1 flex items-end gap-2 text-[28px] leading-none font-medium text-[#F25C5C]">
            0
            <MiniBars />
          </div>
        </div>
        <div>
          <div className="flex items-center justify-between text-[12px] text-[#8A97A6]">
            <span>本周待办状态</span>
            <span className="text-[#5C6B7A]">0%</span>
          </div>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-[#E8EEF5]">
            <div className="h-full w-0 bg-[#69B1FF]" />
          </div>
        </div>
      </div>
    </section>
  )
}

function ReportBanner() {
  return (
    <section className="relative min-h-[132px] overflow-hidden rounded-md bg-gradient-to-br from-[#1E6FE5] to-[#49A6FF] text-white">
      <div className="absolute top-3 left-4 flex items-center gap-2 text-[14px] font-medium">
        <SectionTicks />
        业务报表
      </div>
      <div className="absolute right-4 bottom-8 left-4 h-14 rounded bg-white/15">
        <div className="flex h-full items-end gap-1 px-3 pb-2">
          {[40, 70, 55, 88, 46, 76, 62].map((h) => (
            <span key={h} className="w-3 bg-white/80" style={{ height: `${h}%` }} />
          ))}
        </div>
      </div>
      <button type="button" className="absolute bottom-3 left-4 text-[12px] text-white/90">
        进入报表
      </button>
    </section>
  )
}

function RiskCard() {
  return (
    <section className="rounded-md border border-[#EEF1F4] bg-white px-4 py-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-[14px] font-medium text-[#314155]">
          <SectionTicks />
          风险管理
        </div>
        <button type="button" className="text-[12px] text-[#4C8DFF]">
          查看更多 &gt;
        </button>
      </div>
      <div className="mt-3 grid grid-cols-1 gap-3 lg:grid-cols-3">
        <ChartPanel title="风险预警月底涉及金额（万元）" labels={['月底销售波动', '异常率', '行销准确率']} />
        <ChartPanel title="风险预警月底涉及商业家数" labels={['库存控货', '库存预警']} />
        <div className="rounded-md bg-[#F3F8FF] px-3 py-3">
          <div className="text-[13px] font-medium text-[#314155]">Top 3 商业</div>
          <div className="text-[12px] text-[#8A97A6]">终端销售波动</div>
          <div className="grid h-28 place-items-center text-[13px] text-[#8A97A6]">暂无数据</div>
        </div>
      </div>
    </section>
  )
}

function ChartPanel({ title, labels }: { title: string; labels: string[] }) {
  return (
    <div>
      <div className="text-[12px] text-[#5C6B7A]">{title}</div>
      <div className="mt-1 flex gap-3 text-[11px] text-[#8A97A6]">
        <span className="inline-flex items-center gap-1">
          <i className="h-2 w-2 bg-[#7EB6FF]" /> 上月
        </span>
        <span className="inline-flex items-center gap-1">
          <i className="h-2 w-2 bg-[#BFD8FF]" /> 本月
        </span>
      </div>
      <div className="mt-2 h-28 border-b border-l border-[#E6EBF1]">
        <div className="flex h-full items-end justify-around px-2 text-[10px] text-[#A0AEC0]">
          {labels.map((label) => (
            <span key={label} className="max-w-16 text-center leading-4">
              {label}
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}

function FlowCard() {
  return (
    <section className="rounded-md border border-[#EEF1F4] bg-white px-4 py-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-[14px] font-medium text-[#314155]">
          <SectionTicks />
          业务流程
        </div>
        <button type="button" className="rounded border border-[#E6EBF1] px-2 py-1 text-[12px] text-[#5C6B7A]">
          修改经销商流程 ▾
        </button>
      </div>
      <div className="mt-2 flex min-h-[200px] items-center gap-8">
        <div className="flex w-[150px] shrink-0 flex-col items-center gap-3">
          <div className="h-[92px] w-[92px] rounded-full bg-[#8ED64A]" />
          <div className="text-[12px] text-[#7CB342]">转移生效名单</div>
        </div>
        <div className="space-y-1 text-[13px] leading-6 text-[#3D7EFF]">
          <div>修改经销商流程</div>
          <div>取消生效流程</div>
          <div>打单流程</div>
          <div>新增经销商流程</div>
        </div>
        <div className="grid flex-1 place-items-center text-[14px] text-[#8A97A6]">暂无数据</div>
      </div>
    </section>
  )
}

function SideCard({ title }: { title: string }) {
  return (
    <section className="rounded-md border border-[#EEF1F4] bg-white px-4 py-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-[14px] font-medium text-[#314155]">
          <SectionTicks />
          {title}
        </div>
        <button type="button" className="text-[12px] text-[#4C8DFF]">
          查看更多 &gt;
        </button>
      </div>
      <div className="mt-1 text-[12px] text-[#A0AEC0]">近14天最新更新</div>
      <div className="flex h-36 flex-col items-center justify-center gap-2 text-[#C5CED8]">
        <EmptyBox />
        <span className="text-[13px]">暂无数据</span>
      </div>
    </section>
  )
}

function MiniBars() {
  return (
    <svg width="28" height="18" viewBox="0 0 28 18" aria-hidden>
      <rect x="2" y="10" width="4" height="6" fill="#F7B4B4" />
      <rect x="8" y="6" width="4" height="10" fill="#F25C5C" />
      <rect x="14" y="8" width="4" height="8" fill="#F7B4B4" />
      <rect x="20" y="3" width="4" height="13" fill="#F25C5C" />
    </svg>
  )
}

function RefreshIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden>
      <path d="M11 7a4 4 0 1 1-1.2-2.8" stroke="currentColor" strokeWidth="1.2" />
      <path d="M11 2.5V5H8.5" stroke="currentColor" strokeWidth="1.2" />
    </svg>
  )
}

function EmptyBox() {
  return (
    <svg width="54" height="42" viewBox="0 0 54 42" fill="none" aria-hidden>
      <path d="M8 16 27 6l19 10-19 10L8 16Z" stroke="#D5DDE6" strokeWidth="1.4" />
      <path d="M8 16v14l19 10V26" stroke="#D5DDE6" strokeWidth="1.4" />
      <path d="M46 16v14L27 40V26" stroke="#D5DDE6" strokeWidth="1.4" />
    </svg>
  )
}
