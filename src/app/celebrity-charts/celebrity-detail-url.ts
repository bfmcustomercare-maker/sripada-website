export function celebrityDetailUrl(slug: string) {
  return `/celebrity-Kundali/${slug}-birth-chart`;
}

export function celebritySlugFromDetailPath(pathSlug: string) {
  const suffix = "-birth-chart";
  return pathSlug.endsWith(suffix) ? pathSlug.slice(0, -suffix.length) : null;
}
