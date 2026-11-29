import type { Plugin, ViteDevServer } from 'vite';
import { renderSite } from './render';
import { sections as staticSections } from '../content';
import { illustrations as staticIllustrations } from '../illustrations';

export function prerenderPlugin(): Plugin {
  let devServer: ViteDevServer | undefined;

  return {
    name: 'night-shift-prerender',
    configureServer(server) {
      devServer = server;
    },
    transformIndexHtml: {
      order: 'pre',
      async handler(html) {
        let htmlOutput: string;
        if (devServer) {
          const [renderMod, contentMod, illusMod] = await Promise.all([
            devServer.ssrLoadModule('/src/ui/render.ts'),
            devServer.ssrLoadModule('/src/content/index.ts'),
            devServer.ssrLoadModule('/src/illustrations/index.ts'),
          ]);
          htmlOutput = html.replace(
            '<!--SITE-->',
            renderMod.renderSite(contentMod.sections, illusMod.illustrations)
          );
        } else {
          htmlOutput = html.replace(
            '<!--SITE-->',
            renderSite(staticSections, staticIllustrations)
          );
        }

        return {
          html: htmlOutput,
          tags: [
            {
              tag: 'link',
              attrs: { rel: 'stylesheet', href: '/src/styles/tokens.css' },
              injectTo: 'head',
            },
            {
              tag: 'link',
              attrs: { rel: 'stylesheet', href: '/src/styles/base.css' },
              injectTo: 'head',
            },
            {
              tag: 'link',
              attrs: { rel: 'stylesheet', href: '/src/styles/layout.css' },
              injectTo: 'head',
            },
            {
              tag: 'link',
              attrs: { rel: 'stylesheet', href: '/src/styles/cards.css' },
              injectTo: 'head',
            },
          ],
        };
      },
    },
  };
}
