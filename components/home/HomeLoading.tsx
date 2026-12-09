import type { ReactNode } from "react";

/**
 * Homepage skeleton: grey silhouettes of the hero, project/category/editorial carousels and the
 * call-to-action block, using the real layout classes so nothing jumps when the content arrives.
 */
export function HomeLoading() {
  return <div className="home-page home-loading" aria-busy="true" aria-label="Loading the archive">
    <p role="status" className="sr-only">Loading the archive…</p>
    <section className="home-hero" aria-hidden="true">
      <div className="home-hero-copy home-skeleton-hero-copy">
        <div className="ui-skeleton home-skeleton-heading" style={{ width: "92%" }} />
        <div className="ui-skeleton home-skeleton-heading" style={{ width: "64%" }} />
        <div className="home-skeleton-paragraph">
          <div className="ui-skeleton home-skeleton-line" style={{ width: "100%" }} />
          <div className="ui-skeleton home-skeleton-line" style={{ width: "94%" }} />
          <div className="ui-skeleton home-skeleton-line" style={{ width: "70%" }} />
        </div>
        <div className="ui-skeleton home-skeleton-button home-skeleton-button-hero" />
      </div>
    </section>

    <div className="home-sections" aria-hidden="true">
      <SkeletonRow titleWidth={170} action>
        {Array.from({ length: 3 }, (_, index) => <li key={index} className="home-inspired-item">
          <div className="project-card"><div className="project-skeleton-cover ui-skeleton" /><div className="project-card-body"><div className="project-skeleton-line ui-skeleton w-4/5" /><div className="project-skeleton-line ui-skeleton w-1/3" /><div className="project-skeleton-line ui-skeleton w-1/2" /></div></div>
        </li>)}
      </SkeletonRow>

      <section className="home-cta">
        <div className="home-cta-copy">
          <div className="ui-skeleton home-skeleton-cta-heading" />
          <div className="home-skeleton-paragraph home-skeleton-paragraph-left">
            <div className="ui-skeleton home-skeleton-line" style={{ width: "100%" }} />
            <div className="ui-skeleton home-skeleton-line" style={{ width: "96%" }} />
            <div className="ui-skeleton home-skeleton-line" style={{ width: "60%" }} />
          </div>
          <div className="ui-skeleton home-skeleton-button home-skeleton-button-cta" />
        </div>
        <div className="ui-skeleton home-skeleton-cta-art" />
      </section>

      <SkeletonRow titleWidth={150}>
        {Array.from({ length: 6 }, (_, index) => <li key={index} className="home-category-item">
          <div className="home-category-link">
            <div className="ui-skeleton home-skeleton-circle" />
            <div className="ui-skeleton home-skeleton-line" style={{ width: "70%" }} />
            <div className="ui-skeleton home-skeleton-line home-skeleton-line-sm" style={{ width: "45%" }} />
          </div>
        </li>)}
      </SkeletonRow>

      <SkeletonRow titleWidth={280} action>
        {Array.from({ length: 5 }, (_, index) => <li key={index} className="home-editorial-item home-editorial-item-compact">
          <div className="editorial-card editorial-card-compact">
            <div className="editorial-cover ui-skeleton" />
            <div className="ui-skeleton home-skeleton-line" style={{ width: "85%" }} />
            <div className="ui-skeleton home-skeleton-line home-skeleton-line-sm" style={{ width: "50%" }} />
          </div>
        </li>)}
      </SkeletonRow>

      <SkeletonRow titleWidth={190} action>
        {Array.from({ length: 3 }, (_, index) => <li key={index} className="home-editorial-item">
          <div className="editorial-card">
            <div className="editorial-cover ui-skeleton" />
            <div className="ui-skeleton home-skeleton-line home-skeleton-line-lg" style={{ width: "80%" }} />
            <div className="ui-skeleton home-skeleton-line" style={{ width: "100%" }} />
            <div className="ui-skeleton home-skeleton-line" style={{ width: "90%" }} />
            <div className="ui-skeleton home-skeleton-line home-skeleton-line-sm" style={{ width: "40%" }} />
          </div>
        </li>)}
      </SkeletonRow>
    </div>
  </div>;
}

function SkeletonRow({ titleWidth, action = false, children }: { titleWidth: number; action?: boolean; children: ReactNode }) {
  return <section className="home-carousel">
    <div className="home-section-header">
      <div className="home-section-title">
        <div className="ui-skeleton home-skeleton-title" style={{ width: titleWidth }} />
        {action && <div className="ui-skeleton home-skeleton-button" />}
      </div>
      <div className="home-carousel-buttons">
        <div className="ui-skeleton home-skeleton-arrow" />
        <div className="ui-skeleton home-skeleton-arrow" />
      </div>
    </div>
    <ul className="home-carousel-track home-skeleton-track">{children}</ul>
  </section>;
}
