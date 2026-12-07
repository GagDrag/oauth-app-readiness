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

export type CheckState = 'pending' | 'needs-click' | 'failed';

/** Calls onToken with a token, or with '' when the token expires or the check fails. */
/** `interactionOnly` keeps the widget out of sight unless the check needs a click (Cloudflare's appearance option);
 * the page then says what is going on through onState, since an invisible widget cannot show its own failure. */
export default function Turnstile({ siteKey, onToken, interactionOnly = false, onState }: { siteKey: string; onToken: (token: string) => void; interactionOnly?: boolean; onState?: (s: CheckState) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);
  const callback = useRef(onToken);
  callback.current = onToken;
  const state = useRef(onState);
  state.current = onState;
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
          callback: (token: string) => {
            state.current?.('pending');
            callback.current(token);
          },
          'expired-callback': () => callback.current(''),
          'error-callback': () => {
            state.current?.('failed');
            callback.current('');
          },
          'before-interactive-callback': () => state.current?.('needs-click'),
        });
      })
      .catch(() => {
        setFailed(true);
        state.current?.('failed');
      });
    return () => {
      gone = true;
      if (id) window.turnstile?.remove(id);
    };
  }, [siteKey, interactionOnly]);
  return (
    <div className="turnstile" ref={box}>
      {failed && !onState && <p role="alert">The bot check could not load. Check your connection and reload the page.</p>}
    </div>
  );
}
