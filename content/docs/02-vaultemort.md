---
group: Vaultemort
---
## Bootstrap a vault {#bootstrap}

Generate the root identity once, initialize the vault file, and enroll a rotatable admin identity for day-to-day operations.

:::danger Danger
All Vaultemort tokens contain that node's private key and should be treated as secrets. Store `ROOT_TOKEN` offline after enrolling an admin.
:::

```sh label="root" id="code-bootstrap"
# 1. Generate the root identity (outputs ID and VAULTEMORT_TOKEN)
vaultemort generate-admin

export VAULTEMORT_TOKEN="<ROOT_TOKEN>"
export VAULTEMORT_URI="./vault/vaultemort.json"

# 2. Initialize the vault
vaultemort publish --no-confirm

# 3. Create a rotatable admin identity (inherits root + mesh topic)
vaultemort generate-admin
# -> save the printed ID as <ADMIN_ID> and VAULTEMORT_TOKEN as <ADMIN_TOKEN>

# 4. Enroll the admin
vaultemort add-admin <ADMIN_ID>
```

## Manage secrets {#secrets}

Admins set, update, and delete secrets with `<ADMIN_TOKEN>`. Multiple flags on `vaultemort publish` apply in order inside one atomic, signed commit.

```sh label="admin" id="code-secrets"
export VAULTEMORT_TOKEN="<ADMIN_TOKEN>"
export VAULTEMORT_URI="./vault/vaultemort.json"

# Set multiple secrets in one atomic commit
vaultemort publish \
  --set /app/DB_URL "postgres://..." \
  --set /app/API_KEY "secret-1"

# List readable paths (values are never printed)
vaultemort secrets

# Update or delete a secret
vaultemort publish --set /app/API_KEY "secret-2"
vaultemort delete /app/API_KEY
```

## Grant access {#grants}

Generate a member identity and grant it read access to one or more directory paths. Revoking a member immediately re-encrypts every affected secret for the remaining readers.

```sh label="admin" id="code-grants"
# Generate a member and grant /app/ in one step
vaultemort generate-member-id --add-to /app/

# Inspect and update grants later
vaultemort members
vaultemort add-member /app/ <MEMBER_ID>
vaultemort remove-member /app/ <MEMBER_ID>
```

## Run an app {#agent}

On application servers, use `vaultemort run` to sync over the vaultemort mesh and supervise your process. Secrets under the granted path are injected as environment variables; the child process restarts only when its effective decrypted secrets change. If a separate `vaultemort agent` already maintains the local replica file, pass `--sync local` to watch only the local file without opening another mesh peer.

```sh label="member" id="code-agent"
export VAULTEMORT_TOKEN="<MEMBER_TOKEN>"
export VAULTEMORT_URI="./vault/vaultemort.json"

# Live sync over vaultemort + supervise process
vaultemort run /app/ -- ./my-app

# Poll on a fixed interval instead of staying connected
vaultemort run --sync interval --interval 5m /app/ -- ./my-app

# Watch only the local replica file (when a separate agent handles mesh sync)
vaultemort run --sync local /app/ -- ./my-app

# Run as a mesh-only peer without supervising an app
vaultemort agent
```

## CI / GitHub Actions {#ci}

For ephemeral runners, use `memory://` with `--peers` to sync from an online peer and write the decrypted secret directly to stdout without touching disk.

```sh label="member" id="code-ci"
# Read without writing a replica to disk
vaultemort --uri memory:// get --peers <SEED_ID> /app/DB_URL

# Or sync once into a local replica and read multiple keys
vaultemort sync --peers <SEED_ID>
vaultemort get /app/DB_URL
vaultemort get /app/API_KEY
```

## Replicas & URIs {#uri}

`VAULTEMORT_URI` (or `--uri`) selects where the local replica lives: a plain file path, a `file:///` URI, or `memory://`. The default is `file:///var/lib/vaultemort/vaultemort.json`.

## Publish confirmation {#confirm}

By default, `vaultemort publish` waits up to 20 seconds (`--check-timeout`) for at least one peer to confirm the exact signed revision. If no peer confirms in time, the command exits nonzero while keeping the local commit.

Use `--no-confirm` when initializing a vault or handing a change to an agent watching the same local file.
