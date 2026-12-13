/*** Preserve an edge without fabricating a target when lock evidence cannot resolve one. */
export function optionalPackageId(packageId: string | undefined): object {
  return packageId === undefined ? {} : { packageId };
}
