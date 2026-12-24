# Security

Please report vulnerabilities privately through
[GitHub security advisories](https://github.com/Senci/hermes-epeios/security/advisories/new), not in public issues. You
get an answer within a week. Fixes go to the latest release.

Reports about generated projects are welcome too: an insecure default in a template affects everyone who used it.

## Scope

- The generator writes files into a directory the user names, and refuses to write through symbolic
  links that lead out of it.
- The templates are meant to be safe by default: a content security policy without inline scripts, session cookies that
  scripts cannot read, row level security on every table, closed AI endpoints.
- Vulnerabilities in dependencies belong to their projects. Tell us if a pinned version is affected.
