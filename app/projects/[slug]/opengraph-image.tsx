import { ImageResponse } from 'next/og';
import { getSiteData } from '@/lib/data';
import { OG_COLORS, OG_SIZE, OgBackground, clip, displayHost, loadImageAsPng, loadOgFonts } from '@/lib/og';
import { findProjectBySlug } from '@/lib/projects';
import { siteUrl } from '@/lib/site';

export const runtime = 'nodejs';
export const revalidate = 3600;
export const size = OG_SIZE;
export const contentType = 'image/png';
export const alt = 'Project case study';

type Props = { params: Promise<{ slug: string }> | { slug: string } };

export default async function Image({ params }: Props) {
  const { slug } = await Promise.resolve(params);
  const { profile, projects } = await getSiteData();
  const project = findProjectBySlug(slug, projects);

  const [thumb, fonts] = await Promise.all([
    loadImageAsPng(project?.thumbnail_url ?? '', 520),
    loadOgFonts(),
  ]);

  const title = clip(project?.title ?? 'Project', 70);
  const tech = project?.tech.slice(0, 5) ?? [];

  return new ImageResponse(
    (
      <OgBackground>
        <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', flex: 1 }}>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <div
              style={{
                fontSize: 24,
                fontWeight: 800,
                letterSpacing: 4,
                color: OG_COLORS.indigo,
                marginBottom: 20,
              }}
            >
              {`CASE STUDY${project?.category ? ` · ${project.category.toUpperCase()}` : ''}`}
            </div>
            <div
              style={{
                fontSize: title.length > 40 ? 52 : 64,
                fontWeight: 800,
                lineHeight: 1.1,
                letterSpacing: -1.5,
              }}
            >
              {title}
            </div>
            {project?.description && (
              <div
                style={{
                  fontSize: 25,
                  color: OG_COLORS.muted,
                  marginTop: 24,
                  lineHeight: 1.4,
                }}
              >
                {clip(project.description, thumb ? 120 : 220)}
              </div>
            )}
            {tech.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 28 }}>
                {tech.map((t) => (
                  <div
                    key={t}
                    style={{
                      fontSize: 20,
                      padding: '6px 14px',
                      borderRadius: 8,
                      backgroundColor: 'rgba(99,102,241,0.15)',
                      color: '#a5b4fc',
                    }}
                  >
                    {t}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div style={{ display: 'flex', fontSize: 24, color: OG_COLORS.faint }}>
            {`${profile.name} · ${displayHost(siteUrl())}`}
          </div>
        </div>

        {thumb && (
          <div style={{ display: 'flex', alignItems: 'center', marginLeft: 48 }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={thumb}
              width={440}
              height={248}
              alt=""
              style={{
                borderRadius: 20,
                objectFit: 'cover',
                border: '2px solid rgba(255,255,255,0.12)',
              }}
            />
          </div>
        )}
      </OgBackground>
    ),
    { ...size, fonts }
  );
}
