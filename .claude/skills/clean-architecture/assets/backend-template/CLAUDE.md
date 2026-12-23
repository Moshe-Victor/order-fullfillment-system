# CLAUDE.md

@AGENTS.md

## Claude-specific notes

- `AGENTS.md` (imported above) is the single source of truth for architecture, conventions and commands. Update it there, not here, so other agents stay in sync.
- Before creating a file, look at its sibling files in the same layer and match their structure, naming and header comment style.
- When adding a use case or repository, always create the domain interface first, then the infrastructure implementation, then the use case that depends only on the interface (DIP), and finally the tests that mirror each file.
- If a requested change would make an inner layer import an outer one, stop and propose a DIP-based alternative instead.
