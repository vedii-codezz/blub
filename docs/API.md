# API

## MVP: no API
No backend. State is read/written through the in-app `SaveStore` interface (localStorage).

```ts
interface SaveStore {
  load(): Promise<Save | null>;
  save(data: Save): Promise<void>;
}
```

## Later: GitHub Gist sync (TODO, details unconfirmed)
Called directly from the browser against GitHub's REST API. Auth method is TODO (personal access token with `gist` scope pasted by user is the assumed simplest option; OAuth would need a server).

| Purpose | Method | Path | Request | Response |
|---|---|---|---|---|
| Create save gist | POST | `https://api.github.com/gists` | `{ "public": false, "files": { "blub-save.json": { "content": "<Save JSON>" } } }` | `201` gist object, store `id` |
| Read save | GET | `https://api.github.com/gists/{id}` | none | `200` gist; parse `files["blub-save.json"].content` |
| Update save | PATCH | `https://api.github.com/gists/{id}` | `{ "files": { "blub-save.json": { "content": "<Save JSON>" } } }` | `200` gist |

Headers: `Authorization: Bearer <token>`, `Accept: application/vnd.github+json`.

## TODO (later)
- Token storage and security (localStorage is readable by any script on the origin).
- Conflict rule between local and Gist saves (assumed: newest `pet.lastUpdated` wins).
- Rate limits and error UX; always fall back to localStorage on failure.
