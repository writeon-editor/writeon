import type { Editor } from '@mfsv-rte/core'
import type { KitMention } from '@mfsv-rte/kit'

// Called for what was typed after "@". Results that arrive after a newer
// query are ignored by the menu, so a slow request never shows stale people.
export async function searchPeople(query: string): Promise<KitMention[]> {
  const response = await fetch(`/api/people?q=${encodeURIComponent(query)}&limit=8`)
  if (!response.ok) return []
  const people = (await response.json()) as { id: string; name: string; title?: string }[]
  return people.map((p) => ({
    id: p.id,
    label: p.name,
    ...(p.title ? { description: p.title } : {}),
  }))
}

export async function mountWithMentions(root: HTMLElement, editor: Editor) {
  const { mountAdvanced } = await import('@mfsv-rte/kit/advanced')
  return mountAdvanced(root, editor, { mentions: searchPeople })
}
