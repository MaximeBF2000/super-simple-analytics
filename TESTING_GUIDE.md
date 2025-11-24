# Guide de test - SuperSimpleAnalytics

## 🚀 Étape 1 : Démarrer le backend

### 1.1 Vérifier la configuration

Assurez-vous que le fichier `.env` existe à la racine du projet :

```bash
# Si le fichier n'existe pas, copiez .env.example
cp .env.example .env
```

Vérifiez que `.env` contient :
```
PORT=4000
NODE_ENV=development
DATABASE_FILE=./analytics.db
JWT_SECRET=dev_secret_change_me_in_production
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=admin1234
```

### 1.2 Lancer le backend

```bash
cd backend
npm run dev
```

**Résultat attendu :**
- Le serveur démarre sur `http://localhost:4000`
- Vous voyez dans la console :
  - "Connected to SQLite database at ..."
  - "Running migrations..."
  - "✓ Table users created"
  - "✓ Admin user created: admin@example.com"
  - "Server is running on http://localhost:4000"

### 1.3 Tester le health check

Ouvrez un nouveau terminal et testez :

```bash
curl http://localhost:4000/health
```

**Résultat attendu :**
```json
{"status":"OK","message":"Server is running"}
```

✅ **Si vous voyez cette réponse, le backend fonctionne !**

---

## 🎨 Étape 2 : Démarrer le frontend

### 2.1 Lancer le frontend

Dans un nouveau terminal :

```bash
cd frontend
npm run dev
```

**Résultat attendu :**
- Le serveur démarre (généralement sur `http://localhost:5173`)
- Vous voyez dans la console l'URL du serveur

### 2.2 Ouvrir l'application

Ouvrez votre navigateur sur `http://localhost:5173`

**Résultat attendu :**
- Vous êtes redirigé vers `/login`
- Vous voyez la page de connexion avec un formulaire

---

## 🔐 Étape 3 : Tester l'authentification

### 3.1 Se connecter

Sur la page de login, utilisez les identifiants par défaut :
- **Email :** `admin@example.com`
- **Mot de passe :** `admin1234`

Cliquez sur "Se connecter"

**Résultat attendu :**
- Vous êtes redirigé vers `/` (dashboard)
- Vous voyez "Bienvenue ! Le dashboard sera bientôt disponible."

### 3.2 Tester avec de mauvais identifiants

1. Déconnectez-vous (ou ouvrez `/login` dans un nouvel onglet)
2. Essayez de vous connecter avec un mauvais mot de passe
3. **Résultat attendu :** Un message d'erreur s'affiche

---

## 🧪 Étape 4 : Tester l'API backend directement

### 4.1 Tester le login via API

Dans un terminal, testez le login :

```bash
curl -X POST http://localhost:4000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@example.com","password":"admin1234"}'
```

**Résultat attendu :**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": 1,
    "email": "admin@example.com"
  }
}
```

### 4.2 Tester une route protégée

Copiez le token de la réponse précédente et testez :

```bash
# Remplacez YOUR_TOKEN par le token reçu
curl http://localhost:4000/api/protected \
  -H "Authorization: Bearer YOUR_TOKEN"
```

**Résultat attendu :**
```json
{
  "message": "Protected route accessed successfully",
  "user": {
    "id": 1,
    "email": "admin@example.com"
  }
}
```

### 4.3 Tester sans token

```bash
curl http://localhost:4000/api/protected
```

**Résultat attendu :**
```json
{"error":"No token provided"}
```
Status code : `401`

---

## 📊 Étape 5 : Tester la gestion des sites

### 5.1 Créer un site

```bash
# Remplacez YOUR_TOKEN par votre token
curl -X POST http://localhost:4000/api/sites \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name":"Mon Site","domain":"example.com"}'
```

**Résultat attendu :**
```json
{
  "id": 1,
  "name": "Mon Site",
  "domain": "example.com",
  "tracking_id": "site_abc123...",
  "created_at": "2024-..."
}
```

### 5.2 Lister les sites

```bash
curl http://localhost:4000/api/sites \
  -H "Authorization: Bearer YOUR_TOKEN"
```

**Résultat attendu :** Un tableau avec votre site

### 5.3 Récupérer un site spécifique

```bash
# Remplacez 1 par l'ID de votre site
curl http://localhost:4000/api/sites/1 \
  -H "Authorization: Bearer YOUR_TOKEN"
