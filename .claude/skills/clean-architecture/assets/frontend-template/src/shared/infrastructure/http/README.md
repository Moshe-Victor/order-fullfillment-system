# HTTP for Infrastructure

This is where the helpers that HTTP repositories share live, such as `fetchJson`, which maps error responses to the shared domain errors.

The `fetch` function is injected, so repositories can be tested with a fake instead of a real network.
