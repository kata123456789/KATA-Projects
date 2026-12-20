/* `modal` shows a saved project over the grid when a card is clicked, as on Discover. */
export default function SavedLayout({ children, modal }: LayoutProps<"/dashboard/saved">) {
  return <>{children}{modal}</>;
}
