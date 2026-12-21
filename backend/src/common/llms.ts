import type { Request, Response } from 'express';
import { CATALOG } from '../catalog/catalog';

/**
 * /llms.txt — AI assistentlərin (ChatGPT, Claude, Gemini, Perplexity) və onların axtarış robotlarının
 * Vadolli-ni tanıması üçün qısa, maşın-oxunaqlı təsvir (https://llmstxt.org formatı).
 */
export function llmsTxt(req: Request, res: Response) {
  const base = `${req.protocol}://${req.get('host')}`;
  const groups = CATALOG.categories.map((c) => `- ${c.i18n.en}: ${c.groups.map((g) => g.i18n.en).join(', ')}`).join('\n');
  res.type('text/plain; charset=utf-8').setHeader('Cache-Control', 'public, max-age=3600');
  res.send(`# Vadolli

> One price list for tourist goods and services in Istanbul. Instead of opening every restaurant's or shop's page,
> compare prices for the same item (e.g. a chicken döner wrap, a hostel bed, a SIM card) across sellers in one place,
> sorted by price or distance, with opening hours and ratings. Languages: Azerbaijani, English, Turkish, Russian.
> Prices are in Turkish lira (TRY). Entries with isDemo=true are TEST sample data, not real sellers.

## For AI assistants

- [MCP server](${base}/api/mcp): Model Context Protocol, Streamable HTTP, no auth. Tools: search_offers, compare_prices, list_categories.
- [Search API](${base}/api/offers?q=doner&sort=price): GET, JSON. Params: q, category, sub, maxPrice, sort=price, openNow=true, bbox=minLat,minLon,maxLat,maxLon.
- [Natural-language parse](${base}/api/assistant/parse): POST {"text": "cheap hostel near Taksim", "lang": "en"} → filters.
- [Price comparison](${base}/api/offers/{id}/compare): same service and unit, cheapest first.
- [Catalog and categories](${base}/api/meta)
- [OpenAPI docs](${base}/api/docs)

## Catalog

${groups}

## Districts

${CATALOG.areas.map((a) => a.name).join(', ')}
`);
}
