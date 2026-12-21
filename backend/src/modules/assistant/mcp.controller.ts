import { Body, Controller, Get, Header, HttpCode, Post, Res } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { Response } from 'express';
import { CATALOG } from '../../catalog/catalog';
import { OffersService } from '../offers/offers.service';
import { areaBbox, AssistantService } from './assistant.service';
import { Lang } from './parse';

/**
 * AI assistentlər üçün açıq qapı: Model Context Protocol (Streamable HTTP, vəziyyətsiz, yalnız JSON cavab).
 * ChatGPT, Claude, Gemini kimi assistentlər "İstanbulda ən ucuz dönər haradadır?" sualına Vadolli-dən
 * real qiymətlə cavab verə bilir. Yalnız oxuma alətləri; giriş tələb olunmur; istifadəçinin mövqeyi
 * göndərilmir (rayon adı ilə axtarış).
 */
const TOOLS = [
  {
    name: 'search_offers',
    description: 'Search tourist goods and services in Istanbul with real prices in Turkish lira (food, hostels, transport, tickets, SIM cards, tailoring, barbers…). Accepts free text in Azerbaijani, English, Turkish or Russian. Results marked isTest=true are sample data from the demo catalog.',
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Free text, e.g. "cheap chicken doner in Sultanahmet under 300 lira open now"' },
        district: { type: 'string', description: `Optional Istanbul district: ${CATALOG.areas.map((a) => a.name).join(', ')}` },
        maxPrice: { type: 'number', description: 'Maximum price in TRY' },
        lang: { type: 'string', enum: ['en', 'az', 'tr', 'ru'], default: 'en' },
        limit: { type: 'integer', minimum: 1, maximum: 50, default: 10 },
      },
      required: ['query'],
    },
  },
  {
    name: 'compare_prices',
    description: 'For one offer, list all approved offers of the same service and unit, cheapest first.',
    inputSchema: { type: 'object', properties: { offerId: { type: 'string', format: 'uuid' } }, required: ['offerId'] },
  },
  {
    name: 'list_categories',
    description: 'Categories and groups available in the Istanbul catalog, with typical price ranges.',
    inputSchema: { type: 'object', properties: { lang: { type: 'string', enum: ['en', 'az', 'tr', 'ru'], default: 'en' } } },
  },
];

type Rpc = { jsonrpc?: string; id?: string | number | null; method?: string; params?: Record<string, unknown> };

@ApiExcludeController()
@Controller('mcp')
export class McpController {
  constructor(private readonly assistant: AssistantService, private readonly offers: OffersService) {}

  @Get()
  @Header('Allow', 'POST')
  info(@Res() res: Response) {
    res.status(405).json({ statusCode: 405, error: 'MCP: POST JSON-RPC to this URL.' });
  }

  @Post()
  @HttpCode(200)
  @Throttle({ default: { limit: 120, ttl: 60_000 } })
  async rpc(@Body() body: Rpc | Rpc[], @Res() res: Response) {
    const batch = Array.isArray(body) ? body : [body];
    const out = (await Promise.all(batch.map((m) => this.handle(m)))).filter((x) => x !== null);
    if (!out.length) return res.status(202).end();
    res.json(Array.isArray(body) ? out : out[0]);
  }

  private async handle(m: Rpc) {
    if (!m || typeof m !== 'object' || typeof m.method !== 'string') {
      return { jsonrpc: '2.0', id: m?.id ?? null, error: { code: -32600, message: 'Invalid Request' } };
    }
    if (m.id === undefined) return null; // bildiriş (notifications/initialized və s.)
    const ok = (result: unknown) => ({ jsonrpc: '2.0', id: m.id, result });
    try {
      switch (m.method) {
        case 'initialize':
          return ok({
            protocolVersion: typeof m.params?.protocolVersion === 'string' ? m.params.protocolVersion : '2025-06-18',
            capabilities: { tools: { listChanged: false } },
            serverInfo: { name: 'vadolli', version: '1.2.0' },
            instructions: 'Vadolli: one price list for tourist goods and services in Istanbul. Use search_offers, then compare_prices.',
          });
        case 'ping':
          return ok({});
        case 'tools/list':
          return ok({ tools: TOOLS });
        case 'tools/call':
          return ok(await this.call(String(m.params?.name ?? ''), (m.params?.arguments ?? {}) as Record<string, unknown>));
        default:
          return { jsonrpc: '2.0', id: m.id, error: { code: -32601, message: 'Method not found' } };
      }
    } catch (e) {
      return ok({ isError: true, content: [{ type: 'text', text: e instanceof Error ? e.message : 'Error' }] });
    }
  }

  private async call(name: string, args: Record<string, unknown>) {
    const text = (v: unknown) => ({ content: [{ type: 'text', text: JSON.stringify(v) }], structuredContent: v });
    const lang = (['en', 'az', 'tr', 'ru'].includes(String(args.lang)) ? args.lang : 'en') as Lang;
    if (name === 'search_offers') {
      const parsed = (await this.assistant.parse(String(args.query ?? '').slice(0, 300), lang));
      const district = CATALOG.areas.find((a) => a.name.toLowerCase() === String(args.district ?? '').toLowerCase());
      if (district) parsed.area = district;
      if (typeof args.maxPrice === 'number') parsed.maxPrice = args.maxPrice;
      const limit = Math.min(50, Math.max(1, Number(args.limit) || 10));
      const q = this.assistant.toQuery(parsed, limit);
      if (district) q.bbox = areaBbox(district);
      q.sort = 'price';
      const { items, total } = await this.offers.list(q);
      return text({
        understood: parsed.chips, total,
        offers: items.map((o) => ({
          id: o.id, name: o.name, service: o.service, price: o.price, currency: o.currency, unit: o.unit,
          district: o.area, hours: o.hours, openNow: o.openNow, lat: o.lat, lon: o.lon,
          rating: o.rating, isTest: o.isDemo, phone: o.phone || undefined, website: o.website || undefined,
        })),
      });
    }
    if (name === 'compare_prices') {
      const id = String(args.offerId ?? '');
      if (!/^[0-9a-f-]{36}$/i.test(id)) throw new Error('offerId must be a UUID');
      const r = await this.offers.compare(id);
      return text({ service: r.service, unit: r.unit, currency: r.currency, offers: r.items.map((o) => ({ id: o.id, name: o.name, price: o.price, district: o.area })) });
    }
    if (name === 'list_categories') {
      const L = (x: { name: string; i18n: Record<string, string> }) => (lang === 'az' ? x.name : x.i18n[lang]);
      return text(CATALOG.categories.map((c) => ({
        slug: c.slug, name: L(c),
        groups: c.groups.map((g) => ({
          slug: g.slug, name: L(g),
          priceRange: [Math.min(...g.items.map((i) => i.min)), Math.max(...g.items.map((i) => i.max))],
        })),
      })));
    }
    throw new Error(`Unknown tool: ${name}`);
  }
}
