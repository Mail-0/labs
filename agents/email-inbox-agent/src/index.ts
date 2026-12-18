import { create } from '@onkeiki/agents'
import { guards } from '@onkeiki/agents-plugins/guards'
import { loops } from '@onkeiki/agents-plugins/loops'
import { media } from '@onkeiki/agents-plugins/media'
import { memory } from '@onkeiki/agents-plugins/memory'
import { steering } from '@onkeiki/agents-plugins/steering'
import { inboxPrompt } from './prompt.js'

const env = (name: string): string | undefined => Bun.env[name]
const apiKey = env('KEIKI_API_KEY')

if (!apiKey) {
  throw new Error('Missing KEIKI_API_KEY. Set it in agents/email-inbox-agent/.env before syncing.')
}

const kit = create({
  apiKey,
  name: env('AGENT_NAME') ?? 'Inbox',
  plugins: [
    memory({ provider: 'supermemory' }),
    steering({ debounceWindow: '2 seconds', midTurnStrategy: 'interrupt', maxBatch: 5 }),
    media({
      audio: { action: 'transcribe' },
      image: { action: 'describe' },
      video: { action: 'describe' },
      document: { action: 'extract' },
      fallback: '[Unreadable attachment]',
    }),
    loops(),
    guards({ promptGuard: true }),
  ],
  agent: {
    model: 'openai/gpt-6.1-sol',
    maxSteps: 40,
    historyLimit: 60,
    reasoningEffort: 'low',
    systemPrompt: () => inboxPrompt(env('BUSINESS_CONTEXT')),
    tools: [],
  },
})

await kit.sync()
