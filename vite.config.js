import { defineConfig, loadEnv } from 'vite';
import assistantHandler from './api/assistant.js';

const localAssistantApi = {
  name: 'hosta-local-assistant-api',
  configureServer(server) {
    server.middlewares.use('/api/assistant', assistantHandler);
  },
};

export default defineConfig(({ mode }) => {
  const serverEnv = loadEnv(mode, process.cwd(), '');
  process.env.OPENAI_API_KEY ||= serverEnv.OPENAI_API_KEY;
  process.env.OPENAI_MODEL ||= serverEnv.OPENAI_MODEL;

  return {
    plugins: [localAssistantApi],
  };
});
