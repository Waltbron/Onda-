import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import protegerBots from '../../netlify/edge-functions/proteger-bots.js';

const pedir = ua => protegerBots(new Request('https://enonda.app/', {headers: {'user-agent': ua}}));

test('Google, WhatsApp, redes, herramientas de ONDA y navegadores entran', () => {
  for (const ua of [
    'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
    'Mozilla/5.0 (compatible; Google-InspectionTool/1.0)',
    'WhatsApp/2.23.20.0 A',
    'facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)',
    'Mozilla/5.0 (Macintosh) AppleWebKit/601.2.4 (KHTML, like Gecko) facebookexternalhit/1.1 Facebot Twitterbot/1.0',
    'TelegramBot (like TwitterBot)',
    'LinkedInBot/1.0',
    'BufferLinkPreviewBot/1.0',
    'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; ChatGPT-User/1.0; +https://openai.com/bot',
    'Claude-User',
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',
  ]) assert.equal(pedir(ua), undefined, ua);
});

test('bots de IA y programas de copia identificados reciben 403', () => {
  for (const ua of ['Mozilla/5.0 (compatible; GPTBot/1.2)', 'ClaudeBot/1.0', 'CCBot/2.0', 'PerplexityBot/1.0', 'Bytespider',
    'meta-externalagent/1.1', 'Scrapy/2.11', 'python-requests/2.32', 'curl/8.5.0', 'Wget/1.21'])
    assert.equal(pedir(ua)?.status, 403, ua);
});

test('robots.txt deja entrar a Google y a las vistas previas, y pide afuera al resto', () => {
  const robots = readFileSync(new URL('../../site/robots.txt', import.meta.url), 'utf8');
  const grupos = robots.replace(/^#.*\n/gm, '').split(/\n\s*\n/);
  const abierto = grupos.find(g => g.includes('Allow: /'));
  for (const bot of ['Googlebot', 'Google-InspectionTool', 'WhatsApp', 'facebookexternalhit', 'Twitterbot']) assert.ok(abierto.includes(`User-agent: ${bot}\n`), bot);
  assert.match(grupos.find(g => g.includes('User-agent: *')), /Disallow: \//);
});
