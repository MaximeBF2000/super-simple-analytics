import express from 'express'

const router = express.Router()

// GET /tracker.js
router.get('/tracker.js', (req, res) => {
  // Construire l'URL de base du serveur
  const protocol = req.protocol
  const host = req.get('host')
  const baseUrl = `${protocol}://${host}`

  // Script de tracking minimal
  const trackerScript = `
(function() {
  'use strict';
  
  // Récupérer le script tag actuel
  const script = document.currentScript || document.querySelector('script[data-tracking-id]');
  if (!script) return;
  
  const trackingId = script.getAttribute('data-tracking-id');
  if (!trackingId) return;
  
  // Gérer session_id via localStorage
  const STORAGE_KEY = 'supersimpleanalytics:analytics_session_id';
  let sessionId = localStorage.getItem(STORAGE_KEY);
  
  if (!sessionId) {
    // Générer un UUID simple
    sessionId = 'sess_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    localStorage.setItem(STORAGE_KEY, sessionId);
  }
  
  // Collecter les données
  const data = {
    tracking_id: trackingId,
    url_path: window.location.pathname + window.location.search,
    referrer: document.referrer || '',
    session_id: sessionId
  };
  
  // Envoyer les données avec fetch (keepalive pour éviter l'interruption)
  fetch('${baseUrl}/collect', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(data),
    keepalive: true
  }).catch(function(err) {
    // Ignorer les erreurs silencieusement pour ne pas polluer la console
  });
})();
`

  res.setHeader('Content-Type', 'application/javascript; charset=utf-8')
  res.setHeader('Cache-Control', 'public, max-age=3600') // Cache 1h
  res.send(trackerScript)
})

export default router
