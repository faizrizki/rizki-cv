import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  ExternalLink,
  Github,
  ImageIcon,
  Layers,
  UserRound,
} from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import BackToTop from '@/components/BackToTop';
import Footer from '@/components/Footer';
import Nav from '@/components/Nav';
import Reveal from '@/components/Reveal';
import { getSiteData } from '@/lib/data';
import { initialsOf } from '@/lib/initials';
import { findProjectBySlug, hasCaseStudy, projectSlug } from '@/lib/projects';

export const revalidate = 60;

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  const { projects } = await getSiteData();
  return projects.map((project) => ({ slug: projectSlug(project, projects) }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const { profile, projects } = await getSiteData();
  const project = findProjectBySlug(slug, projects);
  if (!project) return { title: 'Project not found' };

  const title = `${project.title} — Case Study | ${profile.name}`;
  const description = project.description.slice(0, 160) || `A project by ${profile.name}.`;
  return {
    title,
    description,
    alternates: { canonical: `/projects/${projectSlug(project, projects)}` },
    openGraph: { title, description, type: 'article' },
    twitter: { card: 'summary_large_image', title, description },
  };
}

/** Teks dari CMS: baris kosong memisahkan paragraf. */
function Paragraphs({ text }: { text: string }) {
  return (
    <>
      {text
        .split(/\n\s*\n/)
        .map((p) => p.trim())
        .filter(Boolean)
        .map((p, i) => (
          <p key={i} className="whitespace-pre-line leading-relaxed text-slate-400">
            {p}
          </p>
        ))}
    </>
  );
}

function Section({ eyebrow, title, children }: { eyebrow: string; title: string; children: React.ReactNode }) {
  return (
    <Reveal as="section" className="space-y-4">
      <p className="text-xs font-semibold uppercase tracking-wider text-indigo-400">{eyebrow}</p>
      <h2 className="text-2xl font-black md:text-3xl">{title}</h2>
      <div className="space-y-4">{children}</div>
    </Reveal>
  );
}

export default async function ProjectPage({ params }: Props) {
  const { slug } = await params;
  const { profile, projects } = await getSiteData();
  const project = findProjectBySlug(slug, projects);
  if (!project) notFound();

  const cs = project.case_study;
  const index = projects.findIndex((p) => p.id === project.id);
  const prev = index > 0 ? projects[index - 1] : null;
  const next = index < projects.length - 1 ? projects[index + 1] : null;

  const sections = [
    { key: 'problem', eyebrow: 'Context', title: 'The Problem', text: cs.problem },
    { key: 'approach', eyebrow: 'Solution', title: 'The Approach', text: cs.approach },
    { key: 'challenges', eyebrow: 'Hard Parts', title: 'Challenges', text: cs.challenges },
    { key: 'outcome', eyebrow: 'Result', title: 'Outcome & Lessons', text: cs.outcome },
  ];

  return (
    <>
      <Nav initials={initialsOf(profile.name)} onHome={false} />

      <main className="gradient-bg">
        <article className="px-6 pb-24 pt-32">
          <div className="mx-auto max-w-5xl">
            {/* Header */}
            <Reveal>
              <Link
                href="/#projects"
                className="mb-10 inline-flex items-center gap-2 text-sm text-slate-400 transition-colors hover:text-white"
              >
                <ArrowLeft className="h-4 w-4" />
                All projects
              </Link>

              <div className="mb-5 flex flex-wrap items-center gap-2 text-xs">
                {project.category && (
                  <span className="rounded-full bg-indigo-600/90 px-3 py-1 text-white">{project.category}</span>
                )}
                {project.featured && (
                  <span className="rounded-full border border-amber-400/30 bg-amber-400/15 px-3 py-1 text-amber-300">
                    Featured
                  </span>
                )}
                {project.project_date && <span className="text-slate-500">{project.project_date}</span>}
              </div>

              <h1 className="mb-6 text-4xl font-black leading-tight tracking-tight md:text-6xl">
                {project.title}
              </h1>

              {project.description && (
                <p className="max-w-3xl text-lg leading-relaxed text-slate-400 md:text-xl">
                  {project.description}
                </p>
              )}

              {(project.url || project.repo_url) && (
                <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                  {project.url && (
                    <a href={project.url} target="_blank" rel="noreferrer" className="btn-primary !px-7 !py-3.5">
                      <ExternalLink className="h-4 w-4" />
                      Live Demo
                    </a>
                  )}
                  {project.repo_url && (
                    <a href={project.repo_url} target="_blank" rel="noreferrer" className="btn-ghost !px-7 !py-3.5">
                      <Github className="h-4 w-4" />
                      Source Code
                    </a>
                  )}
                </div>
              )}
            </Reveal>

            {/* Cover */}
            <Reveal direction="scale" className="mt-12">
              <div className="relative aspect-video overflow-hidden rounded-2xl border border-white/10 bg-slate-900">
                {project.thumbnail_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={project.thumbnail_url} alt={project.title} className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-indigo-500/10 to-cyan-500/10">
                    <ImageIcon className="h-16 w-16 text-indigo-400/30" />
                  </div>
                )}
              </div>
            </Reveal>

            {/* Isi + fakta */}
            <div className="mt-16 grid gap-12 lg:grid-cols-3">
              <div className="space-y-14 lg:col-span-2">
                {hasCaseStudy(project) ? (
                  <>
                    {sections.slice(0, 2).map(
                      (s) =>
                        s.text && (
                          <Section key={s.key} eyebrow={s.eyebrow} title={s.title}>
                            <Paragraphs text={s.text} />
                          </Section>
                        )
                    )}

                    {cs.highlights.length > 0 && (
                      <Section eyebrow="Under the Hood" title="Key Highlights">
                        <ul className="space-y-3">
                          {cs.highlights.map((item, i) => (
                            <li key={i} className="glass-card no-lift flex gap-3 rounded-xl p-4">
                              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
                              <span className="leading-relaxed text-slate-300">{item}</span>
                            </li>
                          ))}
                        </ul>
                      </Section>
                    )}

                    {sections.slice(2).map(
                      (s) =>
                        s.text && (
                          <Section key={s.key} eyebrow={s.eyebrow} title={s.title}>
                            <Paragraphs text={s.text} />
                          </Section>
                        )
                    )}
                  </>
                ) : (
                  <Reveal className="glass-card no-lift rounded-2xl p-8">
                    <h2 className="mb-2 text-lg font-bold">Full write-up coming soon</h2>
                    <p className="leading-relaxed text-slate-400">
                      A detailed case study for this project is on its way. In the meantime, try the live demo or
                      get in touch and I&apos;ll walk you through how it was built.
                    </p>
                  </Reveal>
                )}
              </div>

              <aside className="lg:sticky lg:top-28 lg:self-start">
                <Reveal direction="right" className="glass-card no-lift space-y-6 rounded-2xl p-6">
                  <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500">Project Facts</h2>

                  {cs.role && (
                    <div className="flex gap-3">
                      <UserRound className="mt-0.5 h-4 w-4 shrink-0 text-indigo-400" />
                      <div>
                        <p className="text-xs uppercase tracking-wider text-slate-500">My Role</p>
                        <p className="text-sm text-slate-200">{cs.role}</p>
                      </div>
                    </div>
                  )}
                  {project.project_date && (
                    <div className="flex gap-3">
                      <CalendarDays className="mt-0.5 h-4 w-4 shrink-0 text-indigo-400" />
                      <div>
                        <p className="text-xs uppercase tracking-wider text-slate-500">Timeline</p>
                        <p className="text-sm text-slate-200">{project.project_date}</p>
                      </div>
                    </div>
                  )}
                  {project.category && (
                    <div className="flex gap-3">
                      <Layers className="mt-0.5 h-4 w-4 shrink-0 text-indigo-400" />
                      <div>
                        <p className="text-xs uppercase tracking-wider text-slate-500">Type</p>
                        <p className="text-sm text-slate-200">{project.category}</p>
                      </div>
                    </div>
                  )}

                  {project.tech.length > 0 && (
                    <div>
                      <p className="mb-3 text-xs uppercase tracking-wider text-slate-500">Tech Stack</p>
                      <div className="flex flex-wrap gap-2">
                        {project.tech.map((t) => (
                          <span
                            key={t}
                            className="rounded-md border border-indigo-500/10 bg-indigo-500/10 px-2.5 py-1 text-xs text-indigo-300"
                          >
                            {t}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </Reveal>
              </aside>
            </div>

            {/* Galeri */}
            {project.gallery.length > 0 && (
              <section className="mt-20">
                <Reveal className="mb-8 space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-indigo-400">Screens</p>
                  <h2 className="text-2xl font-black md:text-3xl">Gallery</h2>
                </Reveal>
                <div className="grid gap-4 sm:grid-cols-2">
                  {project.gallery.map((img, i) => (
                    <Reveal key={img.path} direction="scale" delay={i * 60}>
                      <a
                        href={img.url}
                        target="_blank"
                        rel="noreferrer"
                        className="group block aspect-video overflow-hidden rounded-xl border border-white/10 bg-slate-900"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={img.url}
                          alt={`${project.title} screenshot ${i + 1}`}
                          loading="lazy"
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      </a>
                    </Reveal>
                  ))}
                </div>
              </section>
            )}

            {/* CTA */}
            <Reveal className="glass-card no-lift mt-20 rounded-2xl p-8 text-center md:p-12">
              <h2 className="mb-3 text-2xl font-black md:text-3xl">
                Like what you <span className="text-gradient">see</span>?
              </h2>
              <p className="mx-auto mb-8 max-w-xl text-slate-400">
                I&apos;m open to software engineering roles. Let&apos;s talk about how I can help your team.
              </p>
              <Link href="/#contact" className="btn-primary !px-8 !py-4">
                Get in Touch
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Reveal>

            {/* Project lain */}
            {(prev || next) && (
              <nav aria-label="More projects" className="mt-12 grid gap-4 sm:grid-cols-2">
                {prev ? (
                  <Link
                    href={`/projects/${projectSlug(prev, projects)}`}
                    className="glass-card group rounded-2xl p-6"
                  >
                    <p className="mb-1 flex items-center gap-2 text-xs uppercase tracking-wider text-slate-500">
                      <ArrowLeft className="h-3.5 w-3.5" /> Previous
                    </p>
                    <p className="font-bold transition-colors group-hover:text-indigo-400">{prev.title}</p>
                  </Link>
                ) : (
                  <span className="hidden sm:block" />
                )}
                {next && (
                  <Link
                    href={`/projects/${projectSlug(next, projects)}`}
                    className="glass-card group rounded-2xl p-6 sm:text-right"
                  >
                    <p className="mb-1 flex items-center gap-2 text-xs uppercase tracking-wider text-slate-500 sm:justify-end">
                      Next <ArrowRight className="h-3.5 w-3.5" />
                    </p>
                    <p className="font-bold transition-colors group-hover:text-indigo-400">{next.title}</p>
                  </Link>
                )}
              </nav>
            )}
          </div>
        </article>

        <Footer profile={profile} />
      </main>

      <BackToTop />
    </>
  );
}
