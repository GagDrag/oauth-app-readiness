import { useEffect, useState } from 'react';
import { useParams } from 'react-router';
import type { Guide } from '../../shared/guide';
import GuideView from './GuideView';

const COULD_NOT_LOAD = 'Could not load the guide. Check your connection and reload.';

export default function GuidePage() {
  const { slug } = useParams();
  const [state, setState] = useState<{ guide?: Guide; error?: string }>({});
  useEffect(() => {
    setState({});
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
