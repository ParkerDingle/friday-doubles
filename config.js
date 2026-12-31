/* Shared scores for the hosted version: the address of the club's Firebase Realtime Database.
   It isn't a password. Who can read and write what is decided by database.rules.json.
   If this were null, every phone would keep its own practice copy. */
window.FIREBASE = { databaseURL: "https://friday-doubles-default-rtdb.firebaseio.com", projectId: "friday-doubles" };
