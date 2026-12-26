const base = import.meta.env.BASE_URL.replace(/\/$/, '');

/** Prefix a root-relative path with the deployment base. */
export const url = (path: string) => `${base}${path}`;
