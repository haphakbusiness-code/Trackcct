import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: 'TrackCCT — CCT / CCMP & GRI 1–5',
    short_name: 'TrackCCT',
    description: 'Offline-first community transformation monitoring and evaluation.',
    start_url: '/',
    display: 'standalone',
    background_color: '#f4f5f0',
    theme_color: '#173c32',
    lang: 'fr',
    icons: [{ src: '/icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' }],
  };
}
