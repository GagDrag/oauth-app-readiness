// Cloudflare Turnstile widget, rendered explicitly so a page can render a fresh one for every attempt (tokens are single-use).
import { useEffect, useRef, useState } from 'react';

type TurnstileApi = {
  render(el: HTMLElement, options: Record<string, unknown>): string;
  remove(id: string): void;
};
declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

let script: Promise<void> | undefined;
const load = () =>
  (script ??= new Promise<void>((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => {
      script = undefined;
      reject(new Error('turnstile did not load'));
    };
    document.head.append(s);
  }));

/** Calls onToken with a token, or with '' when the token expires or the check fails. */
/** `interactionOnly` keeps the widget out of sight unless the check needs a click (Cloudflare's appearance option). */
export default function Turnstile({ siteKey, onToken, interactionOnly = false }: { siteKey: string; onToken: (token: string) => void; interactionOnly?: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);
  const callback = useRef(onToken);
  callback.current = onToken;
  useEffect(() => {
    let id: string | undefined;
    let gone = false;
    load()
      .then(() => {
        if (gone || !box.current || !window.turnstile) return;
        id = window.turnstile.render(box.current, {
          sitekey: siteKey,
          action: 'generate',
          appearance: interactionOnly ? 'interaction-only' : 'always',
          callback: (token: string) => callback.current(token),
          'expired-callback': () => callback.current(''),
          'error-callback': () => callback.current(''),
        });
      })
      .catch(() => setFailed(true));
    return () => {
      gone = true;
      if (id) window.turnstile?.remove(id);
    };
  }, [siteKey, interactionOnly]);
  return (
    <div className="turnstile" ref={box}>
      {failed && <p role="alert">The bot check could not load. Check your connection and reload the page.</p>}
    </div>
  );
}
