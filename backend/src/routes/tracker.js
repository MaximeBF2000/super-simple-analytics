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
  
  var VISITOR_KEY = 'supersimpleanalytics:visitor_id';
  var SESSION_KEY = 'supersimpleanalytics:session';
  var SESSION_TTL_MS = 30 * 60 * 1000; // 30 minutes d'inactivité

  function generateId(prefix) {
    return prefix + '_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
  }

  function getVisitorId() {
    try {
      var stored = localStorage.getItem(VISITOR_KEY);
      if (stored) return stored;
      var newVisitor = generateId('vis');
      localStorage.setItem(VISITOR_KEY, newVisitor);
      return newVisitor;
    } catch (err) {
      return generateId('vis');
    }
  }

  function getSession() {
    var now = Date.now();
    try {
      var raw = localStorage.getItem(SESSION_KEY);
      if (raw) {
        var data = JSON.parse(raw);
        if (data && data.id && data.expiresAt && data.expiresAt > now) {
          data.expiresAt = now + SESSION_TTL_MS;
          localStorage.setItem(SESSION_KEY, JSON.stringify(data));
          return data;
        }
      }
    } catch (err) {
      // ignore and create new
    }
    var newSession = {
      id: generateId('sess'),
      startedAt: new Date().toISOString(),
      expiresAt: now + SESSION_TTL_MS
    };
    try {
      localStorage.setItem(SESSION_KEY, JSON.stringify(newSession));
    } catch (err) {}
    return newSession;
  }

  function getClientContext() {
    var screenWidth = window.screen && window.screen.width ? window.screen.width : null;
    var screenHeight = window.screen && window.screen.height ? window.screen.height : null;
    var language = navigator.language || (navigator.languages && navigator.languages[0]) || null;
    var tz = null;
    try {
      tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    } catch (err) {}
    return {
      screenWidth: screenWidth,
      screenHeight: screenHeight,
      language: language,
      timezone: tz,
      timezoneOffset: new Date().getTimezoneOffset()
    };
  }

  var visitorId = getVisitorId();
  var session = getSession();
  var clientContext = getClientContext();
  
  // Collecter les données
  const data = {
    tracking_id: trackingId,
    url_path: window.location.pathname + window.location.search,
    referrer: document.referrer || '',
    session_id: session.id,
    session_started_at: session.startedAt,
    visitor_id: visitorId,
    language: clientContext.language,
    timezone: clientContext.timezone,
    timezone_offset: clientContext.timezoneOffset,
    screen_width: clientContext.screenWidth,
    screen_height: clientContext.screenHeight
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
