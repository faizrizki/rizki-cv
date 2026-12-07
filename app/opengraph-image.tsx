import { ImageResponse } from 'next/og';
import { getSiteData } from '@/lib/data';
import { OG_COLORS, OG_SIZE, OgBackground, clip, displayHost, loadImageAsPng, loadOgFonts } from '@/lib/og';
import { siteUrl } from '@/lib/site';

export const runtime = 'nodejs';
export const revalidate = 3600;
export const size = OG_SIZE;
export const contentType = 'image/png';
export const alt = 'Muhammad Rizki — Software Engineer portfolio';

export default async function Image() {
  const { profile } = await getSiteData();
  const [photo, fonts] = await Promise.all([loadImageAsPng(profile.photo_url, 360), loadOgFonts()]);

  return new ImageResponse(
    (
      <OgBackground>
        <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', flex: 1 }}>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            {profile.available_for_work && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  alignSelf: 'flex-start',
                  gap: 12,
                  padding: '10px 22px',
                  borderRadius: 999,
                  border: '1px solid rgba(255,255,255,0.15)',
                  backgroundColor: 'rgba(255,255,255,0.05)',
                  color: OG_COLORS.muted,
                  fontSize: 24,
                  marginBottom: 36,
                }}
              >
                <div style={{ width: 12, height: 12, borderRadius: 999, backgroundColor: '#34d399' }} />
                Open to Work
              </div>
            )}

            <div style={{ fontSize: 76, fontWeight: 800, lineHeight: 1.05, letterSpacing: -2 }}>
              {profile.name}
            </div>
            <div
              style={{
                fontSize: 44,
                fontWeight: 800,
                marginTop: 12,
                backgroundImage: `linear-gradient(90deg, ${OG_COLORS.indigo}, ${OG_COLORS.cyan})`,
                backgroundClip: 'text',
                color: 'transparent',
              }}
            >
              {profile.role}
            </div>
            {profile.tagline && (
              <div
                style={{
                  fontSize: 27,
                  color: OG_COLORS.muted,
                  marginTop: 28,
                  lineHeight: 1.4,
                  maxWidth: photo ? 640 : 960,
                }}
              >
                {clip(profile.tagline, photo ? 150 : 220)}
              </div>
            )}
          </div>

          <div style={{ fontSize: 24, color: OG_COLORS.faint }}>{displayHost(siteUrl())}</div>
        </div>

        {photo && (
          <div style={{ display: 'flex', alignItems: 'center', marginLeft: 48 }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={photo}
              width={340}
              height={340}
              alt=""
              style={{
                borderRadius: 40,
                objectFit: 'cover',
                border: '2px solid rgba(129,140,248,0.45)',
              }}
            />
          </div>
        )}
      </OgBackground>
    ),
    { ...size, fonts }
  );
}
