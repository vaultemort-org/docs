---
group: Hogvaults
---
## Hogvaults {#hv-overview nav="Overview"}

Hogvaults is the web UI for Vaultemort. It runs Vaultemort under the hood compiled to WebAssembly, so signing, encryption, and decryption happen locally and your token never leaves the browser.

An experimental Tauri desktop build is also available for Linux and macOS, adding OS keyring storage so you can save and switch between multiple vault connections. Prebuilt binaries are available on [Hogvaults Releases](https://github.com/vaultemort-org/hogvaults/releases).

### Sign in {#hv-signin}

Paste your `VAULTEMORT_TOKEN` to open a vault. Members decrypt only their granted paths; admins unlock the Secrets editor, Members manager, and Changes Queue. Reloading the browser tab clears the in-memory session.

:::figure ../assets/img/hogvaults-signin | Hogvaults sign-in screen in light theme | Hogvaults sign-in screen in dark theme
Hogvaults sign-in screen with optional additional handshake peers.
:::

### Secrets view {#hv-secrets}

Secrets are grouped by directory path (such as `/app/` and `/staging/`). Values stay masked until revealed, and edits are staged into the Changes Queue rather than broadcast immediately.

:::figure ../assets/img/hogvaults-secrets | Hogvaults Secrets view in light theme | Hogvaults Secrets view in dark theme
Path-grouped secrets with masked values and per-path actions.
:::

### Members view {#hv-members}

Inspect member node IDs, see which peers are currently online, attach admin-encrypted human labels, generate new member tokens, add or revoke path read grants, and create persistent nodes (in the web version) to keep the vault available on the mesh.

:::figure ../assets/img/hogvaults-members | Hogvaults Members view in light theme | Hogvaults Members view in dark theme
Members and per-path grants; labels are encrypted for vault admins only.
:::

### Review queue {#hv-queue}

Every secret edit, member grant, or label and note change lands in the right-hand Changes Queue before signing.

:::figure ../assets/img/hogvaults-queue | Hogvaults Changes Queue in light theme | Hogvaults Changes Queue in dark theme
Staged changes in the Changes Queue prior to signing and broadcast.
:::

### Labels & notes {#hv-labels-notes}

Hogvaults stores human-readable context directly inside the signed vault using Vaultemort's encrypted metadata map, with no external database required:

- **Member labels**: assign readable names (such as `prod-api-1` or `github-ci`) to raw Ed25519 node IDs across the Members and Secrets views.
- **Secret notes**: attach descriptions or rotation notes to individual secrets.
- **Custom fields**: store additional per-member or per-secret admin metadata alongside the vault.

### Credential rotation {#hv-rotation}

:::warn Experimental
3rd-party credential rotation is an experimental feature and may change between releases.
:::

Rotate secrets for supported providers (such as Fly.io and PlanetScale) using an admin-only provider API token stored in the vault.

The guided flow mints a new token on the 3rd-party provider, publishes it in Vaultemort so members reload their apps, and revokes the previous token on the provider during the next rotation.

### Self-host & local development {#hv-selfhost nav="Self-host"}

Clone `vaultemort-org/hogvaults` with its `vendor/vaultemort` submodule and run the Dockerized development environment:

```sh label="shell" id="code-hv-dev"
git clone --recurse-submodules https://github.com/vaultemort-org/hogvaults.git
cd hogvaults
./scripts/run-dev-env-docker.sh shell ./scripts/run-dev-env.sh
# Open http://localhost:3000
```