```

---

## 📈 Étape 6 : Tester le tracking

### 6.1 Récupérer le script tracker

```bash
curl http://localhost:4000/tracker.js
```

**Résultat attendu :** Le code JavaScript du tracker

### 6.2 Créer une page HTML de test

Créez un fichier `test.html` à la racine du projet :

```html
<!DOCTYPE html>
<html>
<head>
  <title>Test Tracking</title>
</head>
<body>
  <h1>Page de test</h1>
  <p>Ouvrez la console du navigateur pour voir les requêtes.</p>
  
  <!-- Remplacez site_abc123 par votre tracking_id -->
  <script 
    src="http://localhost:4000/tracker.js" 
    data-tracking-id="site_abc123" 
    defer>
  </script>
</body>
</html>
```

### 6.3 Tester le tracking

1. Ouvrez `test.html` dans votre navigateur
2. Ouvrez la console développeur (F12)
3. Rechargez la page plusieurs fois
4. Naviguez vers d'autres pages si possible

**Résultat attendu :**
- Des requêtes POST vers `/collect` apparaissent dans l'onglet Network
- Pas d'erreurs dans la console

### 6.4 Vérifier les données dans la DB

Le backend devrait avoir enregistré des pageviews. Vous pouvez vérifier avec :

```bash
# Si vous avez sqlite3 installé
sqlite3 backend/analytics.db "SELECT COUNT(*) FROM pageviews;"
```

---

## 📊 Étape 7 : Tester les stats

### 7.1 Récupérer les stats overview

```bash
# Remplacez 1 par l'ID de votre site et YOUR_TOKEN par votre token
curl "http://localhost:4000/api/sites/1/stats/overview" \
  -H "Authorization: Bearer YOUR_TOKEN"
```

**Résultat attendu :**
```json
{
  "pageviews_total": 5,
  "sessions_total": 1,
  "visitors_total": 1,
  "timeseries": [
    {"date": "2024-01-15", "pageviews": 5}
  ]
}
```

### 7.2 Récupérer les stats breakdown

```bash
curl "http://localhost:4000/api/sites/1/stats/breakdown" \
  -H "Authorization: Bearer YOUR_TOKEN"
```

**Résultat attendu :**
```json
{
  "top_pages": [
    {"path": "/", "views": 3},
    {"path": "/about", "views": 2}
  ],
  "top_referrers": [],
  "devices": [
    {"type": "desktop", "views": 5}
  ],
  "countries": []
}
```

---

## ✅ Checklist de validation

- [ ] Backend démarre sans erreur
- [ ] Health check fonctionne
- [ ] Frontend démarre sans erreur
- [ ] Page de login s'affiche
- [ ] Connexion avec admin@example.com fonctionne
- [ ] Redirection vers dashboard après login
- [ ] API login retourne un token
- [ ] Route protégée fonctionne avec token
- [ ] Route protégée rejette sans token (401)
- [ ] Création de site fonctionne
- [ ] Liste des sites fonctionne
- [ ] Script tracker.js est accessible
- [ ] Tracking enregistre des pageviews
- [ ] Stats overview retourne des données
- [ ] Stats breakdown retourne des données

---

## 🐛 Dépannage

### Le backend ne démarre pas
- Vérifiez que le port 4000 n'est pas déjà utilisé
- Vérifiez que `.env` existe et est correctement configuré
- Vérifiez les logs d'erreur dans la console

### Le frontend ne démarre pas
- Vérifiez que Node.js est à jour (v18+)
- Supprimez `node_modules` et `package-lock.json`, puis `npm install`

### Erreur CORS
- Vérifiez que le backend autorise les requêtes depuis `http://localhost:5173`
- En dev, le backend autorise toutes les origins

### Erreur 401 sur les routes protégées
- Vérifiez que le token est bien présent dans localStorage
- Vérifiez que le token n'est pas expiré (7 jours par défaut)
- Reconnectez-vous pour obtenir un nouveau token

---

## 🎯 Prochaines étapes

Une fois que tout fonctionne :
1. Le dashboard complet avec sidebar
2. La liste des sites dans la sidebar
3. Le dashboard par site avec les stats
4. Les graphiques et tableaux de données

Bon test ! 🚀

