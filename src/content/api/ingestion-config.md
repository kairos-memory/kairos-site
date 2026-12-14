Each graph can store an ingestion config that steers how memories are turned into entities and facts. A graph without one uses Graphiti's defaults: generic entities joined by generic facts.

A config is read when a memory request arrives, so a change affects later memories only. Kairos never re-extracts saved memories; a retry uses the graph's current config.

### What a config can set

| Field | Type | Limits | What it does |
|---|---|---|---|
| `entity_types` | array of types | up to 10 | Kinds of entity to extract, such as `Person` or `Company`, besides the generic `Entity` |
| `edge_types` | array of types | up to 10 | Kinds of fact to extract between entities, such as `WorksAt`, besides the generic `RELATES_TO` |
| `edge_type_map` | array of `{source, target, edge_types}` | up to 121 entries, 10 edge types each | Which edge types may join which entity types; `Entity` stands for any entity |
| `excluded_entity_types` | array of type names | up to 11 | Entity types to leave out, including `Entity` |
| `instructions` | string or null | up to 10,000 characters | Extra guidance added to the extraction prompts |

Each type is `{name, description, fields}`. A `name` is letters, digits, and underscores, starting with a letter or underscore, up to 64 characters, and unique across entity and edge types. A `description`, up to 1,000 characters, tells the model when to use the type. A type can have up to 10 `fields`, values extracted for each entity or fact of that type:

| Field setting | Type | Default | Notes |
|---|---|---|---|
| `name` | string | required | Starts with a letter; not a name Graphiti already uses, such as `name` or `summary` |
| `description` | string | `""` | Tells the model what to put in the field |
| `type` | string | required | `str`, `int`, `float`, `bool`, `datetime`, or `enum` |
| `enum_values` | array of strings | `null` | Required for `enum` (up to 50 values, 100 characters each), and only for `enum` |
| `is_list` | boolean | `false` | Holds a list of values |
| `is_nullable` | boolean | `false` | Leave `false` and the field is required: a memory whose extraction cannot fill it fails |

Prefer types without fields, with clear descriptions and `instructions`. In our tests, custom fields raised input tokens per memory by about 1.6–1.8× without improving recall, and a required field that the text does not mention fails the memory with `422`:

```json title=Saving a memory · 422
{
  "detail": [
    {"loc": ["record", "entity_types", 2, "fields", 0], "msg": "...", "type": "extracted_attribute_invalid"}
  ],
  "episode_id": "c41f0a2e-7b9d-4c63-8e15-0d6a2b7f9e38",
  "status": "failed"
}
```

<endpoint: PATCH /v1/graphs/{graph_id}/ingestion-config — Set or update the config>

Merges the body into the stored config and returns the result. A field you leave out keeps its value; a field you send replaces the stored value whole, so send the full `entity_types` list to add one type; `null` resets a field to empty. Unknown keys are rejected.

#### Path parameters

| Parameter | Type | Notes |
|---|---|---|
| `graph_id` | UUID | A graph the application owns |

#### Request body

