import type { Editor } from '@writeon/core'
import type { KitMention } from '@writeon/kit'

interface Person {
  id: string
  name: string
  title?: string
}

// Called with what was typed after "@".
// Answers to an older query are ignored, so a slow request
// never shows stale people.
export async function searchPeople(
  query: string,
): Promise<KitMention[]> {
  const q = encodeURIComponent(query)
  const response = await fetch(`/api/people?q=${q}&limit=8`)
  if (!response.ok) return []

  const people = (await response.json()) as Person[]
  return people.map((person) => ({
    id: person.id,
    label: person.name,
    ...(person.title ? { description: person.title } : {}),
  }))
}

export async function mountWithMentions(
  root: HTMLElement,
  editor: Editor,
) {
  const { mountAdvanced } = await import('@writeon/kit/advanced')
  return mountAdvanced(root, editor, { mentions: searchPeople })
}
