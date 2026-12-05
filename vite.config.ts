import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

/**
 * Plugin apenas para desenvolvimento local (`npm run dev`):
 * permite testar /api/generate-anki e /api/parse-edital localmente lendo GEMINI_API_KEY do .env.
 */
function localVercelApiPlugin(env: Record<string, string>): Plugin {
  return {
    name: 'local-vercel-api',
    configureServer(server) {
      if (env.GEMINI_API_KEY && !process.env.GEMINI_API_KEY) {
        process.env.GEMINI_API_KEY = env.GEMINI_API_KEY;
      }

      server.middlewares.use(async (req, res, next) => {
        if (req.method !== 'POST') return next();
        if (
          req.url !== '/api/generate-anki' &&
          req.url !== '/api/parse-edital' &&
          req.url !== '/api/gcal-sync'
        ) {
          return next();
        }

        const chunks: Uint8Array[] = [];
        req.on('data', (chunk: Uint8Array) => chunks.push(chunk));
        req.on('end', async () => {
          try {
            const rawBody = Buffer.concat(chunks).toString('utf-8');
            const body = rawBody ? JSON.parse(rawBody) : {};
            const modPath =
              req.url === '/api/generate-anki'
                ? './api/generate-anki.ts'
                : req.url === '/api/gcal-sync'
                ? './api/gcal-sync.ts'
                : './api/parse-edital.ts';
            const mod = await server.ssrLoadModule(modPath);

            const vercelRes = {
              status(code: number) {
                res.statusCode = code;
                return vercelRes;
              },
              json(data: unknown) {
                res.setHeader('Content-Type', 'application/json');
                res.end(JSON.stringify(data));
              },
            };

            await mod.default({ method: req.method, body }, vercelRes);
          } catch (err) {
            res.statusCode = 500;
            res.setHeader('Content-Type', 'application/json');
            res.end(
              JSON.stringify({
                error: err instanceof Error ? err.message : 'Erro local na API.',
              })
            );
          }
        });
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  return {
    plugins: [react(), tailwindcss(), localVercelApiPlugin(env)],
  };
});
