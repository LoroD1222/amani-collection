export const canonical = "https://www.amanicollections.com/";
// Public indexing requires a production environment and explicit release approval.
export const indexable =
  process.env.VERCEL_ENV === "production" &&
  process.env.ALLOW_INDEXING === "true";
