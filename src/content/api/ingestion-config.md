Each graph can store an ingestion config that steers how memories are turned into entities and facts: your own entity and edge types, which edges may join which entities, entity types to skip, and free-text `instructions` for the extraction model. A graph without one uses Graphiti's defaults.

A config is read when a memory request arrives, so a change affects later memories only. Kairos never re-extracts saved memories; a retry uses the graph's current config.

<endpoint: PATCH /v1/graphs/{graph_id}/ingestion-config — Set or update the config>

```bash
curl -X PATCH http://localhost:8000/v1/graphs/8b0e4f6a-2c1d-4e3b-9a57-6d2f1c0b7e94/ingestion-config \
  -H "Authorization: Bearer $KAIROS_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "entity_types": [
      {"name": "Person", "description": "A human mentioned in conversation."},
      {"name": "Company", "description": "A business someone works for."},
      {"name": "City", "description": "A city where a person or office is.",
       "fields": [{"name": "country", "description": "The country the city is in", "type": "str", "is_nullable": true}]}
    ],
    "edge_types": [
      {"name": "WorksAt", "description": "A person is employed by a company.",
       "fields": [{"name": "role", "description": "The job title", "type": "str", "is_nullable": true}]},
      {"name": "LocatedIn", "description": "An office or company is in a city."}
    ],
    "edge_type_map": [
      {"source": "Person", "target": "Company", "edge_types": ["WorksAt"]},
      {"source": "Company", "target": "City", "edge_types": ["LocatedIn"]}
    ],
    "instructions": "Track where people work, their job titles, and which city each office is in."
  }'
```

`200 OK` with the whole stored config. Every field is always present, and every custom field shows all its settings:

```json
{
  "entity_types": [
    {"name": "Person", "description": "A human mentioned in conversation.", "fields": []},
    {"name": "Company", "description": "A business someone works for.", "fields": []},
    {
      "name": "City",
      "description": "A city where a person or office is.",
      "fields": [
        {"name": "country", "description": "The country the city is in", "type": "str",
         "enum_values": null, "is_list": false, "is_nullable": true}
      ]
    }
  ],
  "edge_types": [
    {
      "name": "WorksAt",
      "description": "A person is employed by a company.",
      "fields": [
        {"name": "role", "description": "The job title", "type": "str",
         "enum_values": null, "is_list": false, "is_nullable": true}
      ]
    },
    {"name": "LocatedIn", "description": "An office or company is in a city.", "fields": []}
  ],
  "edge_type_map": [
    {"source": "Person", "target": "Company", "edge_types": ["WorksAt"]},
    {"source": "Company", "target": "City", "edge_types": ["LocatedIn"]}
  ],
  "excluded_entity_types": [],
  "instructions": "Track where people work, their job titles, and which city each office is in."
}
```

PATCH merges into what is stored: a field you leave out keeps its value, a field you send replaces the stored value whole (send the full `entity_types` list to add one type), and `null` resets a field to empty. Unknown keys are rejected.

| Field | Type | Limits | Notes |
|---|---|---|---|
| `entity_types` | array of types | up to 10 | Kinds of entity to extract, besides the generic `Entity` |
| `edge_types` | array of types | up to 10 | Kinds of fact to extract, besides the generic `RELATES_TO` |
| `edge_type_map` | array of `{source, target, edge_types}` | up to 121 entries, 10 edge types each | Which edge types may join which entity types; `Entity` stands for any entity |
| `excluded_entity_types` | array of type names | up to 11 | Entity types to leave out, including `Entity` |
| `instructions` | string | up to 10,000 characters | Extra guidance added to the extraction prompts |

Each type is `{name, description, fields}`. A `name` is letters, digits, and underscores, starting with a letter or underscore, up to 64 characters, and unique across entity and edge types; a `description` is up to 1,000 characters and tells the model when to use the type. A type has up to 10 `fields`:

| Field setting | Type | Default | Notes |
|---|---|---|---|
| `name` | string | required | Starts with a letter; not a name Graphiti already uses, such as `name` or `summary` |
| `description` | string | `""` | Tells the model what to put in the field |
| `type` | string | required | `str`, `int`, `float`, `bool`, `datetime`, or `enum` |
| `enum_values` | array of strings | `null` | Required for `enum` (up to 50 values, 100 characters each), and only for `enum` |
| `is_list` | boolean | `false` | Holds a list of values |
| `is_nullable` | boolean | `false` | Leave `false` and the field is required: a memory whose extraction cannot fill it fails |

