// Pinned CDN version; no build step or private credentials.
import {initializeApp} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js';
import {getAuth,onAuthStateChanged,signInWithPopup,GoogleAuthProvider,setPersistence,browserLocalPersistence,browserSessionPersistence,signOut} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js';
import {getFirestore,collection,doc,getDocsFromServer,runTransaction,serverTimestamp} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js';
export function connect(config){
 const app=initializeApp(config),auth=getAuth(app),db=getFirestore(app);
 const ref=(uid,key)=>doc(db,'academyLearners',uid,'progress',key);
 return {
  watch:cb=>onAuthStateChanged(auth,cb),
  async login(remember){await setPersistence(auth,remember?browserLocalPersistence:browserSessionPersistence);const p=new GoogleAuthProvider();p.setCustomParameters({prompt:'select_account'});return signInWithPopup(auth,p)},
  logout:()=>signOut(auth),
  async load(uid){const snap=await getDocsFromServer(collection(db,'academyLearners',uid,'progress'));return Object.fromEntries(snap.docs.map(d=>[d.id,d.data()]));},
  async commit(uid,key,events,model){return runTransaction(db,async tx=>{const r=ref(uid,key),old=await tx.get(r),data=model.commit(key,old.exists()?old.data():null,events);tx.set(r,{...data,updatedAt:serverTimestamp()});return data;});}
 };
}
