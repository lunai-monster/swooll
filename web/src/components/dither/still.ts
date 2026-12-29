import { createIsomorphicFn } from '@tanstack/react-start'
import type { StillRequest } from './scene'
import { renderStill } from './still.server'

export const stillOf = createIsomorphicFn()
  .server((request: StillRequest) => renderStill(request))
  .client((_request: StillRequest) => '')
