"""Keep the backend tests independent of configured model providers."""

import os

# Set these before any test imports the application: dotenv does not overwrite
# existing environment values. The unsupported URL scheme prevents even a
# local readiness probe from opening a connection (including through a proxy).
# Tests which exercise a model use explicit mocks.
os.environ["GROQ_API_KEY"] = ""
os.environ["OLLAMA_BASE_URL"] = "disabled://test/v1"
