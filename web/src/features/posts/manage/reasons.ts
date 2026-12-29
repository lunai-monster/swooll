export const REASONS = ['spam', 'harassment', 'hate', 'nudity', 'violence', 'self_harm', 'impersonation', 'other'] as const
export type Reason = (typeof REASONS)[number]