Prefer types without fields, with clear descriptions and `instructions`. In our tests, custom fields raised input tokens per memory by about 1.6–1.8× without improving recall, and a required field that the text does not mention fails the memory with `422`:

```json
{
  "detail": [
    {"loc": ["record", "entity_types", 2, "fields", 0], "msg": "...", "type": "extracted_attribute_invalid"}
  ],
  "episode_id": "c41f0a2e-...",
  "status": "failed"
}
```

A config that breaks a rule returns `422` with one entry per problem. `loc` starts with `body` when the problem is in what you sent, or `record` when it is in the stored config the patch was merged into:

```json
{
  "detail": [
    {"loc": ["body", "entity_types", 0, "name"], "msg": "'Episodic' is reserved by Graphiti", "type": "reserved_type_name"}
  ]
}
```

| `type` | Cause |
|---|---|
| `reserved_type_name` | A type named `Entity`, `Episodic`, `Community`, `Saga`, `RELATES_TO`, `BaseEntity`, or `BaseEdge` |
| `duplicate_type_name` | Two types with the same name |
| `undefined_entity_type` | An `edge_type_map` endpoint or excluded type that is not defined |
| `undefined_edge_type` | An `edge_type_map` edge type that is not defined |
| `reserved_field_name` | A field named like one of Graphiti's own entity or edge fields |
| `duplicate_field_name` | Two fields with the same name in one type |
| `invalid_field_name` | A field name Python models cannot use, such as `schema` |

<endpoint: GET /v1/graphs/{graph_id}/ingestion-config — Read the config>

Returns the stored config in the shape above. A graph without one returns the empty config:

```json
{"entity_types": [], "edge_types": [], "edge_type_map": [], "excluded_entity_types": [], "instructions": null}
```

<endpoint: DELETE /v1/graphs/{graph_id}/ingestion-config — Clear the config>

`204 No Content`, even if there was nothing to clear. Later memories use Graphiti's defaults.

### Auto-config

<endpoint: POST /v1/graphs/{graph_id}/ingestion-config/auto — Propose a config from recent memories>

A model reviews the graph's most recent succeeded memories and proposes entity types, edge types, excluded types, and `instructions`. It never changes `edge_type_map`, and it only proposes types without fields. By default the proposal is tested before it is saved: the sample is extracted with the current and the proposed config, and a model judges which facts are better. The proposal is kept only if no extraction fails, it loses no more than 15% of the facts, and the judge prefers it (a tie is enough for a graph with no config yet).

```bash
curl -X POST http://localhost:8000/v1/graphs/8b0e4f6a-2c1d-4e3b-9a57-6d2f1c0b7e94/ingestion-config/auto \
  -H "Authorization: Bearer $KAIROS_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"apply": false, "sample_size": 10}'
```

| Field | Type | Default | Notes |
|---|---|---|---|
| `apply` | boolean | `true` | Save an accepted proposal; `false` only previews it |
| `sample_size` | integer | `10` | 1–20 recent succeeded memories to review |
| `gate` | boolean | `true` | Test the proposal against the current config before accepting it |

The body is optional. The response says what happened and carries the config, saved if it was applied, otherwise the proposal:

```json
{
  "applied": false,
  "accepted": true,
  "reverted": false,
  "changed": true,
  "reason": "...",
  "episodes_reviewed": 10,
  "gate": {"passed": true, "attempts": 1, "old_facts": 21, "new_facts": 24, "new_better": 5, "old_better": 2, "tie": 3},
  "config": {"entity_types": ["..."], "edge_types": ["..."], "edge_type_map": [], "excluded_entity_types": [], "instructions": "..."}
}
```

`gate` is `null` when the test did not run, and `reverted: true` means the proposal was rejected. It returns `409` when the graph's config has types with fields (checked before any model call), when the graph has no succeeded memories yet, or when a review of the same graph is already running; `502` when the model or Neo4j fails.

With `KAIROS_AUTO_CONFIG=1` on the server, the same review runs in the background, applied and gated, after a graph's 5th and 10th succeeded memories. Graphs whose config has fields are skipped.
