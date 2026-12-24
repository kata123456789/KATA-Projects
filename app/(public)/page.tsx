import { Fragment, type CSSProperties } from "react";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CategoryCarousel } from "@/components/home/CategoryCarousel";
import { EditorialRow } from "@/components/home/EditorialRow";
import { HowItWorks } from "@/components/home/HowItWorks";
import { InspiredCarousel } from "@/components/home/InspiredCarousel";
import { NewsletterSignup } from "@/components/home/NewsletterSignup";
import { ArchiveEmptyVisual } from "@/components/ui/ArchiveEmptyVisual";
import { RevealChildren } from "@/components/ui/RevealChildren";
import { getCurrentViewer } from "@/lib/auth/viewer";
import { getLatestEditorial } from "@/lib/data/editorial";
import { getActivePublicCategories, getPublicProjects } from "@/lib/data/public";
import { parsePublicProjectFilters } from "@/lib/data/public-input";
import { getSavedIdsAmong } from "@/lib/data/saved";
import { newsletterEnabled } from "@/lib/newsletter";

const HERO_TITLE = "Unlock your potential within you";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function HomePage({ searchParams }: { searchParams: SearchParams }) {
  // The homepage used to host the filterable grid; keep old filtered links working on Discover.
  const legacy = new URLSearchParams();
  for (const [key, value] of Object.entries(await searchParams)) {
    if (!["q", "category", "year", "sort", "page"].includes(key)) continue;
    for (const item of Array.isArray(value) ? value : value ? [value] : []) legacy.append(key, item);
  }
  if (legacy.size) redirect(`/discover?${legacy.toString()}`);

  const [projects, categories, viewer, opportunities, posts] = await Promise.all([
    getPublicProjects(parsePublicProjectFilters({})),
    getActivePublicCategories(),
    getCurrentViewer(),
    getLatestEditorial("opportunity"),
    getLatestEditorial("blog_post"),
  ]);
  const savedIds = viewer.signedIn ? await getSavedIdsAmong(projects.items.map(project => project.id)) : [];

  const publishHref = viewer.signedIn ? "/dashboard/projects/new" : "/login?next=/dashboard/projects/new";
  return <div className="home-page">
    <section className="home-hero" aria-labelledby="home-heading">
      <Image src="/design/hero-earth-africa.png" alt="" width={343} height={384} preload className="home-hero-art home-hero-earth" />
      <Image src="/design/hero-satellite.png" alt="" width={381} height={481} preload className="home-hero-art home-hero-satellite" />
      <div className="home-hero-copy">
        {/* Each word is its own span so the headline can blur in word by word; spaces stay outside. */}
        <h1 id="home-heading">
          {HERO_TITLE.split(" ").map((word, index) => <Fragment key={index}>{index > 0 && " "}<span className="motion-hero-word" style={{ "--word": index } as CSSProperties}>{word}</span></Fragment>)}
        </h1>
        <p className="motion-hero-support">Discover science fair projects created by students across Zimbabwe. Explore their ideas, learn from their discoveries, and share your own work to inspire the next generation of innovators.</p>
        <Link href={publishHref} className="home-primary-button motion-hero-action">Publish a project</Link>
      </div>
    </section>

    <RevealChildren className="home-sections">
      {projects.items.length
        ? <InspiredCarousel projects={projects.items} signedIn={viewer.signedIn} savedIds={savedIds} />
        : <section className="home-empty" aria-labelledby="home-empty-title">
          <ArchiveEmptyVisual />
          <h2 id="home-empty-title">No projects published yet</h2>
          <p>The archive is ready for student discoveries. Share a project to help it grow.</p>
          <Link href={publishHref}>Publish a project</Link>
        </section>}

      <HowItWorks publishHref={publishHref} />

      <section className="home-cta" aria-labelledby="home-cta-title">
        <div className="home-cta-copy">
          <h2 id="home-cta-title">Ready to get started?</h2>
          <p>Share the experiment or prototype you are proud of, so the next student can learn from it. Start a draft now and finish it when you are ready.</p>
          <Link href={publishHref} className="home-primary-button">Start a project</Link>
        </div>
        <Image src="/design/cta-trifold-board.png" alt="" width={360} height={313} className="home-cta-art" />
      </section>

      {categories.length > 0 && <CategoryCarousel categories={categories} />}

      <EditorialRow label="Competing opportunities" title="Competing opportunities" href="/opportunities" linkLabel="More fairs" cards={opportunities} compact />

      <EditorialRow label="Blog posts" title="From the blog" href="/blog" linkLabel="Read the blog" cards={posts} />

      {newsletterEnabled() && <NewsletterSignup />}
    </RevealChildren>
  </div>;
}
