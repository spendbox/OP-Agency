/** Shown at once while a page is being fetched. */
export default function Skeleton() {
  return <div role="status" className="skeleton"><span className="sr-only">Loading</span><i className="h-8 w-44" /><i className="mt-5 h-28" /><i className="mt-4 h-48" /><i className="mt-4 h-28" /></div>;
}
