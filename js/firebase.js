// firebase.js

import { initializeApp } from 'firebase/app';
import { getFirestore, collection, getDocs, addDoc, updateDoc, deleteDoc, doc } from 'firebase/firestore';

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyBpvlcOcbE-R0mSvA6VoF2BJHeWmQH5T2w",
  authDomain: "mercebiblio-4c914.firebaseapp.com",
  projectId: "mercebiblio-4c914",
  storageBucket: "mercebiblio-4c914.firebasestorage.app",
  messagingSenderId: "656739331088",
  appId: "1:656739331088:web:2581c8ee8d3e73d52cae95"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

// Firestore CRUD operations:
// 1. Create
export const createDocument = async (collectionName, data) => {
    const docRef = await addDoc(collection(db, collectionName), data);
    console.log('Document written with ID: ', docRef.id);
};

// 2. Read
export const readDocuments = async (collectionName) => {
    const querySnapshot = await getDocs(collection(db, collectionName));
    querySnapshot.forEach((doc) => {
        console.log(`${doc.id} => ${doc.data()}`);
    });
};

// 3. Update
export const updateDocument = async (collectionName, docId, data) => {
    const docRef = doc(db, collectionName, docId);
    await updateDoc(docRef, data);
    console.log('Document updated');
};

// 4. Delete
export const deleteDocument = async (collectionName, docId) => {
    const docRef = doc(db, collectionName, docId);
    await deleteDoc(docRef);
    console.log('Document deleted');
};
