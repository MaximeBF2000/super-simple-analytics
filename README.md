# SuperSimpleAnalytics

Une application web d'analytics minimaliste pour sites web, auto-hébergeable, facile à lancer en local ou sur un VPS.

![SuperSimpleAnalytics](./frontend/public/assets/dashboard_screenshot.png)

## Prérequis

- Node.js LTS (v18 ou supérieur) - Le mode watch intégré nécessite Node.js 18+
- npm

## Installation

### Backend

```bash
cd backend
npm install
cp ../.env.example ../.env
# Éditer .env avec vos valeurs
npm run dev
```

Le backend sera accessible sur `http://localhost:4000`

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Le frontend sera accessible sur `http://localhost:5173` (par défaut avec Vite)

## Configuration

Copiez `.env.example` vers `.env` à la racine du projet et configurez les variables suivantes :

- `PORT` : Port du serveur backend (défaut: 4000)
- `NODE_ENV` : Environnement (development/production)
- `DATABASE_FILE` : Chemin vers le fichier SQLite (défaut: ./analytics.db)
- `JWT_SECRET` : Secret pour signer les tokens JWT
- `ADMIN_EMAIL` : Email de l'utilisateur admin initial
- `ADMIN_PASSWORD` : Mot de passe de l'utilisateur admin initial

## Commandes principales

### Backend

- `npm run dev` : Lance le serveur en mode développement avec le mode watch intégré de Node.js
- `npm start` : Lance le serveur en mode production

### Frontend

- `npm run dev` : Lance le serveur de développement Vite
- `npm run build` : Build de production

### Database

- `npm run seed-db {site_tracking_id} {number_of_pageviews}` : Seed la base de données avec des données de test
- `npm run clear-db` : Efface la base de données

## Structure du projet

```
/
├── backend/          # API Express + SQLite
├── frontend/         # Application React + Vite
├── scripts/          # Scripts utilitaires (migrations, seed, etc.)
├── AGENTS/           # Documentation du projet
└── TESTING_GUIDE.md  # Guide de test étape par étape
```

## Guide de test

Pour tester l'application complètement, consultez le fichier **[TESTING_GUIDE.md](./TESTING_GUIDE.md)** qui contient un guide détaillé étape par étape.

### Test rapide

1. **Backend :** `cd backend && npm run dev`
2. **Frontend :** `cd frontend && npm run dev`
3. **Login :** Ouvrez `http://localhost:5173` et connectez-vous avec :
   - Email: `admin@example.com`
   - Password: `admin1234`
