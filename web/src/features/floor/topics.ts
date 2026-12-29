import type { TFunction } from 'i18next'

export const TOPICS = ['chat', 'start', 'training', 'technique', 'nutrition', 'recovery', 'progress', 'gear'] as const
export type Topic = (typeof TOPICS)[number]

export const ICONS = {
  start: 'sprout',
  training: 'timer',
  technique: 'target',
  nutrition: 'bowl',
  recovery: 'moon',
  progress: 'rise',
  gear: 'bag',
  chat: 'comment',
} as const satisfies Record<Topic, string>

export const titleOf = (t: TFunction, circle: { home: boolean; topic: Topic; title: string }) => (circle.home ? t(`floor.topic.${circle.topic}`) : circle.title)

export const topicOf = (value: unknown): Topic | null => TOPICS.find((topic) => topic === value) ?? null
