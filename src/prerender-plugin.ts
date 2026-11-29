import type { Plugin, ViteDevServer } from 'vite';
import { renderSite } from './render';
import { sections as staticSections, owner as staticOwner } from './content';
import { scenes as staticScenes } from './diagrams';

/** Renders the whole site into index.html at build/dev time so the page reads without JavaScript. */
export function prerenderPlugin(): Plugin {
  let devServer: ViteDevServer | undefined;

  return {
    name: 'starry-night-prerender',
    configureServer(server) {
      devServer = server;
    },
    transformIndexHtml: {
      order: 'pre',
      async handler(html) {
        if (devServer) {
          const [renderMod, contentMod, consMod] = await Promise.all([
            devServer.ssrLoadModule('/src/render.ts'),
            devServer.ssrLoadModule('/src/content/index.ts'),
            devServer.ssrLoadModule('/src/diagrams/index.ts'),
          ]);
          return html.replace('<!--SITE-->', renderMod.renderSite(contentMod.sections, consMod.scenes, contentMod.owner));
        }
        return html.replace('<!--SITE-->', renderSite(staticSections, staticScenes, staticOwner));
      },
    },
  };
}
