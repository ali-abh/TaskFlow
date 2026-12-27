# TaskFlow Frontend

Next.js 14 (App Router) + TypeScript + Tailwind CSS

## Setup

```bash
cd frontend
npm install
cp .env.example .env.local   # optional
npm run dev
```

Open http://localhost:3000

Make sure the backend is running at http://localhost:8000

## Environment

```
NEXT_PUBLIC_API_URL=http://localhost:8000
```

## Pages

| Route | Description |
|-------|-------------|
| `/` | Landing |
| `/login` | Login |
| `/register` | Register |
| `/dashboard` | Project list |
| `/projects/[id]` | Project detail + tasks |
