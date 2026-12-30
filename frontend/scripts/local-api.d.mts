import type { Logger } from 'vite'

export function manageLocalApi(frontendRoot: string, logger: Pick<Logger, 'info' | 'warn' | 'error'>): Promise<() => void>
