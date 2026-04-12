// Application Initialization

let unsubscribeBooks;
let unsubscribeAuth;

function updateAuthUI(user) {
    const userInfo = document.getElementById('userInfo');
    const loginBtn = document.getElementById('loginBtn');
    const logoutBtn = document.getElementById('logoutBtn');

    if (!user) {
        if (userInfo) {
            userInfo.textContent = 'No has iniciado sesión';
        }
        if (loginBtn) {
            loginBtn.style.display = 'inline-flex';
        }
        if (logoutBtn) {
            logoutBtn.style.display = 'none';
        }
        return;
    }

    if (userInfo) {
        userInfo.textContent = `Sesión: ${user.displayName || user.email || 'usuario'}`;
    }
    if (loginBtn) {
        loginBtn.style.display = 'none';
    }
    if (logoutBtn) {
        logoutBtn.style.display = 'inline-flex';
    }
}

function bindAuthButtons() {
    const loginBtn = document.getElementById('loginBtn');
    const logoutBtn = document.getElementById('logoutBtn');

    if (loginBtn) {
        loginBtn.addEventListener('click', async () => {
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
