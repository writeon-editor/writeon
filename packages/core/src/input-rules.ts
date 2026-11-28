import { InputRule } from 'prosemirror-inputrules'
import type { MarkType } from 'prosemirror-model'

/**
 * Apply a mark when text matching `pattern` is typed, e.g. `**bold**`.
 *
 * The pattern must end with `$` and have two groups: group 1 is the whole
 * delimited part (`**bold**`), group 2 the text that keeps the mark (`bold`).
 * Anything matched before group 1 (such as a leading space) is left alone.
 * Lookbehind is avoided on purpose: Safari before 16.4 does not support it.
 */
export function markInputRule(pattern: RegExp, markType: MarkType): InputRule {
  return new InputRule(pattern, (state, match, start, end) => {
    const delimited = match[1]
    const text = match[2]
    if (!delimited || !text) return null
    if (!state.doc.resolve(start).parent.type.allowsMarkType(markType)) return null

    // The last typed character is not in the document yet: the document holds
    // match[0] minus that character between `start` and `end`.
    const from = start + match[0].lastIndexOf(delimited)
    const textFrom = from + delimited.indexOf(text)
    const textTo = textFrom + text.length

    const tr = state.tr
    if (textTo < end) tr.delete(textTo, end)
    if (textFrom > from) tr.delete(from, textFrom)
    tr.addMark(from, from + text.length, markType.create())
    tr.removeStoredMark(markType)
    return tr
  })
}
