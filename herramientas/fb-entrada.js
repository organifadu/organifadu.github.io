// Lo que se usa de Firebase 13.5.0. fb.js sale de acá:
//   npm i firebase@13.5.0 esbuild && npx esbuild herramientas/fb-entrada.js --bundle --minify --format=esm --outfile=fb.js
export { initializeApp } from 'firebase/app';
export { GoogleAuthProvider, browserLocalPersistence, browserPopupRedirectResolver, createUserWithEmailAndPassword, indexedDBLocalPersistence, initializeAuth, onAuthStateChanged, sendPasswordResetEmail, signInWithEmailAndPassword, signInWithPopup, signOut, updateProfile } from 'firebase/auth';
export { clearIndexedDbPersistence, doc, getDoc, initializeFirestore, memoryLocalCache, persistentLocalCache, persistentMultipleTabManager, setDoc, terminate, collection, getDocFromServer, getDocs, query, orderBy, limit, startAfter, writeBatch, serverTimestamp, increment, getAggregateFromServer, count, average, where, runTransaction, getDocFromCache, getDocsFromServer, Bytes } from 'firebase/firestore';
