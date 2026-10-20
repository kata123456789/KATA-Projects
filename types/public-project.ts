/** Fields safe to send to a public project card after published-revision authorization. */
export type PublicProjectCard = {
  id: string;
  slug: string;
  title: string;
  summary: string;
  category: { slug: string; name: string };
  projectYear: number;
  cover: { url: string; alt: string } | null;
  publishedAt: string;
};
