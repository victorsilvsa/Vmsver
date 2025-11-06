
// Firebase Messaging Service Worker
importScripts('https://www.gstatic.com/firebasejs/9.0.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/9.0.0/firebase-messaging-compat.js');

const firebaseConfig = {
    apiKey: "AIzaSyCiZUXTsmMDrJgqvtxfsjmxtw6mtI7RqIc",
    authDomain: "teste-b4489.firebaseapp.com",
    databaseURL: "https://teste-b4489-default-rtdb.firebaseio.com",
    projectId: "teste-b4489",
    storageBucket: "teste-b4489.firebasestorage.app",
    messagingSenderId: "198904967734",
    appId: "1:198904967734:web:f704bd8f3777623f5e1e97"
};

firebase.initializeApp(firebaseConfig);
const messaging = firebase.messaging();

messaging.onBackgroundMessage(function(payload) {
    console.log('[SW] Mensagem em segundo plano:', payload);
    
    const notificationTitle = payload.notification.title || '🔧 Nova OS';
    const notificationOptions = {
        body: payload.notification.body || 'Você tem uma nova ordem de serviço',
        icon: payload.notification.icon || 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjQiIGhlaWdodD0iNjQiIHZpZXdCb3g9IjAgMCA2NCA2NCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPGNpcmNsZSBjeD0iMzIiIGN5PSIzMiIgcj0iMzIiIGZpbGw9IiMwMDdCRkYiLz4KPHBhdGggZD0iTTIwIDI4SDE2VjQ4SDQ4VjI4SDQ0VjI0SDQwVjIwSDI0VjI0SDIwVjI4WiIgZmlsbD0id2hpdGUiLz4KPHBhdGggZD0iTTI4IDMySDM2VjM2SDI4VjMyWiIgZmlsbD0iIzAwN0JGRiIvPgo8cGF0aCBkPSJNMjggNDBIMzZWNDRIMjhWNDBaIiBmaWxsPSIjMDA3QkZGIi8+Cjwvc3ZnPgo=',
        badge: payload.notification.badge,
        tag: 'os-notification',
        requireInteraction: true,
        vibrate: [200, 100, 200],
        data: payload.data || {}
    };
    
    return self.registration.showNotification(notificationTitle, notificationOptions);
});

self.addEventListener('notificationclick', function(event) {
    console.log('[SW] Notificação clicada');
    event.notification.close();
    
    event.waitUntil(
        clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function(clientList) {
            for (let i = 0; i < clientList.length; i++) {
                const client = clientList[i];
                if (client.url.includes(location.origin) && 'focus' in client) {
                    return client.focus();
                }
            }
            if (clients.openWindow) {
                return clients.openWindow('/');
            }
        })
    );
});
            