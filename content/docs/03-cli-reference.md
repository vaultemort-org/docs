---
group: CLI Reference
navSource: cli
---
## CLI Reference {#cli-reference nav="none"}

:::cli cli-generate-admin root vaultemort generate-admin
Generate a new root identity (without `VAULTEMORT_TOKEN`) or a delegated admin identity inheriting the current root and mesh topic.

```sh
vaultemort generate-admin
```
:::

:::cli cli-generate-member-id admin vaultemort generate-member-id
Generate a member node identity sharing the configured root and mesh topic.

| Flag | Description |
| --- | --- |
| `--add-to <PATH>` | Grant the newly generated member read access to `PATH` in the same step. |

```sh
vaultemort generate-member-id --add-to /app/
```
:::

:::cli cli-admins root vaultemort admins / add-admin / remove-admin
List authorized admin node IDs, enroll a delegated admin, or revoke one and re-encrypt affected secrets.

```sh
vaultemort admins
vaultemort add-admin <ADMIN_ID>
vaultemort remove-admin <ADMIN_ID>
```
:::

:::cli cli-members admin vaultemort members / add-member / remove-member
List member grants by path, grant read access to a directory path, or revoke access and re-encrypt affected secrets.

```sh
vaultemort members
vaultemort add-member /app/ <MEMBER_ID>
vaultemort remove-member /app/ <MEMBER_ID>
```
:::

:::cli cli-publish admin vaultemort publish
Apply secret and grant mutations in order, commit one signed revision, and wait for peer confirmation.

| Flag | Description |
| --- | --- |
| `--set <PATH> <VALUE>` | Set or update a secret path (repeatable). |
| `--delete <PATH>` | Remove a secret path (repeatable). |
| `--add-member <PATH> <ID>` | Grant a member read access to a path. |
| `--remove-member <PATH> <ID>` | Revoke a member's grant and re-encrypt affected secrets. |
| `--no-confirm` | Broadcast without waiting for a peer confirmation. |
| `--check-timeout <DUR>` | Global option overriding the 20s confirmation/sync check timeout (also `VAULTEMORT_CHECK_TIMEOUT`). |

```sh
vaultemort publish --set /app/DB_URL "postgres://..." --delete /app/OLD_KEY
```
:::

:::cli cli-delete admin vaultemort delete
Delete a single secret path, commit the signed vault, and broadcast it.

```sh
vaultemort delete /app/OLD_KEY
```
:::

:::cli cli-secrets member vaultemort secrets
List readable secret paths without printing secret values.

```sh
vaultemort secrets
```
:::

:::cli cli-get member vaultemort get
Write the exact decrypted secret bytes to stdout.

| Flag | Description |
| --- | --- |
| `--sync` | Synchronize the local replica once with a peer before reading. |
| `--peers <PEERS>` | Comma-separated seed peers (`<ID>`, `<ID@IP:port>`, `<IP>`, or `<IP:port>`). |

```sh
vaultemort get --sync --peers <SEED_ID> /app/DB_URL
```
:::

:::cli cli-run member vaultemort run
Supervise an application with readable secrets injected as environment variables, syncing over the vaultemort mesh by default and restarting when effective secrets change.

| Flag | Description |
| --- | --- |
| `--sync live\|interval\|local` | Stay connected via gossip (`live`, default), poll periodically (`interval`), or watch only the local replica file without mesh sync (`local`). |
| `--interval <DUR>` | Polling interval when `--sync interval` is used (e.g. `5m`). |
| `--peers <PEERS>` | Seed peers to dial on startup. |

```sh
vaultemort run /app/ -- ./my-app
vaultemort run --sync local /app/ -- ./my-app
```
:::

:::cli cli-agent member vaultemort agent
Synchronize the replica over the vaultemort mesh without supervising an application.

| Flag | Description |
| --- | --- |
| `--sync live\|interval` | Stay connected via gossip (`live`, default) or poll periodically. |
| `--interval <DUR>` | Polling interval when `--sync interval` is used (e.g. `5m`). |
| `--peers <PEERS>` | Seed peers to dial on startup. |

```sh
vaultemort agent --sync interval --interval 5m
```
:::

:::cli cli-sync member vaultemort sync
Synchronize the local replica once with a peer and exit.

```sh
vaultemort sync --peers <SEED_ID>
```
:::

:::cli env Environment variables
| Variable | Description |
| --- | --- |
| `VAULTEMORT_TOKEN` | Node token (`<root_id>[.<peer_id>...].<vault_id>.<private_key>`). |
| `VAULTEMORT_URI` | Replica path or URI (default `file:///var/lib/vaultemort/vaultemort.json`). |
| `VAULTEMORT_PEERS` | Comma-separated peers (`<ID>`, `<ID@IP:port>`, `<IP>`, or `<IP:port>`). |
| `VAULTEMORT_CHECK_TIMEOUT` | Default peer confirmation/check timeout (default `20s`). |
| `VAULTEMORT_SYNC` | Default sync mode for `run` (`live`, `interval`, or `local`) and `agent` (`live` or `interval`). |
| `VAULTEMORT_INTERVAL` | Default polling interval when running in interval mode. |
| `VAULTEMORT_BIND` | Local bind address for the Iroh endpoint. |
| `VAULTEMORT_RELAY` | Custom Iroh relay URL override. |
| `VAULTEMORT_MDNS` | Enable or disable local mDNS peer discovery. |
| `VAULTEMORT_DNS` | Enable or disable Pkarr DNS peer discovery. |
| `VAULTEMORT_PROBE_PORT` | Optional local HTTP health probe port. |
:::
