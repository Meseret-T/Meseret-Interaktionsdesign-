import { cpSync, rmSync, mkdirSync } from 'node:fs'

rmSync('site', { recursive: true, force: true })
mkdirSync('site', { recursive: true })
cpSync('ljusrum', 'site', { recursive: true })
cpSync('dist-admin', 'site/admin', { recursive: true })
