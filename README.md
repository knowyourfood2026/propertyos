# PropertyOS — Multi-Tenant US Property Management SaaS

**PropertyOS** is an all-in-one, white-label, multi-company Property Management SaaS platform built for the United States market. It unifies:
- **AppFolio-grade** property, lease, maintenance, and double-entry accounting operations.
- **Keyrenter-grade** multi-location / franchise and investor ecosystem breadth.
- **Royal Gate-grade** digital customer journeys (6-step free rental analysis, transparent portals, and self-service).
- **Modern B2B2C SaaS** central administration, subscription billing, and white-label custom domains.

---

## Tech Stack (100% Free & Open-Source Local-First)

| Layer | Local / Open-Source Choice | Production Equivalent |
|---|---|---|
| **Monorepo** | Turborepo + pnpm | Turborepo + pnpm |
| **Frontend** | Next.js (App Router) + React + TypeScript + Tailwind CSS | Vercel / AWS ECS |
| **Backend** | NestJS (Modular Monolith) + TypeScript | AWS ECS / Fargate |
| **Database** | PostgreSQL 16 (Docker) + Prisma ORM + Row-Level Security | AWS RDS PostgreSQL |
| **Auth** | Self-hosted Argon2id + JWT (HTTP-only cookies) + TOTP MFA | Same (zero vendor lock-in) |
| **Cache & Queues** | Redis 7 (Docker) + BullMQ | AWS ElastiCache |
| **Object Storage** | MinIO (Docker, S3-compatible) | AWS S3 |
| **Payments** | Stripe Test Mode (Stripe Billing + Stripe Connect) | Stripe Live |
| **Email (Local)** | Mailpit (Docker SMTP catcher) behind `MailerAdapter` | SendGrid |
| **SMS / E-Sign / Screening** | Local Sandbox Adapters behind clean interfaces | Twilio / DocuSign / TransUnion |

---

## Repository Layout (Planned)

```text
property/
├── AGENTS.md                        # AI-native rules & change-control protocol
├── README.md                        # Project overview & quick start
├── docs/                            # Living single-source-of-truth specifications
│   ├── 01_ARCHITECTURE.md           # System, multi-tenancy, auth, compliance, Stripe
│   ├── 02_DESIGN_SYSTEM.md          # Aesthetic direction, tokens, white-label theming
│   ├── 03_SCREENS_AND_FLOWS.md      # Every page & flow across all 4+ applications
│   ├── 04_DATABASE_SCHEMA.md        # Full PostgreSQL/Prisma schema, RLS, ledger
│   ├── 05_API_CONTRACTS.md          # Versioned /api/v1 endpoints & webhooks
│   ├── 06_DOMAIN_MAP.md             # Cross-reference dependency matrix
│   └── 07_ROADMAP_AND_ACCEPTANCE.md # Milestones & verification criteria
├── apps/
│   ├── web/                         # Next.js multi-tenant frontend (all portals)
│   └── api/                         # NestJS modular monolith API + BullMQ workers
└── packages/
    ├── db/                          # Prisma schema, migrations, RLS SQL, seed
    ├── types/                       # Shared TypeScript DTOs, Zod schemas, enums
    └── ui/                          # Shared design-system primitives & tokens
```
