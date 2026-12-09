import Link from "next/link";

export function UnavailablePage({ title, description, homeHref = "/discover", homeLabel = "Explore the archive" }: {
  title: string;
  description: string;
  homeHref?: string;
  homeLabel?: string;
}) {
  return <section className="mx-auto max-w-2xl px-5 py-20 sm:py-28">
    <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{title}</h1>
    <p className="mt-4 max-w-prose text-base text-muted-foreground">{description}</p>
    <Link href={homeHref} className="mt-8 inline-flex min-h-11 items-center rounded-md bg-surface-muted px-4 text-sm font-medium hover:bg-surface-hover">{homeLabel}</Link>
  </section>;
}
