import { useEffect, useState } from 'react';
import { useParams } from 'react-router';
import { Guide } from '../../shared/guide';
import GuideView from './GuideView';

const COULD_NOT_LOAD = 'Could not load the guide. Check your connection and reload.';

export default function GuidePage() {
  const { slug } = useParams();
  const [state, setState] = useState<{ guide?: Guide; error?: string }>({});
  useEffect(() => {
    setState({});
    // Dev only: /g/stress_test shows the stress fixture (4 tracks, long texts) to check the verdict card fits.
    if (import.meta.env.DEV && slug === 'stress_test') {
      import('./fixtures/long.json').then((m) => setState({ guide: Guide.parse(m.default) }));
      return;
    }
    fetch(`/api/guides/${encodeURIComponent(slug ?? '')}`)
      .then(async (res) => {
        if (res.ok) return setState({ guide: (await res.json()) as Guide });
        setState({ error: res.status === 404 ? 'There is no guide for that app yet.' : COULD_NOT_LOAD });
      })
      .catch(() => setState({ error: COULD_NOT_LOAD }));
  }, [slug]);
  if (state.error) return <p role="alert">{state.error}</p>;
  if (!state.guide) return <p>Loading…</p>;
  return <GuideView guide={state.guide} />;
}
