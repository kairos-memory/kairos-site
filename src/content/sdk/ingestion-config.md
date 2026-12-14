In the SDK, a graph's [ingestion config](#/api/ingestion-config) is written as Python classes. Subclass `BaseEntity` for an entity type and `BaseEdge` for an edge type: the class name becomes the type name, the docstring its description, and each annotated attribute a field. This is the same config as the API example, for Alice's graph:

```python
import os

from pydantic import Field

from kairos_sdk import AsyncKairos, BaseEdge, BaseEntity, IngestionConfig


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

async with AsyncKairos(api_key=os.environ["KAIROS_API_KEY"]) as client:
    stored = await client.graphs.set_or_update_ingestion_config(graph_id, config)
    print([t.name for t in stored.entity_types])
```

```text
['Person', 'Company', 'City']
```

`stored` is an `IngestionConfigResponse` with the API's fields: `entity_types`, `edge_types`, `edge_type_map`, `excluded_entity_types`, and `instructions`. `get_ingestion_config(graph_id)` returns the same model, and `delete_ingestion_config(graph_id)` returns `None`.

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

The SDK has no method for [auto-config](#/api/ingestion-config) yet; call `POST /v1/graphs/{graph_id}/ingestion-config/auto` over HTTP.
