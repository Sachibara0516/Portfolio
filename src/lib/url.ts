const base = import.meta.env.BASE_URL.replace(/\/$/, '');

/** Prefix a root-relative path with the deployment base. Anchors and full addresses pass through. */
export const url = (path: string) => (path.startsWith('/') ? `${base}${path}` : path);
