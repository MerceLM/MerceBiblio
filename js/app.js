// Application Initialization

let unsubscribeBooks;
let unsubscribeAuth;

function updateAuthUI(user) {
    const loginScreen = document.getElementById('loginScreen');
    const appContent  = document.getElementById('appContent');
    const userInfo    = document.getElementById('userInfo');

    if (!user) {
        if (loginScreen) loginScreen.style.display = 'flex';
        if (appContent)  appContent.style.display  = 'none';
        return;
    }

    if (loginScreen) loginScreen.style.display = 'none';
    if (appContent)  appContent.style.display  = 'block';
    if (userInfo)    userInfo.textContent = user.displayName || user.email || 'usuario';
}

function bindAuthButtons() {
    const loginBtnMain = document.getElementById('loginBtnMain');
    const logoutBtn    = document.getElementById('logoutBtn');

    if (loginBtnMain) {
        loginBtnMain.addEventListener('click', async () => {
            try {
                await signInWithGoogle();
            } catch (error) {
                console.error('Error iniciando sesión:', error);
                alert('No se pudo iniciar sesión con Google.');
            }
        });
    }

    if (logoutBtn) {
        logoutBtn.addEventListener('click', async () => {
            try {
                await signOutUser();
            } catch (error) {
                console.error('Error cerrando sesión:', error);
                alert('No se pudo cerrar sesión.');
            }
        });
    }
}

async function startApp() {
    try {
        console.log('🚀 Inicializando MerceBiblio...');

        // Initialize Firebase
        initializeFirebase();

        bindAuthButtons();

        // Setup auth listener to load books per authenticated user
        unsubscribeAuth = onAuthUserChanged((user) => {
            updateAuthUI(user);

            if (unsubscribeBooks) {
                unsubscribeBooks();
                unsubscribeBooks = null;
            }

            if (!user) {
                if (typeof updateBooksView === 'function') {
                    updateBooksView([]);
                }
                return;
            }

            unsubscribeBooks = setupBooksListener(updateBooksView);
        });

        console.log('✅ MerceBiblio inicializado correctamente');
    } catch (error) {
        console.error('❌ Error inicializando la app:', error);
        alert('Error al inicializar. Verifica la consola (F12).');
    }
}

// Start the application when DOM is ready
document.addEventListener('DOMContentLoaded', startApp);

// Clean up on page unload
window.addEventListener('beforeunload', () => {
    if (unsubscribeBooks) {
        unsubscribeBooks();
    }
    if (unsubscribeAuth) {
        unsubscribeAuth();
    }
});
