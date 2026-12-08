/**
 * DEMO-ONLY contact directory for Concept 05 fictional mock personas.
 * Prototype emails use firstname.lastname@bayer.com — not verified real employees.
 * Does not alter project ownership or workflow status.
 */

export type DemoContact = {
  id: string
  name: string
  /** Role / department shown under the name (original responsibility team). */
  title: string
  team: string
  email: string
}

/** Canonical person directory — one email per fictional person. */
const DIRECTORY: Record<string, DemoContact> = {
  'person-limin': {
    id: 'person-limin',
    name: 'Steven Li',
    title: '商务中央',
    team: '商务中央',
    email: 'steven.li@bayer.com',
  },
  /** Small-team peer — demand confirmation assignee option (distinct from Steven). */
  'person-tingjie': {
    id: 'person-tingjie',
    name: '婷姐',
    title: '商务中央',
    team: '商务中央',
    email: 'ting.jie@bayer.com',
  },
  'person-zhouning': {
    id: 'person-zhouning',
    name: '周宁',
    title: '法务',
    team: '法务',
    email: 'zhou.ning@bayer.com',
  },
  'person-chenke': {
    id: 'person-chenke',
    name: '陈可',
    title: '协议签署',
    team: '商务中央',
    email: 'chen.ke@bayer.com',
  },
  'person-zhaochen': {
    id: 'person-zhaochen',
    name: '赵晨',
    title: '指标管理',
    team: '中央商务',
    email: 'zhao.chen@bayer.com',
  },
  'person-wangyue': {
    id: 'person-wangyue',
    name: '王悦',
    title: '区域商务',
    team: '区域商务',
    email: 'wang.yue@bayer.com',
  },
  'person-mogu': {
    id: 'person-mogu',
    name: '蘑菇',
    title: '只读管理员',
    team: '商务中央',
    email: 'mo.gu@bayer.com',
  },
  'person-zhangqian': {
    id: 'person-zhangqian',
    name: '张倩',
    title: '区域商务',
    team: '区域商务',
    email: 'zhang.qian@bayer.com',
  },
  'person-liuyang': {
    id: 'person-liuyang',
    name: '刘洋',
    title: '财务',
    team: '财务',
    email: 'liu.yang@bayer.com',
  },
  'person-chenhao': {
    id: 'person-chenhao',
    name: '陈浩',
    title: '区域商务',
    team: '区域商务',
    email: 'chen.hao@bayer.com',
  },
  'person-wangxiaoxiao': {
    id: 'person-wangxiaoxiao',
    name: '王笑笑',
    title: '中央商务',
    team: '中央商务',
    email: 'wang.xiaoxiao@bayer.com',
  },
}

/** Display name / team / role label → directory id. */
const LABEL_TO_ID: Record<string, string> = {
  // People
  'Steven Li': 'person-limin',
  婷姐: 'person-tingjie',
  李敏: 'person-limin',
  周宁: 'person-zhouning',
  陈可: 'person-chenke',
  赵晨: 'person-zhaochen',
  王悦: 'person-wangyue',
  蘑菇: 'person-mogu',
  张倩: 'person-zhangqian',
  刘洋: 'person-liuyang',
  陈浩: 'person-chenhao',
  王笑笑: 'person-wangxiaoxiao',
  // Teams → named contacts (title preserves team)
  中央商务: 'person-limin',
  商务中央: 'person-chenke',
  区域商务: 'person-wangyue',
  法务: 'person-zhouning',
  财务: 'person-liuyang',
  // Role aliases
  '协议签署负责人 · 商务中央': 'person-chenke',
  协议签署负责人: 'person-chenke',
  协议签署: 'person-chenke',
  '需求发起负责人 · 商务中央': 'person-limin',
  需求发起负责人: 'person-limin',
  'Steven Li · 商务中央': 'person-limin',
  '婷姐 · 商务中央': 'person-tingjie',
  指标管理: 'person-zhaochen',
}

/** Fixed small-team options for「提交需求确认」assignee picker. */
export const DEMAND_CONFIRM_ASSIGNEES: DemoContact[] = [
  DIRECTORY['person-limin'],
  DIRECTORY['person-tingjie'],
]

export function resolveDemoContact(label: string | null | undefined): DemoContact | null {
  if (!label) return null
  const trimmed = label.trim()
  if (!trimmed) return null
  if (DIRECTORY[trimmed]) return DIRECTORY[trimmed]
  const id = LABEL_TO_ID[trimmed]
  if (!id) return null
  return DIRECTORY[id] ?? null
}

/** Resolve a demo contact by email (case-insensitive). */
export function resolveDemoContactByEmail(email: string | null | undefined): DemoContact | null {
  const trimmed = email?.trim().toLowerCase()
  if (!trimmed) return null
  return Object.values(DIRECTORY).find((contact) => contact.email.toLowerCase() === trimmed) ?? null
}

/**
 * Recipient ids for the notification inbox.
 * Maps known demo contacts onto switchable role actorIds so the bell can show them.
 */
export function notificationRecipientIdsForContact(contact: DemoContact): string[] {
  const ids = new Set<string>([contact.id])
  if (contact.id === 'person-limin' || contact.name === 'Steven Li') {
    ids.add('actor-demand-owner')
  }
  if (contact.id === 'person-chenke' || contact.name === '陈可') {
    ids.add('actor-agreement-owner')
  }
  // 婷姐 has no login persona — route to demand_owner inbox for the demo.
  if (contact.id === 'person-tingjie') {
    ids.add('actor-demand-owner')
  }
  return [...ids]
}

export function notificationRecipientIdsForLabel(label: string | null | undefined): string[] {
  const contact = resolveDemoContact(label)
  return contact ? notificationRecipientIdsForContact(contact) : []
}

/** Unique person directory entries for @mention pickers (Concept 05 demo). */
export function listDemoPersonContacts(): DemoContact[] {
  return Object.values(DIRECTORY)
}
