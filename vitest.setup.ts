// jsdom does no layout. ProseMirror measures positions when it scrolls the
// selection into view (scrollIntoView on commands such as setHeading); give
// it empty geometry instead of crashing. Real browsers have these APIs.
if (typeof document !== 'undefined') {
  const emptyRects = (): DOMRectList =>
    Object.assign([], { item: () => null }) as unknown as DOMRectList
  for (const proto of [Text.prototype, Range.prototype] as unknown as Record<string, unknown>[]) {
    if (!('getClientRects' in proto)) proto.getClientRects = emptyRects
    if (!('getBoundingClientRect' in proto)) proto.getBoundingClientRect = () => new DOMRect()
  }
}
