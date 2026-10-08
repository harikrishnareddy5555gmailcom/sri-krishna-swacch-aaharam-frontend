# Sri Krishna Swacch Aaharam — Frontend Application

Official web application, responsive e-commerce storefront, and administrative operations portal for **Sri Krishna Swacch Aaharam** (cold pressed cooking oils & wholesome natural foods from Macherla).

---

## 🌾 Tech Stack

- **Framework**: React 19 + TypeScript (Strict mode)
- **Bundler & Dev Server**: Vite 8
- **Routing**: React Router 7
- **Styling**: Vanilla CSS with comprehensive design tokens (Light & Dark theme support)
- **Validation**: Zod
- **Testing**: Vitest + React Testing Library

---

## 📁 Repository Structure

```
├── apps/
│   └── web/                   # Main React frontend storefront & admin portal
│       ├── public/            # Static assets, branding marks, botanical icons
│       └── src/
│           ├── api/           # Typed API clients (Auth, Catalog, Cart, Orders, Admin, etc.)
│           ├── components/    # Reusable UI components, Header, Footer, AdminShell
│           ├── context/       # AuthContext, NotificationContext, etc.
│           ├── pages/         # Storefront & Admin pages (Catalog, Checkout, Dashboard)
│           ├── styles/        # Global typography, color tokens, theme.css, responsive styles
│           └── tests/         # Unit and integration test suites
├── packages/
│   ├── types/                 # Shared TypeScript domain models & contracts
│   └── shared/                # Shared permission engine, RBAC, validators
├── package.json               # Root workspace scripts
├── pnpm-workspace.yaml        # Monorepo configuration
├── tsconfig.json              # Base TypeScript configuration
└── vercel.json                # Vercel deployment configuration
```

---

## 🚀 Getting Started

### Prerequisites

- **Node.js**: `>= 20.0.0`
- **pnpm**: `>= 9.0.0`

### Installation

```bash
# Install all workspace dependencies
pnpm install
```

### Local Development

```bash
# Start frontend development server on port 5173
pnpm dev
```

The application will be accessible at [http://localhost:5173](http://localhost:5173).

### Building for Production

```bash
# Build shared types, shared logic, and web application
pnpm run build
```

The compiled production bundle will be generated in `apps/web/dist`.

### Running Tests

```bash
# Run unit & component tests
pnpm run test
```

---

## 🔒 Environment Configuration

Copy `.env.example` to `apps/web/.env.local`:

```bash
cp .env.example apps/web/.env.local
```

Configure your API endpoint:
```ini
VITE_API_URL=http://localhost:3001/api/v1
```

> **Note**: Never commit `.env` or files containing secret keys to version control.

---

## ☁️ Deployment (Vercel / Netlify / Cloudflare Pages)

- **Build Command**: `pnpm run build`
- **Output Directory**: `apps/web/dist`
- **Install Command**: `pnpm install`

---

## 📄 License

Private & Proprietary — © Sri Krishna Swacch Aaharam. All rights reserved.
