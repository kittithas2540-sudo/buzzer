import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js';
import { getAuth, signInAnonymously } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js';
import { getDatabase } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-database.js';
import { firebaseConfig } from './firebase-config.js';
const app = initializeApp(firebaseConfig);
export const db = getDatabase(app);
export const auth = getAuth(app);
export async function login() {
  if (auth.currentUser) return auth.currentUser;
  return (await signInAnonymously(auth)).user;
}
export const roomRef = code => 'rooms/' + code;
export const byId = id => document.getElementById(id);
export function showError(element, err) {
  console.error(err);
  element.textContent = typeof err === 'string' ? err : (err?.message || 'เกิดข้อผิดพลาด');
}
export const formatRoom = value => String(value ?? '').replace(/\D/g,'').slice(0,6);
export function fileCsv(filename, rows) {
  const quote = value => {
    let s = String(value ?? '');
    if (/^[=+@\-\t\r]/.test(s)) s = "'" + s;
    return '"' + s.replace(/"/g,'""') + '"';
  };
  const csv = '\ufeff' + rows.map(r => r.map(quote).join(',')).join('\r\n');
  const url = URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));
  const a = document.createElement('a'); a.href=url; a.download=filename; a.click();
  setTimeout(()=>URL.revokeObjectURL(url),1500);
}