import {
  setHeading,
  toggleBlockquote,
  toggleBulletList,
  toggleOrderedList,
} from '@mfsv-rte/core/commands'
import { filterSuggestions, type SuggestionItem } from '@mfsv-rte/ui'
import { loadedAdvanced } from './advanced'

const basicCommands: SuggestionItem[] = [
  {
    id: 'h1',
    label: 'Sarlavha 1',
    description: 'Katta sarlavha',
    keywords: ['h1', 'heading'],
    command: () => setHeading(1),
  },
  {
    id: 'h2',
    label: 'Sarlavha 2',
    description: 'O‘rta sarlavha',
    keywords: ['h2', 'heading'],
    command: () => setHeading(2),
  },
  {
    id: 'h3',
    label: 'Sarlavha 3',
    description: 'Kichik sarlavha',
    keywords: ['h3', 'heading'],
    command: () => setHeading(3),
  },
  { id: 'ul', label: 'Belgili ro‘yxat', keywords: ['list', 'ul'], command: toggleBulletList },
  { id: 'ol', label: 'Raqamli ro‘yxat', keywords: ['list', 'ol', '1'], command: toggleOrderedList },
  { id: 'quote', label: 'Iqtibos', keywords: ['quote', 'blockquote'], command: toggleBlockquote },
]

/** Slash commands. Advanced ones appear once advanced mode is on. */
export function slashItems(query: string): SuggestionItem[] {
  const advanced = loadedAdvanced()
  const extra: SuggestionItem[] = advanced
    ? [
        {
          id: 'task',
          label: 'Vazifalar ro‘yxati',
          keywords: ['todo', 'task', 'check'],
          command: advanced.toggleTaskList,
        },
        {
          id: 'code',
          label: 'Kod bloki',
          keywords: ['code', 'pre'],
          command: () => advanced.toggleCodeBlock(),
        },
        {
          id: 'table',
          label: 'Jadval',
          description: '3×3, sarlavha qatori bilan',
          keywords: ['table'],
          command: () => advanced.insertTable(),
        },
      ]
    : []
  return filterSuggestions([...basicCommands, ...extra], query)
}

const people = [
  { id: 'u1', name: 'Ali Valiyev', role: 'Frontend' },
  { id: 'u2', name: 'Dilnoza Karimova', role: 'Dizayner' },
  { id: 'u3', name: 'Jasur Rahimov', role: 'Backend' },
  { id: 'u4', name: 'Madina Yusupova', role: 'Mahsulot menejeri' },
  { id: 'u5', name: 'Otabek Tursunov', role: 'QA' },
]

/** Mentions, as a backend search would answer (async). Needs advanced mode. */
export async function mentionItems(query: string): Promise<SuggestionItem[]> {
  const advanced = loadedAdvanced()
  if (!advanced) return []
  await new Promise((resolve) => setTimeout(resolve, 120))
  return filterSuggestions(
    people.map((person) => ({
      id: person.id,
      label: person.name,
      description: person.role,
      command: () => advanced.insertMention({ id: person.id, label: person.name }),
    })),
    query,
    5,
  )
}

/** People search for the default kit's `mentions` option (async, like a backend). */
export async function searchPeople(
  query: string,
): Promise<{ id: string; label: string; description: string }[]> {
  await new Promise((resolve) => setTimeout(resolve, 120))
  const q = query.toLowerCase()
  return people
    .filter((person) =>
      person.name
        .toLowerCase()
        .split(' ')
        .some((word) => word.startsWith(q)),
    )
    .map((person) => ({ id: person.id, label: person.name, description: person.role }))
}

export const suggestionClass = {
  list: 'fixed left-0 top-0 z-30 w-64 rounded-lg border border-zinc-200 bg-white p-1 shadow-lg dark:border-zinc-700 dark:bg-zinc-900',
  // Written out per theme: Tailwind only generates classes it finds in the source.
  option:
    'flex cursor-pointer flex-col rounded-md px-2 py-1.5 text-sm hover:bg-zinc-100 dark:hover:bg-zinc-800 ' +
    'data-[active]:bg-indigo-600 data-[active]:text-white dark:data-[active]:bg-indigo-500',
  optionEmerald:
    'flex cursor-pointer flex-col rounded-md px-2 py-1.5 text-sm hover:bg-zinc-100 dark:hover:bg-zinc-800 ' +
    'data-[active]:bg-emerald-700 data-[active]:text-white dark:data-[active]:bg-emerald-600',
  // Inherits the option's colour so it stays readable on the active background.
  description: 'text-xs opacity-75',
}
