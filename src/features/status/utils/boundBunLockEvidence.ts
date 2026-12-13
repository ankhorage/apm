/*** Bound arbitrary Bun lock evidence before including it in structured diagnostics. */
export function boundBunLockEvidence(value: string): string {
  const maximumLength = 160;
  return value.length <= maximumLength ? value : `${value.slice(0, maximumLength)}…`;
}
