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

// CRUD Operations
async function saveBook(book) {
    try {
        if (book.id) {
            // Update existing book
            await db.collection('books').doc(book.id).update({
                title: book.title,
                author: book.author,
                year: book.year || null,
                pages: book.pages || null,
                genre: book.genre,
                status: book.status,
                rating: book.rating || 0,
                notes: book.notes || '',
                coverUrl: book.coverUrl || '',
                updatedAt: new Date()
            });
        } else {
            // Create new book
            const docRef = await db.collection('books').add({
                title: book.title,
                author: book.author,
                year: book.year || null,
                pages: book.pages || null,
                genre: book.genre,
                status: book.status,
                rating: book.rating || 0,
                notes: book.notes || '',
                coverUrl: book.coverUrl || '',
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
        await db.collection('books').doc(bookId).delete();
    } catch (error) {
        console.error('Error eliminando libro:', error);
        throw error;
    }
}

function setupBooksListener(callback) {
    try {
        return db.collection('books')
            .orderBy('updatedAt', 'desc')
            .onSnapshot((querySnapshot) => {
                const books = [];
                querySnapshot.forEach((doc) => {
                    books.push({
                        id: doc.id,
                        ...doc.data()
                    });
                });
                callback(books);
            });
    } catch (error) {
        console.error('Error configurando listener:', error);
    }
}

function initializeFirebase() {
    console.log('✅ Firebase está inicializado');
}
