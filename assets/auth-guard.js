// auth-guard.js
//
// Подключается в <head> каждого калькулятора (calculators/*.html), ДО того
// как страница что-либо покажет. Раньше все калькуляторы были встроены
// gzip+base64 прямо внутрь hub.html и физически не существовали как
// отдельный URL — открыть их можно было только пройдя экран входа. Теперь
// это настоящие отдельные файлы (проще в поддержке, меньше суммарный вес
// репозитория без потери сжатия при передаче — GitHub Pages сам гзипует
// ответы), а значит прямая ссылка на файл в обход хаба технически возможна.
// Этот файл — простая проверка на стороне браузера, которая не даёт странице
// открыться, если человек не вошёл через тот же Firebase-логин, что и в
// index.html. Настоящие данные (клиенты, файлы, список пользователей)
// защищены отдельно — правилами Firestore/Storage — и не зависят от этой
// проверки; она только про сам интерфейс калькулятора.
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.13.0/firebase-app.js";
import {
  getAuth, onAuthStateChanged, setPersistence, browserLocalPersistence
} from "https://www.gstatic.com/firebasejs/10.13.0/firebase-auth.js";
import {
  getFirestore, doc, getDoc
} from "https://www.gstatic.com/firebasejs/10.13.0/firebase-firestore.js";

// Не секрет — конфиг Firebase веб-приложения всегда виден в открытом виде
// в клиентском коде любого Firebase-сайта; реальный доступ проверяется
// правилами Firestore/Storage на сервере, не этим объектом.
const firebaseConfig = {
  apiKey: "AIzaSyD1ymbBxnF8E6BfQOBl1awOl1u5LepxPuk",
  authDomain: "kargomind-8440d.firebaseapp.com",
  projectId: "kargomind-8440d",
  storageBucket: "kargomind-8440d.firebasestorage.app",
  messagingSenderId: "918125670203",
  appId: "1:918125670203:web:e26a28a915fdd8755f111e",
  measurementId: "G-YPL8J5NWJL",
};

// ВАЖНО: initializeApp БЕЗ второго аргумента (имени) — то есть под тем же
// "[DEFAULT]" именем, что и в index.html. Firebase хранит сессию входа в
// localStorage под ключом вида "firebase:authUser:<apiKey>:<имя приложения>" —
// если бы здесь было своё уникальное имя (как у одноразового "secondary-…"
// приложения в панели администратора, что сделано намеренно, чтобы не
// затронуть сессию самого админа), эта проверка никогда бы не видела уже
// выполненный на index.html вход и всегда отправляла бы обратно на экран
// входа даже вошедших пользователей.
const guardApp = initializeApp(firebaseConfig);
const auth = getAuth(guardApp);
const db = getFirestore(guardApp);

function goToLogin() {
  const here = encodeURIComponent(location.pathname.split('/').pop() || '');
  location.replace('../index.html' + (here ? '?next=' + here : ''));
}

function reveal() {
  document.documentElement.removeAttribute('data-guard-hide');
}

setPersistence(auth, browserLocalPersistence).catch(() => {});

onAuthStateChanged(auth, async (user) => {
  if (!user || !user.email) { goToLogin(); return; }
  try {
    const snap = await getDoc(doc(db, 'allowed_users', user.email.toLowerCase()));
    if (snap.exists()) reveal();
    else goToLogin();
  } catch (e) {
    // Сеть/офлайн и т.п. — не показываем калькулятор "на всякий случай",
    // отправляем на экран входа, там будет понятная ошибка.
    goToLogin();
  }
});
