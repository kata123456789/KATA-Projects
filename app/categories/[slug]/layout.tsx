/* `modal` shows a project over the category grid when a card is clicked (as on Mobbin). */
export default function CategoryLayout({ children, modal }: LayoutProps<"/categories/[slug]">) {
  return <>{children}{modal}</>;
}
