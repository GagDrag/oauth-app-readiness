import { useEffect, useState } from 'react';
import { useParams } from 'react-router';
import type { Guide } from '../../shared/guide';
import GuideView from './GuideView';

export default function GuidePage() {
  const { slug } = useParams();
  const [state, setState] = useState<{ guide?: Guide; error?: string }>({});
  useEffect(() => {
    setState({});
    fetch(`/api/guides/${encodeURIComponent(slug ?? '')}`)
      .then(async (res) => (res.ok ? setState({ guide: (await res.json()) as Guide }) : setState({ error: 'There is no guide for that app yet.' })))
      .catch(() => setState({ error: 'Could not load the guide. Check your connection and reload.' }));
  }, [slug]);
  if (state.error) return <p role="alert">{state.error}</p>;
  if (!state.guide) return <p>Loading…</p>;
  return <GuideView guide={state.guide} />;
}
