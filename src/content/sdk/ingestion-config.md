In the SDK, a graph's [ingestion config](#/api/ingestion-config) is written as Python classes. Subclass `BaseEntity` for an entity type and `BaseEdge` for an edge type: the class name becomes the type name, the docstring its description, and each annotated attribute a field. The Python tab of [`PATCH /v1/graphs/{graph_id}/ingestion-config`](#/api/patch-v1-graphs-graph-id-ingestion-config) builds the full config for Alice's graph and saves it with `client.graphs.set_or_update_ingestion_config(graph_id, config)`.

It returns an `IngestionConfigResponse` with the API's fields: `entity_types`, `edge_types`, `edge_type_map`, `excluded_entity_types`, and `instructions`. `get_ingestion_config(graph_id)` returns the same model, and `delete_ingestion_config(graph_id)` returns `None`.

| In the class | Sent as |
|---|---|
| `x: str` (also `int`, `float`, `bool`, `datetime`) | a required field of that type |
| `x: str \| None = None`, or `= Field(None, description=...)` | an optional field (`is_nullable: true`) |
| `x: Literal["a", "b"]`, or a string `Enum` | an `enum` field with those values |
| `x: list[str]` | a list field (`is_list: true`) |

`Field()` may set only `description`. Other defaults, validators, nested models, and using `BaseEntity` or `BaseEdge` themselves raise `MalformedRequestError` when you build the `IngestionConfig`, before anything is sent. Map endpoints and `excluded_entity_types` take classes, or the string `"Entity"` for any entity.

`set_or_update_ingestion_config` merges like the API's PATCH: only the arguments you pass to `IngestionConfig` are sent, and an argument set to `None` clears that part of the stored config. Rule violations the server finds, such as a class named `Episodic`, raise `UnprocessableEntityError`. The example also clears the stored map, whose `Person` and `Company` the new list would leave undefined:

```python
from kairos_sdk import UnprocessableEntityError


class Episodic(BaseEntity):
    """Named like Graphiti's own episode nodes."""

try:
    await client.graphs.set_or_update_ingestion_config(graph_id, IngestionConfig(entity_types=[Episodic], edge_type_map=None))
except UnprocessableEntityError as error:
    print(error.detail)
```

```text
[{'loc': ['body', 'entity_types', 0, 'name'], 'msg': "'Episodic' is reserved by Graphiti", 'type': 'reserved_type_name'}]
```

The SDK has no method for [auto-config](#/api/post-v1-graphs-graph-id-ingestion-config-auto) yet; call `POST /v1/graphs/{graph_id}/ingestion-config/auto` over HTTP.
