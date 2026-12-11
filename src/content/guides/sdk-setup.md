The Python SDK is an async client for the Kairos API. It requires Python 3.13+ and is not on PyPI yet, so install it from GitHub:

```bash
uv add "kairos-sdk @ git+https://github.com/kairos-memory/kairos#subdirectory=sdk"
# or
pip install "kairos-sdk @ git+https://github.com/kairos-memory/kairos#subdirectory=sdk"
```

Create an application and issue an API key in the dashboard, then keep the key private, for example in your `.env`:

```bash
KAIROS_API_KEY=YOUR_API_KEY
```

The SDK does not load `.env` itself; load the environment before running your script, for example with `uv run --env-file .env python your_script.py`. Pass the key explicitly:

```python
import os

from kairos_sdk import AsyncKairos

async with AsyncKairos(api_key=os.environ["KAIROS_API_KEY"]) as client:
    graphs = await client.graphs.list()
```

Graph and episode calls need an active application API key and a graph that application owns. Your backend is responsible for end-user permissions. The SDK does not retry automatically.
