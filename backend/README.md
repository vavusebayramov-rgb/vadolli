# Vadolli API (NestJS)

Ətraflı: kökdəki [README.md](../README.md) və [CLAUDE.md](../CLAUDE.md).

```bash
npm install
# .env → DATABASE_URL=<Supabase Session pooler linki>
npm run build && npm start        # http://localhost:3000/api/docs
```

```
src/
├── main.ts / bootstrap.ts       # Nest qurulumu (helmet, CORS, validation, Swagger)
├── app.module.ts                # modulların siyahısı — yeni modulu bura əlavə et
├── config/env.ts                # DATABASE_URL + standart dəyərlər
├── database/                    # data-source, migrasiyalar (avtomatik işləyir)
├── common/                      # axtarış normallaşdırması, xəta filtri, dekoratorlar
├── cli/moderator.ts             # npm run moderator:grant -- <ad>
└── modules/
    ├── auth/        users/      settings/
    ├── offers/      moderation/ reports/
    └── meta/        health/
```
