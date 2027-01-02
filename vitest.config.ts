import { defineConfig, mergeConfig } from 'vitest/config';
import viteConfig from './vite.config';

const nodeMajor = Number(process.versions.node.split('.')[0]);
const execArgv = nodeMajor >= 25 ? ['--no-experimental-webstorage'] : [];

export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      pool: 'forks',
      poolOptions: {
        forks: {
          execArgv,
        },
      },
    },
  }),
);
