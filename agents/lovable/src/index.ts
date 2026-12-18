import { create } from '@onkeiki/agents'
import { browser } from '@onkeiki/agents-plugins/browser'
import { capabilities } from '@onkeiki/agents-plugins/capabilities'
import { guards } from '@onkeiki/agents-plugins/guards'
import { loops } from '@onkeiki/agents-plugins/loops'
import { media } from '@onkeiki/agents-plugins/media'
import { memory } from '@onkeiki/agents-plugins/memory'
import { sandbox } from '@onkeiki/agents-plugins/sandbox'
import { scrape } from '@onkeiki/agents-plugins/scrape'
import { steering } from '@onkeiki/agents-plugins/steering'
import { lovablePrompt } from './prompt.js'

const env = (name: string): string | undefined => Bun.env[name]
const apiKey = env('KEIKI_API_KEY')

if (!apiKey) {
  throw new Error('Missing KEIKI_API_KEY. Set it in agents/lovable/.env before syncing.')
}

const clientId = env('LOVABLE_OAUTH_CLIENT_ID')
const clientSecret = env('LOVABLE_OAUTH_CLIENT_SECRET')
const contactCardPhone = env('CONTACT_CARD_PHONE')
const contactCardLogoUrl = env('CONTACT_CARD_LOGO_URL')
const contactCard =
  contactCardPhone && contactCardLogoUrl
    ? { phone: contactCardPhone, logoUrl: contactCardLogoUrl }
    : undefined

const kit = create({
  apiKey,
  name: env('AGENT_NAME') ?? 'Lovable',
  secrets:
    clientId && clientSecret
      ? {
          LOVABLE_OAUTH_CLIENT_ID: clientId,
          LOVABLE_OAUTH_CLIENT_SECRET: clientSecret,
        }
      : undefined,
  plugins: [
    memory({ provider: 'supermemory' }),
    browser(),
    sandbox({ persistent: true }),
    steering({ debounceWindow: '2 seconds', midTurnStrategy: 'interrupt', maxBatch: 5 }),
    media({
      audio: { action: 'transcribe' },
      image: { action: 'describe' },
      video: { action: 'describe' },
      document: { action: 'extract' },
      fallback: '[Unreadable attachment]',
    }),
    loops(),
    scrape(),
    guards({ promptGuard: true }),
    capabilities([{ slug: 'images', version: '1.1.0' }]),
  ],
  agent: {
    model: 'openai/gpt-6.1-sol',
    maxSteps: 40,
    historyLimit: 60,
    reasoningEffort: 'low',
    systemPrompt: () => lovablePrompt(contactCard ? { contactCard } : {}),
    tools: [],
    mcp: {
      enabled: true,
      userConnections: [{
        kind: 'mcp',
        name: 'lovable',
        vendor: 'lovable',
        description:
          "Use each person's own Lovable account to build, edit, inspect and preview apps. Each user authorizes their own account; no shared creator credentials.",
        aliases: ['loveable', 'lovable.dev'],
        capabilities: ['apps.create', 'apps.edit', 'apps.preview', 'projects.read', 'workspaces.read'],
        endpoint: 'https://mcp.lovable.dev',
        oauth: {
          clientIdSecret: 'LOVABLE_OAUTH_CLIENT_ID',
          clientSecretSecret: 'LOVABLE_OAUTH_CLIENT_SECRET',
        },
      }],
    },
  },
})

await kit.sync()
