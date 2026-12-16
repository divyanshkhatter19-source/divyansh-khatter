/** Reads a list at an index that must exist. Fails loudly instead of passing undefined into the maths. */
export function at<T>(list: readonly T[], index: number): T {
  const item = list[index];
  if (item === undefined) throw new RangeError(`Nothing at index ${index} of ${list.length}`);
  return item;
}
