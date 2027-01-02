/*** Identify the version selected for one package of one manifest. */
export function selectionKey({
  manifestPath,
  packageName,
}: {
  readonly manifestPath: string;
  readonly packageName: string;
}): string {
  return `${manifestPath}\0${packageName}`;
}
