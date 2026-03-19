# Profile Builder

A desktop profile management application built with Electron, React, and TypeScript. Features AES-256-GCM encryption, an in-memory SQLite database via WebAssembly, and a custom expression engine for dynamic data generation.

![Electron](https://img.shields.io/badge/Electron-33.2-47848F?logo=electron&logoColor=white)
![React](https://img.shields.io/badge/React-18.3-61DAFB?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?logo=typescript&logoColor=white)
![SQLite](https://img.shields.io/badge/SQLite-WASM-003B57?logo=sqlite&logoColor=white)
![Tailwind](https://img.shields.io/badge/Tailwind_CSS-3.4-06B6D4?logo=tailwindcss&logoColor=white)

## Features

### Security & Encryption
- **AES-256-GCM** per-field encryption with unique IVs for every sensitive value
- **Argon2id** key derivation (64MB memory cost, 3 iterations) — password never stored, only its hash
- **MemoryGuard** module holds the encryption key in-memory only and zeroes it on lock or quit
- Master password setup with strength indicator, rate-limited login (exponential backoff), and configurable auto-lock timeout

### Profile Management
- Create and edit profiles with billing, shipping, and payment fields
- Organize profiles into custom categories
- Assign standalone cards and emails to profiles with one-to-one enforcement
- Multi-select with shift-click range selection for bulk operations (delete, jig, duplicate)
- Configurable clipboard output — define custom copy formats with field references and separators

### Expression Engine
A template language for generating and jigging profile data:
```
{{firstname}}  {{lastname}}  {{email:gmail.com}}  {{catchall:mysite.com}}
{{phone}}      {{address}}   {{city}}             {{state}}  {{zip}}
{{jig}}        {{random}}    {{literal:text}}
```
- **Jigging** randomizes existing data — dots in emails, abbreviated street names, added unit numbers
- **Field-aware** `{{random}}` detects the target field and generates appropriate values
- Save and reuse templates across profiles

### Additional Modules
- **Cards** — standalone payment card vault with CSV import and masked display
- **Proxies** — IP:port storage with bulk paste import, test status, speed, and GeoIP tracking
- **Accounts** — site credential vault with password masking and quick-copy
- **Emails** — email/password storage with bulk import and one-per-profile enforcement
- **Analytics** — dashboard with profile, card, proxy, and template counts plus visual breakdowns
- **Settings** — change master password, configure auto-lock, reset database

## Architecture

```
src/
├── main/                  # Electron main process — window management, IPC registration
│   ├── index.ts
│   ├── ipcHandlers.ts
│   └── preload.ts         # Context-isolated API bridge
├── database/
│   ├── database.ts        # sql.js (WASM SQLite) init and persistence
│   ├── migrations.ts      # Versioned schema migrations
│   └── dal/               # Data access layer — one module per entity
├── encryption/
│   ├── cipher.ts          # AES-256-GCM encrypt/decrypt with per-field IVs
│   ├── keyDerivation.ts   # Argon2id hashing and key derivation
│   ├── passwordManager.ts # Auth flow — setup, verify, change, auto-lock
│   └── memoryGuard.ts     # In-memory key lifecycle with secure zeroing
├── renderer/
│   ├── pages/             # Route-level components (Profiles, Cards, Proxies, etc.)
│   ├── components/        # Feature-scoped UI components and modals
│   ├── stores/            # Zustand state management per entity
│   ├── engine/            # Expression parser and evaluator
│   └── utils/             # Clipboard formatter, name/address data pools
└── shared/
    └── types.ts           # TypeScript interfaces and IPC channel constants
```

**Key design decisions:**
- **Zero native dependencies** — SQLite and Argon2id both run via WebAssembly, so the app builds and runs without platform-specific binaries
- **Per-field encryption** — sensitive values (card numbers, CVVs, passwords) are encrypted individually with unique IVs, not as a single blob
- **Context isolation** — the renderer has no direct Node.js access; all operations go through type-safe IPC handlers

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Electron 33 |
| Frontend | React 18, React Router 6 |
| Language | TypeScript 5.7 |
| Styling | Tailwind CSS 3.4 |
| State | Zustand 5 |
| Database | sql.js (SQLite via WASM) |
| Encryption | AES-256-GCM (Node crypto), Argon2id (hash-wasm) |
| Build | Vite 5, electron-vite, electron-builder |
| Icons | Lucide React |

## Getting Started

```bash
# Install dependencies
npm install

# Run in development
npm run dev

# Build for production
npm run build

# Package as distributable
npm run package
```

## License

MIT
