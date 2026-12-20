/* `modal` shows a project over the grid when a card is clicked (as on Mobbin). */
export default function DiscoverLayout({ children, modal }: LayoutProps<"/discover">) {
  return <>{children}{modal}</>;
}
