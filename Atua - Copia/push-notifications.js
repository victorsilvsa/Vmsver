
// Sistema de Notificações Push - Integração
// Adicione este arquivo ao seu projeto como push-notifications.js

// Configuração do Firebase
const firebaseConfig = {
    apiKey: "AIzaSyCiZUXTsmMDrJgqvtxfsjmxtw6mtI7RqIc",
    authDomain: "teste-b4489.firebaseapp.com",
    databaseURL: "https://teste-b4489-default-rtdb.firebaseio.com",
    projectId: "teste-b4489",
    storageBucket: "teste-b4489.firebasestorage.app",
    messagingSenderId: "198904967734",
    appId: "1:198904967734:web:f704bd8f3777623f5e1e97"
};

// Variáveis globais
let app, database, messaging;
let currentUser = null;
let isMonitoring = false;

// Inicializar Firebase
function initPushNotifications() {
    try {
        app = firebase.initializeApp(firebaseConfig);
        database = firebase.database();
        
        if (firebase.messaging.isSupported()) {
            messaging = firebase.messaging();
            
            // Listener para mensagens em primeiro plano
            messaging.onMessage((payload) => {
                console.log('Mensagem recebida:', payload);
                showLocalNotification(payload.notification);
            });
            
            // Verificar usuário logado
            checkLoggedUser();
            
            // Iniciar monitoramento de OS
            startOSMonitoring();
            
            console.log('✅ Sistema de notificações inicializado');
            return true;
        }
    } catch (error) {
        console.error('❌ Erro ao inicializar notificações:', error);
        return false;
    }
}

// Verificar usuário logado
function checkLoggedUser() {
    const usuarioLogado = localStorage.getItem('usuarioLogado');
    if (usuarioLogado) {
        try {
            currentUser = JSON.parse(usuarioLogado);
            console.log('👤 Usuário logado:', currentUser.nome);
            
            // Auto-ativar notificações se usuário tem token
            if (currentUser.tokenNotificacao) {
                requestNotificationPermission();
            }
        } catch (error) {
            console.error('❌ Erro ao ler usuário logado:', error);
        }
    }
}

// Solicitar permissão de notificação
async function requestNotificationPermission() {
    try {
        if (!messaging) return false;
        
        const permission = await Notification.requestPermission();
        if (permission === 'granted') {
            const token = await messaging.getToken();
            if (token && currentUser) {
                await saveTokenToUser(token);
                console.log('✅ Token FCM salvo para', currentUser.nome);
                return true;
            }
        }
        return false;
    } catch (error) {
        console.error('❌ Erro ao solicitar permissão:', error);
        return false;
    }
}

// Salvar token no usuário
async function saveTokenToUser(token) {
    try {
        if (!currentUser) return;
        
        const usuariosRef = database.ref('dados/usuarios');
        const snapshot = await usuariosRef.once('value');
        const usuarios = snapshot.val() || [];
        
        const userIndex = usuarios.findIndex(u => u.id === currentUser.id);
        if (userIndex !== -1) {
            await usuariosRef.child(userIndex).update({
                tokenNotificacao: token,
                ultimaAtualizacaoToken: new Date().toISOString()
            });
            
            currentUser.tokenNotificacao = token;
            localStorage.setItem('usuarioLogado', JSON.stringify(currentUser));
        }
    } catch (error) {
        console.error('❌ Erro ao salvar token:', error);
    }
}

// Monitorar novas OS
function startOSMonitoring() {
    try {
        const osRef = database.ref('dados/ordensServico');
        let lastCount = 0;
        
        osRef.on('value', (snapshot) => {
            const ordensServico = snapshot.val() || [];
            const currentCount = ordensServico.length;
            
            if (isMonitoring && currentCount > lastCount) {
                const novasOS = ordensServico.slice(lastCount);
                
                novasOS.forEach(os => {
                    if (os.tecnicoId && currentUser) {
                        checkIfNotificationForMe(os);
                    }
                });
            }
            
            lastCount = currentCount;
            isMonitoring = true;
        });
        
        console.log('📡 Monitoramento de OS iniciado');
    } catch (error) {
        console.error('❌ Erro ao iniciar monitoramento:', error);
    }
}

// Verificar se notificação é para o usuário atual
async function checkIfNotificationForMe(os) {
    try {
        // Buscar dados do técnico
        const tecnicosRef = database.ref('dados/tecnicos');
        const snapshot = await tecnicosRef.once('value');
        const tecnicos = snapshot.val() || [];
        
        const tecnico = tecnicos.find(t => t.id === os.tecnicoId);
        
        if (tecnico && currentUser && tecnico.usuario === currentUser.usuario) {
            const notificationData = {
                title: '🔧 Nova OS Atribuída!',
                body: `${os.titulo || 'Nova ordem de serviço'} - ${os.setor || 'Setor não informado'}`,
                icon: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjQiIGhlaWdodD0iNjQiIHZpZXdCb3g9IjAgMCA2NCA2NCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPGNpcmNsZSBjeD0iMzIiIGN5PSIzMiIgcj0iMzIiIGZpbGw9IiMwMDdCRkYiLz4KPHBhdGggZD0iTTIwIDI4SDE2VjQ4SDQ4VjI4SDQ0VjI0SDQwVjIwSDI0VjI0SDIwVjI4WiIgZmlsbD0id2hpdGUiLz4KPHBhdGggZD0iTTI4IDMySDM2VjM2SDI4VjMyWiIgZmlsbD0iIzAwN0JGRiIvPgo8cGF0aCBkPSJNMjggNDBIMzZWNDRIMjhWNDBaIiBmaWxsPSIjMDA3QkZGIi8+Cjwvc3ZnPgo='
            };
            
            showLocalNotification(notificationData);
            console.log('🔔 Nova OS recebida:', os.titulo);
        }
    } catch (error) {
        console.error('❌ Erro ao verificar notificação:', error);
    }
}

// Mostrar notificação local
function showLocalNotification(data) {
    if (Notification.permission === 'granted') {
        const notification = new Notification(data.title, {
            body: data.body,
            icon: data.icon,
            tag: 'os-notification',
            requireInteraction: true,
            vibrate: [200, 100, 200]
        });
        
        notification.onclick = function() {
            window.focus();
            notification.close();
        };
        
        setTimeout(() => notification.close(), 15000);
    }
}

// Registrar Service Worker
async function registerServiceWorker() {
    try {
        if ('serviceWorker' in navigator) {
            await navigator.serviceWorker.register('/firebase-messaging-sw.js');
            console.log('✅ Service Worker registrado');
        }
    } catch (error) {
        console.error('❌ Erro ao registrar Service Worker:', error);
    }
}

// Função pública para ativar notificações
window.ativarNotificacoes = async function() {
    const success = await requestNotificationPermission();
    if (success) {
        alert('✅ Notificações ativadas com sucesso!');
    } else {
        alert('❌ Erro ao ativar notificações. Verifique as permissões do navegador.');
    }
};

// Inicializar automaticamente quando a página carregar
document.addEventListener('DOMContentLoaded', function() {
    registerServiceWorker();
    setTimeout(initPushNotifications, 1000);
});

// Monitorar mudanças no localStorage
window.addEventListener('storage', function(e) {
    if (e.key === 'usuarioLogado') {
        checkLoggedUser();
    }
});
            