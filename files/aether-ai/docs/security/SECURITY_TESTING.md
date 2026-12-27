# Security Testing
| Test | When |
|---|---|
| Secret, dependency and static scans | every PR |
| Authorisation and isolation matrix | every PR |
| Upload abuse (bombs, wrong types) | release |
| Prompt-injection suite | prompt or model change |
| Dynamic scan on staging | release |
| Independent penetration test | before launch, then yearly |

Block release on any cross-tenant data leak or unresolved critical finding.
