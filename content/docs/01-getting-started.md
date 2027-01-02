---
group: Getting Started
---
<p class="eyebrow">DOCUMENTATION</p>

# Decentralised, signed, encrypted secrets solutions. {#overview nav="Overview"}

<p class="lede">Vaultemort is a CLI that distributes Ed25519-signed, age-encrypted application secrets over an Iroh peer-to-peer mesh. No central server to run. No vendor holding your keys.</p>

## Install {#install}

Install the `vaultemort` binary from source with Cargo, or download a static Linux musl binary from the [GitHub Releases](https://github.com/vaultemort-org/vaultemort/releases) page.

```sh label="shell" id="code-install"
# Install from source (Rust 1.85+ / edition 2024)
cargo install --git https://github.com/vaultemort-org/vaultemort

# Or fetch the prebuilt static Linux binary (v0.1.0)
curl -fsSL https://github.com/vaultemort-org/vaultemort/releases/download/v0.1.0/vaultemort-v0.1.0-x86_64-unknown-linux-musl.tar.gz | tar -xz
```

## Concepts {#concepts}

- **Root**: the pinned Ed25519 trust anchor embedded in every node's token. Every node uses it to verify incoming vault revisions, and root is used to initialize the vault, enroll or revoke rotatable admins, and store admin-only metadata.
- **Admin**: a rotatable identity enrolled by Root. Admins publish secrets, manage path read grants, store admin-only metadata, and sign new vault revisions.
- **Member**: a node (app server, worker, CI job) that holds only its own token and can decrypt secrets under its granted paths. A member with no path grants can still run as a mesh node without decrypting any secrets.
- **Revision**: a monotonically versioned, Ed25519-signed snapshot (`vaultemort.json`) broadcast across peers.
- **Path**: directory-style paths such as `/app/` or `/staging/`. Paths can be nested (for example `/app/payments/`), and granting a parent path automatically grants access to all nested paths beneath it.

## Token & peers {#token-and-peers}

Every node joins a vault with a single dot-separated `VAULTEMORT_TOKEN`, which should always be treated as a secret as a whole. The same Ed25519 keypair acts as the node's signing key, its Iroh peer ID, and (via X25519 conversion) its `age` encryption identity.

<div class="token-strip" aria-label="Token format">
  <span class="tok-root">&lt;root_id&gt;</span><span class="tok-dot">.</span><span class="tok-peer">[&lt;peer_id&gt;...]</span><span class="tok-dot">.</span><span class="tok-topic">&lt;vault_id&gt;</span><span class="tok-dot">.</span><span class="tok-secret">&lt;private_key&gt;</span>
</div>

<dl class="props-dl token-parts">
  <div class="props-row">
    <dt><span class="tok-root">root_id</span> <span class="chip">public</span></dt>
    <dd>Pinned Ed25519 public key of the vault root. Every node uses it to verify the signature chain of incoming revisions.</dd>
  </div>
  <div class="props-row">
    <dt><span class="tok-peer">peer_id…</span> <span class="chip">public · optional</span></dt>
    <dd>One or more dot-separated bootstrap peer IDs embedded directly in the token. You can add additional peer IDs at any time for redundancy, or pass them with <code>--peers</code>.</dd>
  </div>
  <div class="props-row">
    <dt><span class="tok-topic">vault_id</span> <span class="chip">public</span></dt>
    <dd>Shared Iroh topic identifier that connects nodes belonging to the same vault on the vaultemort mesh.</dd>
  </div>
  <div class="props-row">
    <dt><span class="tok-secret">private_key</span> <span class="chip chip-root">private</span></dt>
    <dd>Each node has its own private key. Root and admins use their private keys to sign revisions and encrypt secrets for authorized readers, while members use theirs to decrypt granted paths. Because this key is embedded in the token, treat the entire token as a secret.</dd>
  </div>
</dl>

## Architecture {#architecture}

There is no central vault server. Every online node keeps a copy of the same signed `vaultemort.json` file and syncs newer revisions over vaultemort mesh, powered by [Iroh](https://iroh.computer/).

Each secret is encrypted with [age](https://age-encryption.org/) so only members granted its path can read it. A mesh node with no read grants can still store and share the vault file with other peers without being able to read any secrets.

<!-- include:architecture-diagram -->
