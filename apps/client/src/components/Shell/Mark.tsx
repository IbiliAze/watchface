/** Watchface's mark, from the same file as the page's icon. The name always stands beside it, so it says nothing to a screen reader. */
export function Mark({ size = 22 }: { size?: number }) {
  return <img src="/icon.svg" width={size} height={size} alt="" draggable={false} />;
}
