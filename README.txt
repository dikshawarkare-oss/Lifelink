BLOODLINK — BLOOD DONOR REGISTRY PROJECT
========================================

FEATURES
- Login and donor registration using Firebase Authentication
- Donor profile stored in Cloud Firestore
- Search donors by blood group and city
- Submit emergency blood requests
- In-app notifications
- Admin dashboard with donor and emergency request summaries
- Logout

REQUIREMENTS
- A Google/Firebase account
- VS Code
- Live Server extension (or another local web server)
- Internet connection

SETUP
1. Extract this ZIP file.
2. Open the extracted folder in VS Code.
3. Go to https://console.firebase.google.com/ and create a Firebase project.
4. Add a Web App in Project settings.
5. Copy the Firebase config into firebase.js, replacing every YOUR_... value.
6. In Firebase Console > Authentication > Sign-in method, enable Email/Password.
7. In Firebase Console > Firestore Database, create a database.
8. Open Firestore > Rules and publish the contents of firestore.rules.
9. In VS Code, right-click index.html and choose "Open with Live Server".
10. Register a normal donor account and test login, search, emergency request, notifications, and logout.

MAKE AN ADMIN ACCOUNT
1. First register an account normally through the app.
2. In Firebase Console > Firestore Database > users, open the document whose ID is that account's Firebase Authentication UID.
3. Change its role field from "donor" to "admin" (string value).
4. Log out and log in again. The Admin button will appear.

IMPORTANT SECURITY / PROJECT NOTES
- This is a college-project prototype, not a certified blood-bank or hospital system.
- The sample Firestore rules allow signed-in users to read donor profiles so the search page can work. This exposes donor phone numbers to every signed-in user. For a real deployment, do NOT use this simple rule: move donor search to a trusted backend and return only consented, minimum necessary contact details after proper authorization.
- Admin role must only be assigned manually by a trusted project owner. Never let users choose their own role.
- The notification feature stores in-app notices. It does not send SMS, WhatsApp, email, or push notifications. For real alerts, use a trusted server/cloud function and a verified messaging provider.
- Never claim a donor is medically eligible based on this app. Eligibility and compatibility must be checked by qualified healthcare professionals.
- Do not put service-account private keys in frontend JavaScript.
