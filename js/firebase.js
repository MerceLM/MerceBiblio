// Firebase Configuration
const firebaseConfig = {
  apiKey: "AIzaSyBpvlcOcbE-R0mSvA6VoF2BJHeWmQH5T2w",
  authDomain: "mercebiblio-4c914.firebaseapp.com",
  projectId: "mercebiblio-4c914",
  storageBucket: "mercebiblio-4c914.firebasestorage.app",
  messagingSenderId: "656739331088",
  appId: "1:656739331088:web:2581c8ee8d3e73d52cae95"
};

// Initialize Firebase
if (!firebase.apps.length) {
    firebase.initializeApp(firebaseConfig);
}

const db = firebase.firestore();
const auth = firebase.auth();
const googleProvider = new firebase.auth.GoogleAuthProvider();

function getCurrentUser() {
    return auth.currentUser;
}

function onAuthUserChanged(callback) {
    return auth.onAuthStateChanged(callback);
}

async function signInWithGoogle() {
    await auth.signInWithPopup(googleProvider);
}

async function signOutUser() {
    await auth.signOut();
}

// CRUD Operations
async function saveBook(book) {
    try {
        const currentUser = getCurrentUser();
        if (!currentUser) {
            throw new Error('Debes iniciar sesión para guardar libros.');
        }

        const today = new Date().toISOString().slice(0, 10);
        if (book.id) {
            // Update existing book
            await db.collection('libros').doc(book.id).update({
                titulo: book.titulo,
                autor: book.autor,
                anyo: book.anyo || null,
                paginas: String(book.paginas || '').trim(),
                genero: firebase.firestore.FieldValue.delete(),
                coleccion: book.coleccion || '',
                status: book.status,
                puntuacion: book.puntuacion || 0,
                notas: firebase.firestore.FieldValue.delete(),
                portada: book.portada || '',
                sinopsis: book.sinopsis || '',
                isbn: book.isbn || '',
                openLibraryWorkKey: book.openLibraryWorkKey || '',
                fechaIntroduccion: book.fechaIntroduccion || today,
                fechaLectura: book.fechaLectura || null,
                ownerUid: currentUser.uid,
                updatedAt: new Date()
            });
        } else {
            // Create new book
            const docRef = await db.collection('libros').add({
                titulo: book.titulo,
                autor: book.autor,
                anyo: book.anyo || null,
                paginas: String(book.paginas || '').trim(),
                coleccion: book.coleccion || '',
                status: book.status,
                puntuacion: book.puntuacion || 0,
                portada: book.portada || '',
                sinopsis: book.sinopsis || '',
                isbn: book.isbn || '',
                openLibraryWorkKey: book.openLibraryWorkKey || '',
                fechaIntroduccion: book.fechaIntroduccion || today,
                fechaLectura: book.fechaLectura || null,
                ownerUid: currentUser.uid,
                createdAt: new Date(),
                updatedAt: new Date()
            });
            return docRef.id;
        }
    } catch (error) {
        console.error('Error guardando libro:', error);
        throw error;
    }
}

async function deleteBook(bookId) {
    try {
        const currentUser = getCurrentUser();
        if (!currentUser) {
            throw new Error('Debes iniciar sesión para eliminar libros.');
        }
        await db.collection('libros').doc(bookId).delete();
    } catch (error) {
        console.error('Error eliminando libro:', error);
        throw error;
    }
}

function setupBooksListener(callback) {
    try {
        const currentUser = getCurrentUser();
        if (!currentUser) {
            callback([]);
            return () => {};
        }

        return db.collection('libros')
            .where('ownerUid', '==', currentUser.uid)
            .onSnapshot((querySnapshot) => {
                const libros = [];
                querySnapshot.forEach((doc) => {
                    libros.push({
                        id: doc.id,
                        ...doc.data()
                    });
                });
                // Ordenar por updatedAt descendente en cliente (evita índice compuesto)
                libros.sort((a, b) => {
                    const toMs = (v) => {
                        if (!v) return 0;
                        if (typeof v.toDate === 'function') return v.toDate().getTime();
                        return new Date(v).getTime();
                    };
                    return toMs(b.updatedAt) - toMs(a.updatedAt);
                });
                callback(libros);
            });
    } catch (error) {
        console.error('Error configurando listener:', error);
    }
}

function initializeFirebase() {
    console.log('✅ Firebase está inicializado');
}
