/** Demo commerce indicator rows shown after 指标文件 upload. */

export type IndicatorMetricRow = {
  owner: string
  region: string
  metric: string
  target: string
  actual: string
  unit: string
  note: string
}

export const DEMO_INDICATOR_METRICS: IndicatorMetricRow[] = [
  {
    owner: '王悦',
    region: '华东',
    metric: '终端覆盖率',
    target: '80',
    actual: '75',
    unit: '%',
    note: '民营医院合作准入',
  },
  {
    owner: '张倩',
    region: '华东',
    metric: '协议签约周期',
    target: '30',
    actual: '28',
    unit: '天',
    note: '平均签署周期',
  },
  {
    owner: '杨文',
    region: '西南',
    metric: '返利达成率',
    target: '95',
    actual: '92',
    unit: '%',
    note: '本季度测算',
  },
]
