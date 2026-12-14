# DATA_MODEL

## Entities
| Entity | Purpose | Stored |
|---|---|---|
| `Save` | Versioned wrapper around everything persisted | localStorage key `blub.save` |
| `Pet` | Blub's state | inside `Save` |
| `Needs` | hunger, fun, cleanliness, energy | embedded in `Pet` |
| `Settings` | Player preferences | inside `Save` |
| `Mood` | Derived from `Needs` + `sleeping`; **not stored** | computed |

## Relationships
- `Save` 1 — 1 `Pet` (single pet per save).
- `Pet` 1 — 1 `Needs` (embedded).
- `Save` 1 — 1 `Settings`.

## Fields
**Save**
| Field | Type | Notes |
|---|---|---|
| `version` | number | Schema version, starts at 1 |
| `pet` | Pet | |
| `settings` | Settings | |

**Pet**
| Field | Type | Notes |
|---|---|---|
| `name` | string | Default `"Blub"` |
| `needs` | Needs | |
| `sleeping` | boolean | |
| `lastUpdated` | number | Epoch ms up to which decay has been applied; used for catch-up |
| `createdAt` | number | Epoch ms |

**Needs** (each number 0–100, 100 = best)
| Field | Type |
|---|---|
| `hunger` | number (100 = full) |
| `fun` | number |
| `cleanliness` | number |
| `energy` | number |

**Settings**
| Field | Type | Notes |
|---|---|---|
| `reducedMotion` | boolean | Optional. Motion is reduced if this is true or the OS asks for it |
| `gist` | object \| null | TODO (later): `{ gistId }`. Token handling TODO; do not store plain-text without a decision |

**Mood** (enum): `happy | content | hungry | bored | dirty | sleepy | sad | sleeping`

## Schema (JSON Schema)
```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "type": "object",
  "required": ["version", "pet", "settings"],
  "properties": {
    "version": { "const": 1 },
    "pet": {
      "type": "object",
      "required": ["name", "needs", "sleeping", "lastUpdated", "createdAt"],
      "properties": {
        "name": { "type": "string", "maxLength": 20 },
        "needs": {
          "type": "object",
          "required": ["hunger", "fun", "cleanliness", "energy"],
          "additionalProperties": false,
          "properties": {
            "hunger": { "type": "number", "minimum": 0, "maximum": 100 },
            "fun": { "type": "number", "minimum": 0, "maximum": 100 },
            "cleanliness": { "type": "number", "minimum": 0, "maximum": 100 },
            "energy": { "type": "number", "minimum": 0, "maximum": 100 }
          }
        },
        "sleeping": { "type": "boolean" },
        "lastUpdated": { "type": "integer" },
        "createdAt": { "type": "integer" }
      }
    },
    "settings": {
      "type": "object",
      "properties": {
        "reducedMotion": { "type": "boolean" },
        "gist": { "type": ["object", "null"] }
      }
    }
  }
}
```

## Rules
- Validate on load; if invalid or missing, create a fresh pet (never crash).
- Clamp all needs to 0–100 after every change.
- Button and tap-to-pet cooldowns, the running action pose, the snack-catch round and the time slept so far are not saved. After a reload the 30 s sleep minimum starts again.
- Bump `version` and add a migration when the shape changes.
- Same JSON is the Gist file content later (`blub-save.json`).

## Companion storage
No pet data. `Save` is the website game's only.

| Key | Value | Where |
|---|---|---|
| `blub.companion.place` | `{ x }`, 0–1: share of the width | `localStorage` (script) or `chrome.storage.local` (extension) |
| `blub.companion.prefs` | `{ hidden: boolean, hiddenSites: string[], size: "s" \| "m" \| "l", silliness: "low" \| "normal" \| "high", chatty: "off" \| "rarely" \| "often", followCursor: boolean, props: boolean }` | extension only |

`hiddenSites` holds hostnames. Anything invalid falls back to shown, size `m`, silliness `normal`, chatty `rarely`, followCursor `true`, props `true`.
