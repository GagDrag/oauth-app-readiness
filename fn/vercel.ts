// The Vercel entry (bundled by fn/vite.config.ts into the Build Output API layout): a Node (req, res) handler.
// waitUntil keeps the run going when the client (the Worker) goes away, so it still settles (Vercel docs: @vercel/functions).
import { waitUntil } from '@vercel/functions';
import { listener } from './node';

export default listener((promise) => void waitUntil(promise));