Any of the five fields under [What a config can set](#/api/what-a-config-can-set), all optional.

#### Responses

| Status | When | Body |
|---|---|---|
| `200` | The merged config was saved | The whole stored config |
| `401` | Missing, invalid, or revoked API key | `{"detail": "Invalid API key"}` |
| `404` | No such graph, or another application's graph | `{"detail": "Graph not found"}` |
| `422` | The merged config breaks a rule (see the table below), or a limit or type is wrong | A list of problems |
| `503` | Postgres is unavailable | `{"detail": "Postgres unavailable"}` |

#### Example

This config, for Alice's graph, extracts people, companies, and cities, where people work and in what role, and which city each office is in:

```bash tab=cURL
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

```python tab=Python
from pydantic import Field

from kairos_sdk import BaseEdge, BaseEntity, IngestionConfig


class Person(BaseEntity):
    """A human mentioned in conversation."""


class Company(BaseEntity):
    """A business someone works for."""


class City(BaseEntity):
    """A city where a person or office is."""
    country: str | None = Field(None, description="The country the city is in")


class WorksAt(BaseEdge):
    """A person is employed by a company."""
    role: str | None = Field(None, description="The job title")


class LocatedIn(BaseEdge):
    """An office or company is in a city."""


config = IngestionConfig(
    entity_types=[Person, Company, City],
    edge_types=[WorksAt, LocatedIn],
    edge_type_map={(Person, Company): [WorksAt], (Company, City): [LocatedIn]},
    instructions="Track where people work, their job titles, and which city each office is in.",
)
stored = await client.graphs.set_or_update_ingestion_config("8b0e4f6a-2c1d-4e3b-9a57-6d2f1c0b7e94", config)
```

```json title=Response · 200 OK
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

Every field is always present in the response, and every custom field shows all its settings. In Python, a class's name becomes the type name and its docstring the description; the [SDK's ingestion config](#/sdk/ingestion-config) lists how annotations become fields.

To change one part later, send only that part. This adds a rule to the instructions and leaves the types and map as they are:

```bash tab=cURL
curl -X PATCH http://localhost:8000/v1/graphs/8b0e4f6a-2c1d-4e3b-9a57-6d2f1c0b7e94/ingestion-config \
  -H "Authorization: Bearer $KAIROS_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"instructions": "Track where people work, their job titles, and which city each office is in. Ignore small talk."}'
```

```python tab=Python
await client.graphs.set_or_update_ingestion_config(
    "8b0e4f6a-2c1d-4e3b-9a57-6d2f1c0b7e94",
    IngestionConfig(instructions="Track where people work, their job titles, and which city each office is in. Ignore small talk."),
)
```

#### Rule errors

A config that breaks a rule returns `422` with one entry per problem. `loc` starts with `body` when the problem is in what you sent, or `record` when it is in the stored config the patch was merged into:

```json title=Response · 422 Unprocessable Entity
{
  "detail": [
    {"loc": ["body", "entity_types", 0, "name"], "msg": "'Episodic' is reserved by Graphiti", "type": "reserved_type_name"}
  ]
}
```

| `type` | Cause |
|---|---|
| `reserved_type_name` | An entity type named `Entity`, `Episodic`, `Community`, `Saga`, or `BaseEntity`, or an edge type named `RELATES_TO` or `BaseEdge` |
| `duplicate_type_name` | Two types with the same name |
| `undefined_entity_type` | An `edge_type_map` endpoint or excluded type that is not defined |
| `undefined_edge_type` | An `edge_type_map` edge type that is not defined |
| `reserved_field_name` | A field named like one of Graphiti's own entity or edge fields |
| `duplicate_field_name` | Two fields with the same name in one type |
| `invalid_field_name` | A field name Python models cannot use, such as `schema` |

<endpoint: GET /v1/graphs/{graph_id}/ingestion-config — Read the config>

#### Path parameters

| Parameter | Type | Notes |
|---|---|---|
| `graph_id` | UUID | A graph the application owns |

#### Responses

| Status | When | Body |
|---|---|---|
| `200` | The application owns the graph | The stored config, or the empty config |
| `401` | Missing, invalid, or revoked API key | `{"detail": "Invalid API key"}` |
| `404` | No such graph, or another application's graph | `{"detail": "Graph not found"}` |
| `503` | Postgres is unavailable | `{"detail": "Postgres unavailable"}` |

#### Example

```bash tab=cURL
curl http://localhost:8000/v1/graphs/8b0e4f6a-2c1d-4e3b-9a57-6d2f1c0b7e94/ingestion-config \
  -H "Authorization: Bearer $KAIROS_API_KEY"
```

```python tab=Python
config = await client.graphs.get_ingestion_config("8b0e4f6a-2c1d-4e3b-9a57-6d2f1c0b7e94")
```

A configured graph returns the same shape as the PATCH response. A graph without a config returns:

```json title=Response · 200 OK
{"entity_types": [], "edge_types": [], "edge_type_map": [], "excluded_entity_types": [], "instructions": null}
```

<endpoint: DELETE /v1/graphs/{graph_id}/ingestion-config — Clear the config>

Later memories use Graphiti's defaults. It succeeds even when there was nothing to clear.

#### Path parameters

| Parameter | Type | Notes |
|---|---|---|
| `graph_id` | UUID | A graph the application owns |

#### Responses

| Status | When | Body |
|---|---|---|
| `204` | The config is cleared | None |
| `401` | Missing, invalid, or revoked API key | `{"detail": "Invalid API key"}` |
| `404` | No such graph, or another application's graph | `{"detail": "Graph not found"}` |
| `503` | Postgres is unavailable | `{"detail": "Postgres unavailable"}` |

#### Example

```bash tab=cURL
curl -X DELETE http://localhost:8000/v1/graphs/8b0e4f6a-2c1d-4e3b-9a57-6d2f1c0b7e94/ingestion-config \
  -H "Authorization: Bearer $KAIROS_API_KEY"
```

```python tab=Python
await client.graphs.delete_ingestion_config("8b0e4f6a-2c1d-4e3b-9a57-6d2f1c0b7e94")
```

<endpoint: POST /v1/graphs/{graph_id}/ingestion-config/auto — Propose a config from recent memories>

A model reviews the graph's most recent succeeded memories and proposes entity types, edge types, excluded types, and `instructions`. It never changes `edge_type_map`, and it only proposes types without fields.

By default the proposal is tested before it is saved: the sample is extracted with the current and the proposed config, and a model judges which facts are better. The proposal is kept only if no extraction fails, it loses no more than 15% of the facts, and the judge prefers it; a tie is enough for a graph with no config yet.

#### Path parameters

| Parameter | Type | Notes |
|---|---|---|
| `graph_id` | UUID | A graph the application owns |

#### Request body

The body is optional.

| Field | Type | Required | Default | Notes |
|---|---|---|---|---|
| `apply` | boolean | no | `true` | Save an accepted proposal; `false` only previews it |
| `sample_size` | integer | no | `10` | 1–20 recent succeeded memories to review |
| `gate` | boolean | no | `true` | Test the proposal against the current config before accepting it |

#### Responses

| Status | When | Body |
|---|---|---|
| `200` | The review ran, whether or not the proposal was accepted | The outcome and a config |
| `401` | Missing, invalid, or revoked API key | `{"detail": "Invalid API key"}` |
| `404` | No such graph, or another application's graph | `{"detail": "Graph not found"}` |
| `409` | The config has types with fields (checked before any model call), the graph has no succeeded memories, or a review of the graph is already running | `{"detail"}` |
| `422` | A value out of range, or an unknown field | A list of problems |
| `502` | The model or Neo4j failed | `{"detail"}` |
| `503` | Postgres is unavailable | `{"detail"}` |

#### Example

The SDK has no method for this route yet, so call it over HTTP. This previews a proposal without saving it:

```bash tab=cURL
curl -X POST http://localhost:8000/v1/graphs/8b0e4f6a-2c1d-4e3b-9a57-6d2f1c0b7e94/ingestion-config/auto \
  -H "Authorization: Bearer $KAIROS_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"apply": false, "sample_size": 10}'
```

```json title=Response · 200 OK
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

| Field | Notes |
|---|---|
| `applied` | The proposal was saved to the graph |
| `accepted` | The model produced a valid proposal and, when `gate` is on, it passed the test |
| `reverted` | The proposal was invalid or failed the test, so the config was left as it was |
| `changed` | The accepted proposal differs from the current config |
| `reason` | Why it was accepted or rejected |
| `episodes_reviewed` | How many memories the model read |
| `gate` | The test's counts, or `null` when it did not run. A failed proposal is revised and tested once more, so `attempts` is 1 or 2 |
| `config` | The saved config if `applied`, the proposal if previewed, or the current config if rejected |

One request makes many model calls (with the test on, about two extraction calls per sampled memory for each config, plus the proposal and the judging) and can take minutes. If the graph's config changes while the review runs, the review does not save, and `reason` says so.

With `KAIROS_AUTO_CONFIG=1` on the server, the same review runs in the background, applied and tested, after a graph's 5th and 10th succeeded memories. Graphs whose config has fields are skipped.
