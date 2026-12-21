import { Injectable } from '@nestjs/common';
import { AuthUser } from '../../common/current-user.decorator';
import { ListOffersQuery } from '../offers/offer.dto';
import { OffersService } from '../offers/offers.service';
import { Lang, parseQuery, ParsedQuery } from './parse';

/** Rayonun mərkəzi ətrafında ~2 km pəncərə (1° enlik ≈ 111 km). */
export function areaBbox(a: { lat: number; lon: number }, km = 2) {
  const dLat = km / 111, dLon = km / (111 * Math.cos((a.lat * Math.PI) / 180));
  const f = (n: number) => n.toFixed(4);
  return `${f(a.lat - dLat)},${f(a.lon - dLon)},${f(a.lat + dLat)},${f(a.lon + dLon)}`;
}

@Injectable()
export class AssistantService {
  constructor(private readonly offers: OffersService) {}

  toQuery(p: ParsedQuery, limit = 20): ListOffersQuery {
    return Object.assign(new ListOffersQuery(), {
      q: p.q || undefined, category: p.category ?? undefined, sub: p.sub ?? undefined,
      maxPrice: p.maxPrice ?? undefined, sort: p.sort === 'price' ? 'price' : undefined,
      openNow: p.openNow || undefined, bbox: p.area ? areaBbox(p.area) : undefined, limit,
    });
  }

  /**
   * Mətni filtrlərə çevirir və nəticəni yoxlayır: artıq söz heç nə tapmırsa, o söz atılır
   * ("sim kart" → SIM qrupu; "kart" sözü əlavə şərt olmur). `relaxed` bunu bildirir.
   */
  async parse(text: string, lang: Lang, viewer?: AuthUser) {
    const parsed = parseQuery(text, lang);
    let { total } = await this.offers.list(this.toQuery(parsed, 1), viewer);
    let relaxed = false;
    if (!total && parsed.q && (parsed.category || parsed.area)) {
      const dropped = parsed.q;
      parsed.q = '';
      parsed.chips = parsed.chips.filter((c) => c !== `“${dropped}”`);
      total = (await this.offers.list(this.toQuery(parsed, 1), viewer)).total;
      relaxed = true;
    }
    return { ...parsed, total, relaxed };
  }
}
