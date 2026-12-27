// Pinned Firebase Web SDK. Password handling stays entirely with Firebase Authentication.
import {initializeApp} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js';
import {getAuth,onAuthStateChanged,signInWithPopup,GoogleAuthProvider,setPersistence,browserLocalPersistence,browserSessionPersistence,signOut,signInWithEmailAndPassword,createUserWithEmailAndPassword,sendPasswordResetEmail,sendEmailVerification,reload} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js';
import {getFirestore,collection,doc,getDocsFromServer,runTransaction,serverTimestamp} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js';
export function connect(config){
 const app=initializeApp(config),auth=getAuth(app),db=getFirestore(app);
 const ref=(uid,key)=>doc(db,'academyLearners',uid,'progress',key);
 const persistence=remember=>setPersistence(auth,remember?browserLocalPersistence:browserSessionPersistence);
 return {
  watch:cb=>onAuthStateChanged(auth,cb),
  async login(remember){await persistence(remember);const p=new GoogleAuthProvider();p.setCustomParameters({prompt:'select_account'});return signInWithPopup(auth,p)},
  async loginEmail(email,password,remember){await persistence(remember);return signInWithEmailAndPassword(auth,email,password)},
  async registerEmail(email,password,remember){
   await persistence(remember);
   const credential=await createUserWithEmailAndPassword(auth,email,password);
   // Creation has succeeded even if the verification email cannot be delivered.
   // Account settings offers a retry; no credentials are stored by the LMS.
   let timer;try{await Promise.race([sendEmailVerification(credential.user),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Verification request timed out')),8000)})])}catch{}finally{clearTimeout(timer)}
   return credential;
  },
  async resetPassword(email){try{await sendPasswordResetEmail(auth,email)}catch(e){if(e?.code!=='auth/user-not-found')throw e}},
  async sendVerification(){const u=auth.currentUser;if(!u)throw Error('Sign in first');if(!u.emailVerified)await sendEmailVerification(u)},
  async refreshUser(){const u=auth.currentUser;if(!u)throw Error('Sign in first');await reload(u);return auth.currentUser},
  logout:()=>signOut(auth),
  async load(uid){const snap=await getDocsFromServer(collection(db,'academyLearners',uid,'progress'));return Object.fromEntries(snap.docs.map(d=>[d.id,d.data()]));},
  async commit(uid,key,events,model){return runTransaction(db,async tx=>{const r=ref(uid,key),old=await tx.get(r),data=model.commit(key,old.exists()?old.data():null,events);tx.set(r,{...data,updatedAt:serverTimestamp()});return data;});}
 };
}
