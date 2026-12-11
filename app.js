import { auth, db } from "./firebase.js";
import { createUserWithEmailAndPassword, signInWithEmailAndPassword, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { collection, doc, getDoc, getDocs, setDoc, addDoc, query, where, orderBy, limit, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const $ = id => document.getElementById(id);
let currentUser = null, currentProfile = null;
const bloodGroups = ["A+","A-","B+","B-","AB+","AB-","O+","O-"];
function message(id, text, error=false){ const el=$(id); if(el){el.textContent=text;el.style.color=error?"#b42335":"#18794e";} }
function showPage(name){
  document.querySelectorAll(".page").forEach(p=>p.classList.add("hidden"));
  const page=$(name+"Page"); if(page) page.classList.remove("hidden");
  if(name==="notifications") loadNotifications();
  if(name==="admin") loadAdmin();
}
$("loginTab").onclick=()=>{ $("loginForm").classList.remove("hidden");$("registerForm").classList.add("hidden");$("loginTab").classList.add("active");$("registerTab").classList.remove("active"); };
$("registerTab").onclick=()=>{ $("registerForm").classList.remove("hidden");$("loginForm").classList.add("hidden");$("registerTab").classList.add("active");$("loginTab").classList.remove("active"); };
$("loginForm").addEventListener("submit",async e=>{
  e.preventDefault(); message("authMessage","Signing in…");
  try{await signInWithEmailAndPassword(auth,$("loginEmail").value.trim(),$("loginPassword").value);message("authMessage","Login successful.");}
  catch(err){message("authMessage",friendly(err),true);}
});
$("registerForm").addEventListener("submit",async e=>{
  e.preventDefault(); message("authMessage","Creating account…");
  try{
    const name=$("regName").value.trim(), email=$("regEmail").value.trim(), blood=$("regBlood").value, city=$("regCity").value.trim(), phone=$("regPhone").value.trim();
    if(!bloodGroups.includes(blood)) throw new Error("Please select a valid blood group.");
    const cred=await createUserWithEmailAndPassword(auth,email,$("regPassword").value);
    await setDoc(doc(db,"users",cred.user.uid),{name,email,role:"donor",bloodGroup:blood,city,phone,consent:true,createdAt:serverTimestamp()});
    message("authMessage","Registration successful.");
  }catch(err){message("authMessage",friendly(err),true);}
});
function friendly(err){return err.code==="auth/email-already-in-use"?"This email is already registered.":err.code==="auth/invalid-credential"?"Incorrect email or password.":err.message||"Something went wrong.";}
onAuthStateChanged(auth,async user=>{
  currentUser=user;
  if(!user){$("authPage").classList.remove("hidden");$("appPage").classList.add("hidden");$("nav").classList.add("hidden");return;}
  try{
    const snap=await getDoc(doc(db,"users",user.uid));
    if(!snap.exists()) throw new Error("Profile not found. Contact the project administrator.");
    currentProfile=snap.data();
    $("authPage").classList.add("hidden");$("appPage").classList.remove("hidden");$("nav").classList.remove("hidden");
    $("welcomeTitle").textContent="Welcome, "+(currentProfile.name||"User");
    $("userRole").textContent=currentProfile.role==="admin"?"Administrator":"Donor";
    $("adminNav").classList.toggle("hidden",currentProfile.role!=="admin");
    showPage("search");
  }catch(err){alert(err.message);await signOut(auth);}
});
$("logoutBtn").onclick=()=>signOut(auth);
document.querySelectorAll("[data-page]").forEach(btn=>btn.addEventListener("click",()=>showPage(btn.dataset.page)));

$("searchForm").addEventListener("submit",async e=>{
  e.preventDefault(); $("donorResults").textContent="Searching…";
  try{
    const blood=$("searchBlood").value, city=$("searchCity").value.trim().toLowerCase();
    // Firestore query filters by blood group; city filtering is done locally for case-insensitive matching.
    let q=collection(db,"users");
    if(blood) q=query(q,where("bloodGroup","==",blood));
    const snap=await getDocs(q);
    const donors=snap.docs.map(d=>({id:d.id,...d.data()})).filter(d=>d.role==="donor"&&d.consent===true&&d.id!==currentUser.uid&&(!city||(d.city||"").toLowerCase().includes(city)));
    $("donorResults").innerHTML=donors.length?donors.map(d=>`<article class="donor"><div><h3>${esc(d.name||"Donor")} · ${esc(d.bloodGroup||"")}</h3><p>${esc(d.city||"")}</p><p>${esc(d.phone||"Contact not provided")}</p></div><a href="tel:${escAttr(d.phone||"")}">Call donor</a></article>`).join(""):"No matching opted-in donors found.";
  }catch(err){$("donorResults").textContent=friendly(err);}
});
$("emergencyForm").addEventListener("submit",async e=>{
  e.preventDefault();message("emMessage","Submitting request…");
  try{
    const data={requesterName:$("emName").value.trim(),bloodGroup:$("emBlood").value,city:$("emCity").value.trim(),hospital:$("emHospital").value.trim(),phone:$("emPhone").value.trim(),units:Number($("emUnits").value),details:$("emDetails").value.trim(),status:"Open",createdBy:currentUser.uid,createdAt:serverTimestamp()};
    if(!bloodGroups.includes(data.bloodGroup)||data.units<1)throw new Error("Check the blood group and units.");
    const ref=await addDoc(collection(db,"emergencyRequests"),data);
    // In-app notice visible to signed-in users. For production, send targeted push/email via a trusted server function.
    await addDoc(collection(db,"notifications"),{title:"New emergency request",body:`${data.bloodGroup} needed in ${data.city}. Request at ${data.hospital}.`,requestId:ref.id,createdAt:serverTimestamp(),createdBy:currentUser.uid});
    message("emMessage","Request submitted successfully. Request ID: "+ref.id);
    $("emergencyForm").reset();
  }catch(err){message("emMessage",friendly(err),true);}
});
async function loadNotifications(){
  $("notificationList").textContent="Loading…";
  try{
    const snap=await getDocs(query(collection(db,"notifications"),orderBy("createdAt","desc"),limit(30)));
    $("notificationList").innerHTML=snap.empty?"No notifications yet.":snap.docs.map(d=>`<article class="notice"><strong>${esc(d.data().title||"Notification")}</strong><p>${esc(d.data().body||"")}</p></article>`).join("");
  }catch(err){$("notificationList").textContent=friendly(err);}
}
async function loadAdmin(){
  if(currentProfile?.role!=="admin"){showPage("search");return;}
  $("adminStats").textContent="Loading…";
  try{
    const [users,requests]=await Promise.all([getDocs(collection(db,"users")),getDocs(query(collection(db,"emergencyRequests"),orderBy("createdAt","desc"),limit(30)))]);
    const donors=users.docs.map(d=>d.data()).filter(d=>d.role==="donor");
    $("adminStats").innerHTML=`<div class="stat"><strong>${donors.length}</strong>Registered donors</div><div class="stat"><strong>${requests.size}</strong>Recent requests</div><div class="stat"><strong>${donors.filter(d=>d.consent).length}</strong>Opted-in donors</div>`;
    $("adminRequests").innerHTML=requests.empty?"No requests yet.":requests.docs.map(d=>{const r=d.data();return `<article class="request"><strong>${esc(r.bloodGroup)} · ${esc(r.city)}</strong><p>${esc(r.hospital)} · ${esc(r.phone)} · ${esc(String(r.units))} unit(s)</p><small>Status: ${esc(r.status||"Open")}</small></article>`;}).join("");
    $("adminDonors").innerHTML=donors.length?`<table><thead><tr><th>Name</th><th>Blood</th><th>City</th><th>Consent</th></tr></thead><tbody>${donors.map(d=>`<tr><td>${esc(d.name||"")}</td><td>${esc(d.bloodGroup||"")}</td><td>${esc(d.city||"")}</td><td>${d.consent?"Yes":"No"}</td></tr>`).join("")}</tbody></table>`:"No donors.";
  }catch(err){$("adminStats").textContent=friendly(err);}
}
function esc(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function escAttr(s){return esc(s).replace(/`/g,"&#96;");}
