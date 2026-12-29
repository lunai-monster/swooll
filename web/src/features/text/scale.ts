import { plain } from './parse'

const LINE = 36
const LIMITS = [36, 60, 100, 160, 260, 420, 700]

const SCALES = {
  headline: [
    'text-[2.750rem]/[1.05] font-semibold tracking-[-0.035em] @xl:text-[4rem]/[1.03]',
    'text-[2.250rem]/[1.08] font-semibold tracking-[-0.035em] @xl:text-[3.250rem]/[1.05]',
    'text-[1.875rem]/[1.14] font-semibold tracking-[-0.03em] @xl:text-[2.625rem]/[1.1]',
    'text-[1.563rem]/[1.22] font-semibold tracking-[-0.025em] @xl:text-[2.125rem]/[1.18]',
    'text-[1.375rem]/[1.3] font-medium tracking-[-0.018em] @xl:text-[1.750rem]/[1.28]',
    'text-[1.188rem]/[1.45] font-medium tracking-[-0.01em] @xl:text-[1.438rem]/[1.4]',
    'text-[1.063rem]/[1.55] @xl:text-[1.250rem]/[1.5]',
    'text-base/[1.6] @xl:text-[1.125rem]/[1.6]',
  ],
  caption: [
    'text-[1.625rem]/[1.2] font-semibold tracking-[-0.025em] @xl:text-[2rem]/[1.18]',
    'text-[1.438rem]/[1.25] font-semibold tracking-[-0.02em] @xl:text-[1.750rem]/[1.22]',
    'text-[1.313rem]/[1.32] font-medium tracking-[-0.015em] @xl:text-[1.563rem]/[1.3]',
    'text-[1.188rem]/[1.4] font-medium tracking-[-0.012em] @xl:text-[1.375rem]/[1.36]',
    'text-[1.125rem]/[1.45] @xl:text-[1.250rem]/[1.45]',
    'text-[1.063rem]/[1.5] @xl:text-[1.188rem]/[1.5]',
    'text-base/[1.55] @xl:text-[1.125rem]/[1.55]',
    'text-base/[1.6] @xl:text-[1.063rem]/[1.6]',
  ],
  stage: [
    'text-[clamp(3.250rem,min(11vw,19dvh),13rem)] leading-[1.02] font-semibold tracking-[-0.035em]',
    'text-[clamp(2.750rem,min(8.500vw,15dvh),10rem)] leading-[1.04] font-semibold tracking-[-0.035em]',
    'text-[clamp(2.375rem,min(6.800vw,12dvh),8rem)] leading-[1.07] font-semibold tracking-[-0.035em]',
    'text-[clamp(1.938rem,min(5.200vw,9dvh),6rem)] leading-[1.12] font-semibold tracking-[-0.03em]',
    'text-[clamp(1.625rem,min(3.700vw,5.700dvh),4.250rem)] leading-[1.2] font-semibold tracking-[-0.025em]',
    'text-[clamp(1.375rem,min(2.900vw,5dvh),3.250rem)] leading-[1.28] font-medium tracking-[-0.02em]',
    'text-[clamp(1.188rem,min(2.200vw,3.800dvh),2.500rem)] leading-[1.38] font-medium tracking-[-0.012em]',
    'text-[clamp(1.063rem,min(1.700vw,3dvh),2rem)] leading-[1.45] font-medium tracking-[-0.008em]',
  ],
  aside: [
    'text-[1.750rem] leading-[1.15] font-semibold tracking-[-0.03em] lg:text-[clamp(2.250rem,3.800vw,4.500rem)]',
    'text-[1.563rem] leading-[1.18] font-semibold tracking-[-0.025em] lg:text-[clamp(2rem,3.200vw,3.750rem)]',
    'text-[1.375rem] leading-[1.22] font-semibold tracking-[-0.02em] lg:text-[clamp(1.750rem,2.600vw,3rem)]',
    'text-[1.250rem] leading-[1.28] font-medium tracking-[-0.015em] lg:text-[clamp(1.500rem,2.100vw,2.500rem)]',
    'text-[1.125rem] leading-[1.35] font-medium tracking-[-0.012em] lg:text-[clamp(1.313rem,1.700vw,2rem)]',
    'text-[1.063rem] leading-[1.4] font-medium lg:text-[clamp(1.188rem,1.450vw,1.750rem)]',
    'text-base leading-[1.45] lg:text-[clamp(1.125rem,1.250vw,1.500rem)]',
    'text-base leading-[1.5] lg:text-[clamp(1.063rem,1.100vw,1.313rem)]',
  ],
} as const

export type Scale = keyof typeof SCALES

export const bulk = (text: string) =>
  plain(text)
    .split('\n')
    .reduce((total, line) => total + (line.trim() ? Math.max(LINE, line.length) : 0), 0)

export function scaleStep(text: string) {
  const amount = bulk(text)
  const step = LIMITS.findIndex((limit) => amount <= limit)
  return step < 0 ? LIMITS.length : step
}

export const scaled = (text: string, scale: Scale) => SCALES[scale][scaleStep(text)]!
