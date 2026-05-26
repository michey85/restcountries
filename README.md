# RESTCountries API — Node.js/TypeScript клон

Точный клон [RESTCountries API](https://restcountries.com), версий **v2** и **v3.1**, реализованный на Node.js, TypeScript и Express. Все 250 объектов стран хранятся в памяти — база данных не требуется.

## Требования

- Node.js 20+
- npm 9+

## Быстрый старт

```bash
npm install
npm run dev        # запускает v3.1 (по умолчанию)
npm run dev:v2     # запускает v2
npm run dev:v3.1   # запускает v3.1 (явный вызов)
```

Сервер стартует на `http://localhost:3000`.

Порт можно изменить через переменную окружения `PORT`:

```bash
PORT=8080 npm run dev:v2
```

## Скрипты

| Команда | Описание |
|---------|----------|
| `npm run dev` | Dev-сервер v3.1 с горячей перезагрузкой (`tsx watch`) |
| `npm run dev:v2` | Dev-сервер v2 с горячей перезагрузкой |
| `npm run dev:v3.1` | Dev-сервер v3.1 с горячей перезагрузкой (явный вызов) |
| `npm run build` | Компиляция TypeScript в `dist/` |
| `npm start` | Запуск скомпилированного сервера v3.1 |
| `npm run start:v2` | Запуск скомпилированного сервера v2 |
| `npm run start:v3.1` | Запуск скомпилированного сервера v3.1 (явный вызов) |
| `npm test` | Запуск всех тестов (unit + integration, обе версии) |
| `npm run test:watch` | Тесты в режиме наблюдения |

## Версии API

Обе версии работают изолированно — запускается только одна за раз.

| Версия | Префикс | Команда запуска |
|--------|---------|-----------------|
| v2 | `/v2/...` | `npm run dev:v2` |
| v3.1 | `/v3.1/...` | `npm run dev:v3.1` |

---

## Справочник API v3.1

Все эндпоинты расположены под `/v3.1`. Каждый поддерживает параметр `?fields=` для выборки полей.

### Получить все страны

```
GET /v3.1/all
GET /v3.1/all?fields=name,capital,region
```

### Поиск по названию

```
GET /v3.1/name/{name}
GET /v3.1/name/germany
GET /v3.1/name/Germany?fullText=true
```

Частичное совпадение без учёта регистра по общему и официальному названию. `?fullText=true` — точное совпадение.

### Поиск по коду страны

```
GET /v3.1/alpha/{code}
GET /v3.1/alpha/de
GET /v3.1/alpha/DEU
GET /v3.1/alpha/276
```

Принимает коды `cca2`, `cca3`, `ccn3` или `cioc`.

### Поиск по нескольким кодам

```
GET /v3.1/alpha?codes={code},{code},...
GET /v3.1/alpha?codes=us,gb,de
```

### Поиск по валюте

```
GET /v3.1/currency/{currency}
GET /v3.1/currency/eur
GET /v3.1/currency/dollar
```

### Поиск по демониму

```
GET /v3.1/demonym/{demonym}
GET /v3.1/demonym/german
```

### Поиск по языку

```
GET /v3.1/lang/{language}
GET /v3.1/lang/arabic
GET /v3.1/lang/deu
```

### Поиск по столице

```
GET /v3.1/capital/{capital}
GET /v3.1/capital/berlin
```

### Поиск по региону

```
GET /v3.1/region/{region}
GET /v3.1/region/europe
```

Доступные регионы: `Africa`, `Americas`, `Antarctic`, `Asia`, `Europe`, `Oceania`.

### Поиск по субрегиону

```
GET /v3.1/subregion/{subregion}
GET /v3.1/subregion/western europe
```

### Поиск по переводу названия

```
GET /v3.1/translation/{translation}
GET /v3.1/translation/deutschland
```

### Фильтр по статусу независимости

```
GET /v3.1/independent?status=true
GET /v3.1/independent?status=false
```

---

## Справочник API v2

Все эндпоинты расположены под `/v2`. Каждый поддерживает параметр `?fields=`.

### Получить все страны

```
GET /v2/all
```

### Поиск по названию

```
GET /v2/name/{name}
GET /v2/name/germany
GET /v2/name/Germany?fullText=true
```

### Поиск по коду страны

```
GET /v2/alpha/{code}         → один объект
GET /v2/alpha/de
GET /v2/alpha/DEU
```

Принимает `alpha2Code` или `alpha3Code`.

### Поиск по нескольким кодам

```
GET /v2/alpha?codes={code};{code};...    (разделитель — точка с запятой)
GET /v2/alpha?codes=us;gb;de
```

### Поиск по валюте

```
GET /v2/currency/{currency}
GET /v2/currency/eur
```

### Поиск по языку

```
GET /v2/lang/{language}
GET /v2/lang/deu
GET /v2/lang/de
```

Совпадение по `iso639_1`, `iso639_2` или названию языка.

### Поиск по столице

```
GET /v2/capital/{capital}
GET /v2/capital/berlin
```

### Поиск по региону

```
GET /v2/region/{region}
GET /v2/region/europe
```

### Поиск по субрегиону

```
GET /v2/subregion/{subregion}
GET /v2/subregion/central europe
```

### Поиск по телефонному коду

```
GET /v2/callingcode/{callingcode}
GET /v2/callingcode/49
```

---

## Различия между v2 и v3.1

| Поле | v3.1 | v2 |
|------|------|-----|
| `name` | `{ common, official, nativeName }` | строка |
| `capital` | `string[]` (массив) | строка |
| `currencies` | `{ EUR: { name, symbol } }` (словарь) | `[{ code, name, symbol }]` (массив) |
| `languages` | `{ deu: "German" }` (словарь) | `[{ iso639_1, iso639_2, name }]` (массив) |
| Код вызова | объект `idd` | `callingCodes: string[]` |
| Коды alpha | `cca2`, `cca3`, `ccn3` | `alpha2Code`, `alpha3Code`, `numericCode` |
| `/alpha/:code` | возвращает массив | возвращает один объект |
| `?codes=` | через запятую | через точку с запятой |
| Только в v2 | — | `/callingcode` |
| Только в v3.1 | `/translation`, `/demonym`, `/independent` | — |

---

## Фильтрация полей

Все эндпоинты принимают параметр `?fields=` для возврата только выбранных полей:

```
GET /v3.1/all?fields=name,capital,region,population
GET /v2/all?fields=name,capital,region
```

---

## Формат ответа

**Успех** — массив объектов стран (v3.1):

```json
[
  {
    "name": {
      "common": "Germany",
      "official": "Federal Republic of Germany",
      "nativeName": { "deu": { "official": "Bundesrepublik Deutschland", "common": "Deutschland" } }
    },
    "cca2": "DE",
    "cca3": "DEU",
    "region": "Europe",
    "capital": ["Berlin"],
    "population": 83240525
  }
]
```

**Успех** — объект страны (v2, `/alpha/:code`):

```json
{
  "name": "Germany",
  "alpha2Code": "DE",
  "alpha3Code": "DEU",
  "capital": "Berlin",
  "currencies": [{ "code": "EUR", "name": "Euro", "symbol": "€" }],
  "callingCodes": ["49"]
}
```

**Ошибка**:

```json
{ "status": 404, "message": "Not Found" }
{ "status": 400, "message": "Bad Request" }
```

---

## Структура проекта

```
src/
├── v2/
│   ├── data/
│   │   └── countries-v2.json     # 250 объектов стран (v2)
│   ├── types/
│   │   └── country.ts            # TypeScript-интерфейсы v2
│   ├── services/
│   │   └── country.service.ts    # Логика поиска (синглтон)
│   ├── routes/
│   │   ├── index.ts
│   │   ├── all.route.ts
│   │   ├── name.route.ts
│   │   ├── alpha.route.ts
│   │   ├── currency.route.ts
│   │   ├── lang.route.ts
│   │   ├── capital.route.ts
│   │   ├── region.route.ts
│   │   ├── subregion.route.ts
│   │   └── callingcode.route.ts
│   ├── app.ts                    # Express-приложение v2
│   └── server.ts                 # Точка входа v2
├── data/
│   └── countries.json            # 250 объектов стран (v3.1)
├── types/
│   └── country.ts                # TypeScript-интерфейсы v3.1
├── services/
│   └── country.service.ts        # Логика поиска v3.1 (синглтон)
├── middleware/
│   ├── fieldFilter.ts            # Обработка параметра ?fields=
│   └── errorHandler.ts           # Ответы 404 / 500
├── routes/                       # Маршруты v3.1
│   ├── index.ts
│   └── ...
├── app.ts                        # Express-приложение v3.1
└── server.ts                     # Точка входа v3.1
tests/
├── unit/
│   ├── country.service.test.ts   # Unit-тесты v3.1
│   └── v2/
│       └── country.service.test.ts  # Unit-тесты v2
└── integration/
    ├── routes.test.ts            # Интеграционные тесты v3.1
    └── v2/
        └── routes.test.ts        # Интеграционные тесты v2
```

## Источник данных

Данные стран получены из [репозитория restcountries на GitLab](https://gitlab.com/restcountries/restcountries) (датасеты v2 и v3.1), лицензия [Mozilla Public License 2.0](https://www.mozilla.org/en-US/MPL/2.0/).
