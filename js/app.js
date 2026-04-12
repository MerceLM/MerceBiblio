// Application Initialization

let unsubscribe;

async function startApp() {
    try {
        console.log('🚀 Inicializando MerceBiblio...');
        
        // Initialize Firebase
        initializeFirebase();
        
        // Setup real-time listeners for books
        unsubscribe = setupBooksListener(updateBooksView);
        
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
    if (unsubscribe) {
        unsubscribe();
    }
});
