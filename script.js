// =====================================
// لاجورد هندوکش - اتصال Firebase
// =====================================

const firebaseConfig = {
  apiKey: "AIzaSyDJNb2yiqWg1lC7UTn4qu1v5k5MNjCFigY",
  authDomain: "lajward-hindukush-wifi.firebaseapp.com",
  projectId: "lajward-hindukush-wifi",
  storageBucket: "lajward-hindukush-wifi.firebasestorage.app",
  messagingSenderId: "114162231235",
  appId: "1:114162231235:web:5a2e45d88eadaf97157f76"
};

if (!firebase.apps.length) {
  firebase.initializeApp(firebaseConfig);
}

const auth = firebase.auth();
const db = firebase.firestore();

// =====================================
// عناصر پنل مدیریت
// =====================================

const adminOpen = document.getElementById("adminOpen");
const adminPanel = document.getElementById("adminPanel");
const adminLoginForm = document.getElementById("adminLoginForm");
const adminMessage = document.getElementById("adminMessage");
const adminDashboard = document.getElementById("adminDashboard");
const adminPrivateData = document.getElementById("adminPrivateData");

adminMessage.textContent = "آماده ورود مدیر";

// =====================================
// اصلاح نوشته‌های صفحه
// =====================================

const walker = document.createTreeWalker(
  document.body,
  NodeFilter.SHOW_TEXT
);

while (walker.nextNode()) {
  const node = walker.currentNode;

  if (!["SCRIPT", "STYLE"].includes(node.parentElement.tagName)) {
    node.nodeValue = node.nodeValue.replace(/گیگابایت/g, "جی بی");
  }
}

// =====================================
// انتخاب جایزه
// =====================================

document.querySelectorAll(".choose-button").forEach(button => {
  button.addEventListener("click", () => {
    document.getElementById("package").value =
      button.dataset.package;

    document.getElementById("registration").scrollIntoView({
      behavior: "smooth"
    });
  });
});

// =====================================
// باز کردن پنل مدیریت
// =====================================

adminOpen.addEventListener("click", () => {
  adminPanel.scrollIntoView({
    behavior: "smooth"
  });
});

// =====================================
// ورود امن مدیر
// =====================================

adminLoginForm.addEventListener("submit", async event => {
  event.preventDefault();

  adminMessage.textContent = "در حال بررسی معلومات...";

  const email = document.getElementById("adminEmail").value.trim();
  const password = document.getElementById("adminPassword").value;
  const loginButton = adminLoginForm.querySelector("button");

  loginButton.disabled = true;
  adminDashboard.hidden = true;
  adminPrivateData.textContent = "";

  try {
    const result = await auth.signInWithEmailAndPassword(
      email,
      password
    );

    const uid = result.user.uid;

    const adminDoc = await db.collection("admin").doc(uid).get();

    if (!adminDoc.exists) {
      throw new Error("سند مدیر در دیتابیس پیدا نشد.");
    }

    const adminData = adminDoc.data();

    if (adminData.role !== "admin") {
      throw new Error("این حساب صلاحیت مدیریت ندارد.");
    }

    adminMessage.textContent =
      "ورود مدیر موفقانه انجام شد. خوش آمدید!";

    adminLoginForm.hidden = true;
    adminDashboard.hidden = false;

    adminPrivateData.textContent =
      "صلاحیت مدیر تأیید شد.";

    adminLoginForm.reset();

  } catch (error) {

    adminLoginForm.hidden = false;
    adminDashboard.hidden = true;
    adminPrivateData.textContent = "";

    try {
      await auth.signOut();
    } catch (logoutError) {
      console.error(logoutError);
    }

    adminMessage.textContent =
      "خطا در ورود: " + error.message;

  } finally {
    loginButton.disabled = false;
  }
});

// =====================================
// خروج مدیر
// =====================================

document.getElementById("logoutButton").addEventListener("click", async () => {

  adminDashboard.hidden = true;
  adminPrivateData.textContent = "";

  try {
    await auth.signOut();

    adminLoginForm.hidden = false;
    adminLoginForm.reset();

    adminMessage.textContent =
      "از حساب مدیریت خارج شدید.";

  } catch (error) {
    adminMessage.textContent =
      "خطا در خروج: " + error.message;
  }
});

auth.onAuthStateChanged(user => {
  if (!user) {
    adminDashboard.hidden = true;
    adminLoginForm.hidden = false;
    adminPrivateData.textContent = "";
  }
});

// =====================================
// ثبت‌نام رایگان جشنواره
// =====================================

document.getElementById("registrationForm")
.addEventListener("submit", async event => {
  event.preventDefault();

  const form = event.currentTarget;
  const message = document.getElementById("registrationMessage");
  const button = document.getElementById("registerButton");

  const name = document.getElementById("customerName").value.trim();

  const phone = document.getElementById("customerPhone").value.trim()
    .replace(/[۰-۹]/g, n => "۰۱۲۳۴۵۶۷۸۹".indexOf(n))
    .replace(/[٠-٩]/g, n => "٠١٢٣٤٥٦٧٨٩".indexOf(n));

  const invitedCount = Number(
    document.getElementById("invitedCount").value
  );

  if (name.length < 2 || name.length > 100) {
    message.textContent = "لطفاً نام کامل خود را وارد کنید.";
    return;
  }

  if (!/^07[0-9]{8}$/.test(phone)) {
    message.textContent = "شماره واتساپ معتبر وارد کنید.";
    return;
  }

  if (!Number.isInteger(invitedCount) || invitedCount < 10) {
    message.textContent = "حداقل ۱۰ دوست معرفی کنید.";
    return;
  }

  button.disabled = true;
  message.textContent = "در حال ثبت درخواست...";

  try {
    const settingsDoc = await db
  .collection("Settings")
  .doc("Genral")
  .get({ source: "server" });

if (!settingsDoc.exists) {
  message.textContent = "⚠️ تنظیمات جشنواره در دسترس نیست.";
  return;
}

if (settingsDoc.data().Status !== "Active") {
  message.textContent = "⚠️ سیستم فعلاً غیرفعال است.";
  return;
}

if (settingsDoc.data().RegistrationOpen !== true) {
  message.textContent = "🔒 مهلت ثبت‌نام جشنواره به پایان رسیده است.";
  return;
}
    await db.collection("participants").doc(phone).set({
      name: name,
      phone: phone,
      invitedCount: invitedCount,
      status: "pending",
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    });

    message.textContent =
      "✅ درخواست شما ثبت شد. منتظر تأیید مدیر باشید.";

    form.reset();

} catch (error) {
 if (error.code === "permission-denied") {
  message.textContent =
    "⚠️ ثبت‌نام مجاز نیست. ممکن است شماره شما قبلاً ثبت شده باشد.";
} else if (
  error.code === "unavailable" ||
  error.code === "deadline-exceeded"
) {
  message.textContent =
    "❌ خطا در اتصال به سیستم. لطفاً دوباره تلاش کنید.";
} else {
  message.textContent =
    "❌ خطا در ثبت درخواست. لطفاً دوباره تلاش کنید.";
}
  } finally {
    button.disabled = false;
  }
});

// دریافت وضعیت سیستم از Firebase

auth.onAuthStateChanged(async (user) => {
  const status = document.getElementById("systemStatus");

  if (!status) return;

  status.textContent = "در انتظار بررسی";

  if (!user) return;

  try {
    const doc = await db
      .collection("Settings")
      .doc("Genral")
      .get({ source: "server" });

    if (auth.currentUser?.uid !== user.uid) return;

    if (doc.exists && doc.data().Status === "Active") {
      status.textContent = "🟢 فعال";
      status.style.color = "#8ee6ac";
    } else {
      status.textContent = "وضعیت نامشخص";
    }
  } catch (error) {
    status.textContent = "خطا در دریافت وضعیت";
  }
});
auth.onAuthStateChanged(async (user) => {
  const el = document.getElementById("registrationStatus");
  if (!el) return;

  el.textContent = "در انتظار بررسی";

  if (!user) return;

  try {
    const doc = await db.collection("Settings")
      .doc("Genral")
      .get({ source: "server" });

    if (auth.currentUser?.uid !== user.uid) return;

    const open = doc.exists &&
      doc.data().RegistrationOpen === true;

    el.textContent = open ? "🟢 باز" : "🔴 بسته";
    el.style.color = open ? "#8ee6ac" : "#ff7777";

  } catch (error) {
    el.textContent = "خطا در دریافت وضعیت";
  }
});
// کنترل باز و بسته کردن ثبت‌نام

(() => {
  const openBtn = document.getElementById("openRegistration");
  const closeBtn = document.getElementById("closeRegistration");
  const msg = document.getElementById("festivalMessage");
  const status = document.getElementById("registrationStatus");
  const settings = db.collection("Settings").doc("Genral");

  async function refreshControls() {
    openBtn.disabled = true;
    closeBtn.disabled = true;

    const user = auth.currentUser;
    if (!user) return;

    try {
      const admin = await db.collection("admin")
        .doc(user.uid).get({ source: "server" });

      if (!admin.exists || admin.data().role !== "admin") return;

      const doc = await settings.get({ source: "server" });

      if (auth.currentUser?.uid !== user.uid) return;
      if (!doc.exists || doc.data().Status !== "Active") return;

      const open = doc.data().RegistrationOpen === true;

      openBtn.disabled = open;
      closeBtn.disabled = !open;

      status.textContent = open ? "🟢 باز" : "🔴 بسته";
      status.style.color = open ? "#8ee6ac" : "#ff7777";

      msg.textContent = open
        ? "ثبت‌نام جشنواره باز است."
        : "ثبت‌نام جشنواره بسته است.";

    } catch (error) {
      msg.textContent = "خطا در دریافت وضعیت جشنواره.";
    }
  }

  async function changeRegistration(open) {
    openBtn.disabled = true;
    closeBtn.disabled = true;

    try {
      await settings.update({
        RegistrationOpen: open
      });

      await refreshControls();

    } catch (error) {
      await refreshControls();
      msg.textContent = "خطا در تغییر وضعیت ثبت‌نام.";
    }
  }

  openBtn.addEventListener("click", () => {
    changeRegistration(true);
  });

  closeBtn.addEventListener("click", () => {
    changeRegistration(false);
  });

  auth.onAuthStateChanged(refreshControls);
})();
// مدیریت اشتراک‌کنندگان جشنواره

(() => {
  const list = document.getElementById("participantsList");
  const msg = document.getElementById("participantsMessage");
  const refresh = document.getElementById("refreshParticipants");

  let unsubscribe = null;
  let session = 0;

  function clearList() {
    list.replaceChildren();
    document.getElementById("totalParticipants").textContent = "0";
    document.getElementById("pendingParticipants").textContent = "0";
    document.getElementById("approvedParticipants").textContent = "0";
    document.getElementById("rejectedParticipants").textContent = "0";
  }

  async function loadParticipants() {
    const currentSession = ++session;

    if (unsubscribe) {
      unsubscribe();
      unsubscribe = null;
    }

    clearList();
    refresh.disabled = true;

    const user = auth.currentUser;

    if (!user) {
      msg.textContent = "ابتدا وارد مدیریت شوید.";
      return;
    }

    msg.textContent = "در حال دریافت معلومات...";

    try {
      const admin = await db.collection("admin")
        .doc(user.uid).get({ source: "server" });

      if (currentSession !== session) return;

      if (auth.currentUser?.uid !== user.uid) return;

      if (!admin.exists || admin.data().role !== "admin") {
        msg.textContent = "دسترسی مجاز نیست.";
        return;
      }

      refresh.disabled = false;

      unsubscribe = db.collection("participants")
        .orderBy("createdAt", "desc")
        .onSnapshot(snapshot => {

          if (currentSession !== session) return;
          if (auth.currentUser?.uid !== user.uid) return;

          clearList();

          let pending = 0;
          let approved = 0;
          let rejected = 0;
          snapshot.forEach(doc => {
            const data = doc.data();

            if (data.status === "pending") pending++;
            if (data.status === "approved") approved++;
           if (data.status === "rejected") rejected++;
            const card = document.createElement("div");

            card.style.cssText =
              "background:#102744;padding:15px;border:1px solid #405c7d;border-radius:12px;";

            const details = [
              "👤 نام: " + data.name,
              "📱 واتساپ: " + data.phone,
              "👥 دوستان معرفی‌شده: " + data.invitedCount,
              "وضعیت: " + (
                data.status === "approved" ? "✅ تأییدشده" :
                data.status === "rejected" ? "❌ ردشده" :
                "⏳ در انتظار تأیید"
              )
            ];

            details.forEach(value => {
              const p = document.createElement("p");
              p.textContent = value;
              card.appendChild(p);
            });

            function addButton(label, newStatus, color) {
              const btn = document.createElement("button");

              btn.type = "button";
              btn.textContent = label;
              btn.className = "main-button";
              btn.style.background = color;
              btn.style.color = "white";
              btn.style.margin = "5px";
              btn.disabled = data.status === newStatus;

              btn.addEventListener("click", async () => {
                if (auth.currentUser?.uid !== user.uid) return;
                if (!confirm(label + "؟")) return;

                btn.disabled = true;

                try {
                  await doc.ref.update({
                    status: newStatus
                  });
                } catch (error) {
                  msg.textContent = "خطا در تغییر وضعیت.";
                  btn.disabled = false;
                }
              });

              card.appendChild(btn);
            }

            addButton("✅ تأیید درخواست", "approved", "#198754");
            addButton("❌ رد درخواست", "rejected", "#b83232");

            list.appendChild(card);
          });

          document.getElementById("totalParticipants")
            .textContent = snapshot.size;

          document.getElementById("pendingParticipants")
            .textContent = pending;

          document.getElementById("approvedParticipants")
            .textContent = approved;
           document.getElementById("rejectedParticipants")
          .textContent = rejected;
          msg.textContent = snapshot.empty
            ? "هنوز کسی ثبت‌نام نکرده است."
            : "فهرست اشتراک‌کنندگان به‌روز است.";

        }, error => {
          if (currentSession !== session) return;
          clearList();
          msg.textContent = "خطا در دریافت فهرست.";
        });

    } catch (error) {
      if (currentSession !== session) return;
      msg.textContent = "خطا در بررسی دسترسی مدیر.";
    }
  }

  refresh.addEventListener("click", loadParticipants);

  auth.onAuthStateChanged(loadParticipants);
})();
// کنترل دکمه آغاز قرعه‌کشی
(() => {
  const drawBtn = document.getElementById("startDraw");

  drawBtn.disabled = true;

  let unsubscribe = null;

  auth.onAuthStateChanged(async user => {
    if (unsubscribe) {
      unsubscribe();
      unsubscribe = null;
    }

    drawBtn.disabled = true;

    if (!user) return;

    try {
      const admin = await db.collection("admin")
        .doc(user.uid).get({ source: "server" });

      if (auth.currentUser?.uid !== user.uid) return;

      if (!admin.exists || admin.data().role !== "admin") return;

      unsubscribe = db.collection("Settings")
        .doc("Genral")
        .onSnapshot(doc => {
          drawBtn.disabled = !(
            auth.currentUser?.uid === user.uid &&
            doc.exists &&
            doc.data().Status === "Active" &&
            doc.data().RegistrationOpen === false
          );
        }, () => {
          drawBtn.disabled = true;
        });

    } catch (error) {
      drawBtn.disabled = true;
    }
  });
})();
// اجرای قرعه‌کشی جشنواره اول
(() => {
  const btn = document.getElementById("startDraw");
  if (!btn) return;

  let running = false;

  btn.addEventListener("click", async () => {
    if (running || btn.disabled) return;

    const user = auth.currentUser;
    if (!user) return;

    running = true;
    btn.disabled = true;

    try {
      const admin = await db.collection("admin")
        .doc(user.uid).get({ source: "server" });

      if (!admin.exists || admin.data().role !== "admin") {
        alert("شما دسترسی مدیریت ندارید.");
        return;
      }

      const settingsRef = db.collection("Settings")
        .doc("Genral");

      const drawRef = db.collection("draws")
        .doc("firstFestival");

      const resultRef = db.collection("results")
        .doc("firstFestival");

      const settings = await settingsRef.get({
        source: "server"
      });

      if (!settings.exists ||
          settings.data().Status !== "Active" ||
          settings.data().RegistrationOpen !== false) {
        alert("ابتدا ثبت‌نام را ببندید.");
        return;
      }

      const draw = await drawRef.get({
        source: "server"
      });

      if (!draw.exists || draw.data().status !== "pending") {
        alert("قرعه‌کشی آماده نیست یا قبلاً انجام شده است.");
        return;
      }

      const approved = await db.collection("participants")
        .where("status", "==", "approved")
        .get({ source: "server" });

      if (approved.empty) {
        alert("هیچ اشتراک‌کننده تأییدشده‌ای وجود ندارد.");
        return;
      }

      if (!confirm(
        "تعداد افراد تأییدشده: " + approved.size +
        "\nآیا قرعه‌کشی آغاز شود؟"
      )) return;

      const random = new Uint32Array(1);
      const limit = Math.floor(
        4294967296 / approved.size
      ) * approved.size;

      do {
        crypto.getRandomValues(random);
      } while (random[0] >= limit);

      const selected = approved.docs[
        random[0] % approved.size
      ];

      const winner = selected.data();

      await db.runTransaction(async transaction => {
        const currentDraw = await transaction.get(drawRef);
        const currentResult = await transaction.get(resultRef);
        const currentSettings = await transaction.get(settingsRef);
        const currentWinner = await transaction.get(selected.ref);

        if (!currentDraw.exists ||
            currentDraw.data().status !== "pending" ||
            !currentResult.exists ||
            currentResult.data().status !== "pending" ||
            !currentSettings.exists ||
            currentSettings.data().RegistrationOpen !== false ||
            currentSettings.data().Status !== "Active" ||
            !currentWinner.exists ||
            currentWinner.data().status !== "approved") {
          throw new Error("شرایط قرعه‌کشی تغییر کرده است.");
        }

        transaction.update(drawRef, {
          status: "completed",
          winnerName: currentWinner.data().name,
          winnerPhone: selected.id
        });

        
transaction.update(resultRef, {
  status: "completed",
  winnerName: currentWinner.data().name,
  participants: approved.docs.map(
    doc => doc.data().name
  ),
  startedAt: firebase.firestore.FieldValue.serverTimestamp()
});

      });

    } catch (error) {
      console.error(error);
      alert("خطا در قرعه‌کشی: " + error.message);
    } finally {
      running = false;

      try {
        const current = await db.collection("draws")
          .doc("firstFestival").get({ source: "server" });

        const settings = await db.collection("Settings")
          .doc("Genral").get({ source: "server" });

        btn.disabled = !(
          auth.currentUser?.uid === user.uid &&
          current.exists &&
          current.data().status === "pending" &&
          settings.exists &&
          settings.data().Status === "Active" &&
          settings.data().RegistrationOpen === false
        );
      } catch (error) {
        btn.disabled = true;
      }
    }
  });
})();
// نمایش سینمایی قرعه‌کشی

async function playCinemaDraw(names, winnerName) {

  const screen = document.getElementById("cinemaDraw");
  const list = document.getElementById("cinemaParticipants");
  const count = document.getElementById("cinemaCount");
  const nameBox = document.getElementById("cinemaName");
  const countdown = document.getElementById("cinemaCountdown");
  const announcement = document.getElementById("cinemaAnnouncement");
  const close = document.getElementById("cinemaClose");

  const wait = ms => new Promise(
    resolve => setTimeout(resolve, ms)
  );

  if (!names.length || !winnerName) return;

  screen.hidden = false;
  document.getElementById("repeatWinner").hidden = true;
  close.onclick = () => { screen.hidden = true; };
  document.getElementById("cinemaSound").hidden = false;
  screen.classList.remove("winner");
  close.hidden = true;
  announcement.textContent = "";
  countdown.textContent = "";
  nameBox.textContent = "آماده باشید...";
  list.replaceChildren();

  count.textContent =
    "👥 تعداد اشتراک‌کنندگان: " + names.length;

  names.forEach(name => {
    const item = document.createElement("div");
    item.textContent = name;
    list.appendChild(item);
  });

  const items = Array.from(list.children);

  await playNarration(0);
  await playNarration(1);
  for (let i = 5; i >= 1; i--) {
    countdown.textContent = i;
    cinemaTick(600, 0.20);
    await wait(1000);
  }

  countdown.textContent = "✨";

  const suspense = playNarration(2);
  const rounds = Math.max(45, names.length);

  for (let i = 0; i < rounds; i++) {

    const index = i % names.length;

    items.forEach(item =>
      item.classList.remove("active")
    );

    items[index].classList.add("active");

    nameBox.textContent = names[index];
    nameBox.animate([{transform:'rotateX(-65deg) scale(.85)',opacity:.45},{transform:'rotateX(0) scale(1)',opacity:1}],{duration:Math.min(400,65+650*Math.pow(i/rounds,4))});
    if (items[index].offsetTop < list.scrollTop || items[index].offsetTop + items[index].offsetHeight > list.scrollTop + list.clientHeight) list.scrollTop = items[index].offsetTop - list.offsetTop - list.clientHeight/2;
    if (!activeNarration) cinemaTick(1000, 0.05);

    const delay =
      65 + 650 * Math.pow(i / rounds, 4);

    await wait(delay);
  }

  await suspense;
  items.forEach(item => {
    item.classList.toggle(
      "active",
      item.textContent === winnerName
    );
  });

  countdown.textContent = "🎉";

  nameBox.textContent = winnerName;

  screen.classList.add("winner");

  announcement.textContent =
    "با افتخار و نهایت مسرت، برنده جشنواره بزرگ قرعه‌کشی رایگان نمایندگی لاجورد هندوکش، محترم جناب " +
    winnerName +
    " صاحب می‌باشند. این موفقیت شیرین و جایزه ۱۰ جی بی اینترنت رایگان مبارک‌تان باد!";
playFestivalSound();
  launchConfetti();
  close.hidden = false;
  await playNarration(3);
  await speakWinner(winnerName);

  close.onclick = () => {
    screen.hidden = true;
  };
}
// سیستم صوتی رایگان جشنواره

let festivalAudio;

function playFestivalSound() {
  if (!festivalAudio ||
      festivalAudio.state !== "running") return;

  const ctx = festivalAudio;
  const start = ctx.currentTime;

  function tone(freq, delay, duration, volume, type) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const time = start + delay;

    osc.type = type;
    osc.frequency.value = freq;

    gain.gain.setValueAtTime(0.001, time);
    gain.gain.exponentialRampToValueAtTime(
      volume, time + 0.03
    );
    gain.gain.exponentialRampToValueAtTime(
      0.001, time + duration
    );

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(time);
    osc.stop(time + duration);
  }

  // ضربه سینمایی آغاز پیروزی
  tone(65, 0, 1.2, 0.4, "sine");
  tone(130, 0, 0.7, 0.15, "triangle");

  // شیپور هیجان انگیز پیروزی
  const melody = [
    [392, 0.1],
    [523, 0.4],
    [659, 0.7],
    [784, 1.0],
    [659, 1.5],
    [784, 1.8],
    [1047, 2.2]
  ];

  melody.forEach(([freq, delay]) => {
    tone(freq, delay, 0.8, 0.12, "sawtooth");
    tone(freq / 2, delay, 0.8, 0.15, "triangle");
  });

  // اوج باشکوه جشن برنده
  [262, 392, 523, 659, 784, 1047].forEach(freq => {
    tone(freq, 2.8, 2.2, 0.07, "triangle");
  });

  // درخشش پایانی
  [1047, 1319, 1568, 2093].forEach((freq, i) => {
    tone(freq, 3.2 + i * 0.3, 0.9, 0.06, "sine");
  });
}
// Recorded Persian narration, played sequentially.
const narration = [1,2,3,4].map(i => new Audio(`https://lajward-zaki.github.io/lajward-audio/part${i}.mp3`));
narration.forEach(a => { a.preload = "auto"; });
let activeNarration = null;
let audioUnlocked = false;
async function unlockFestivalAudio() {
  try {
    if (!festivalAudio) festivalAudio = new (window.AudioContext || window.webkitAudioContext)();
    await festivalAudio.resume();
    audioUnlocked = festivalAudio.state === "running";
  } catch (e) { console.warn(e); }
}
document.addEventListener("click", unlockFestivalAudio, {capture:true});
function playNarration(index) {
  return new Promise(resolve => {
    const audio = narration[index];
    activeNarration = audio;
    const button = document.getElementById("cinemaSound");
    let done = false;
    const finish = () => {
      if (done) return;
      done = true; clearTimeout(timer);
      audio.onended = audio.onerror = null;
      audio.pause(); button.onclick = unlockFestivalAudio;
      if (activeNarration === audio) activeNarration = null;
      resolve();
    };
    const timer = setTimeout(finish, [14000,24000,24000,29000][index]);
    audio.currentTime = 0;
    audio.onended = audio.onerror = finish;
    const start = () => audio.play().then(() => {button.hidden = true;}).catch(() => {
      if (!done) {button.hidden = false; button.onclick = () => {unlockFestivalAudio(); start();};}
    });
    start();
  });
}
// صدای شمارش و گردش نام‌ها
function cinemaTick(freq = 800, duration = 0.08) {
  if (!festivalAudio ||
      festivalAudio.state !== "running") return;

  const osc = festivalAudio.createOscillator();
  const gain = festivalAudio.createGain();
  const now = festivalAudio.currentTime;

  osc.type = "sine";
  osc.frequency.value = freq;

  gain.gain.setValueAtTime(0.12, now);
  gain.gain.exponentialRampToValueAtTime(
    0.001, now + duration
  );

  osc.connect(gain);
  gain.connect(festivalAudio.destination);

  osc.start(now);
  osc.stop(now + duration);
}

// نمایش زنده و عمومی جشنواره
let lastFestivalDraw = null;
let resultVersion = 0;

db.collection("results")
  .doc("firstFestival")
  .onSnapshot(async doc => {

    if (!doc.exists || doc.metadata.hasPendingWrites) return;

    const result = doc.data();
    const name = document.getElementById("winnerName");
    const prize = document.getElementById("winnerPrize");

    if (result.status !== "completed") {
      document.getElementById("cinemaDraw").hidden = true;
      if (window.speechSynthesis) speechSynthesis.cancel();
      document.getElementById("replayDraw").hidden = true;
      resultVersion++;
      lastFestivalDraw = null;

      if (name)
        name.textContent = "منتظر اعلام برنده باشید";

      if (prize)
        prize.textContent = "جشنواره جدید";

      return;
    }

    const started = result.startedAt?.toMillis();
    const age = Date.now() - started;

    if (started && lastFestivalDraw === started) return;

    lastFestivalDraw = started;
    const version = ++resultVersion;

    if (started && age >= -5000 && age < 180000 &&
        Array.isArray(result.participants) &&
        result.participants.length &&
        result.winnerName) {

      if (name)
        name.textContent = "در حال قرعه‌کشی...";

      if (prize)
        prize.textContent = "منتظر اعلام برنده باشید";

      try {
        await playCinemaDraw(
          result.participants,
          result.winnerName
        );
      } catch (error) {
        console.error(error);
      }
    }

    if (version !== resultVersion) return;
    const replay = document.getElementById('replayDraw');
    replay.hidden = !(Array.isArray(result.participants) && result.participants.length && result.winnerName);
    replay.onclick = async () => { replay.disabled = true; try { await unlockFestivalAudio(); await playCinemaDraw(result.participants,result.winnerName); } finally { replay.disabled = false; } };

    if (name)
      name.textContent = result.winnerName || "";

    if (prize)
      prize.textContent =
        "برنده ۱۰ جی بی اینترنت رایگان";

  }, error => {
    console.error("خطا در نمایش جشنواره:", error);
  });
// آزمایش چهار پارت صدای فارسی
document.getElementById("testAudio")
  ?.addEventListener("click", async function () {
    const btn = this;
    btn.disabled = true;

    try {
      for (let i = 1; i <= 4; i++) {
        btn.textContent = "🔊 پخش پارت " + i;

        const audio = new Audio(
          "https://lajward-zaki.github.io/lajward-audio/part" + i + ".mp3"
        );

        await new Promise((resolve, reject) => {
          audio.onended = resolve;
          audio.onerror = reject;
          audio.play().catch(reject);
        });
      }
    } catch (error) {
      alert("خطا در پخش صدا");
    } finally {
      btn.disabled = false;
      btn.textContent = "🔊 آزمایش صدا";
    }
  });
// پاک‌سازی فقط با تأیید مدیر انجام می‌شود.
function speakWinner(name) {
  const button = document.getElementById('repeatWinner');
  button.hidden = false;
  const say = () => new Promise(resolve => {
    if (!window.speechSynthesis) { button.textContent = 'صدای فارسی در این مرورگر موجود نیست'; return resolve(); }
    const voice = speechSynthesis.getVoices().find(v => /^fa(?:-|_)/i.test(v.lang));
    if (!voice) { button.textContent = 'صدای فارسی موجود نیست؛ نام برنده روی صفحه است'; return resolve(); }
    const u = new SpeechSynthesisUtterance('برنده خوش شانس جشنواره لاجورد هندوکش، محترم جناب '+name+' صاحب! جایزه ده جی بی اینترنت رایگان مبارک تان باد!');
    u.lang = voice.lang; u.voice = voice; u.rate = .9;
    u.onend = u.onerror = resolve;
    speechSynthesis.cancel(); speechSynthesis.speak(u); setTimeout(resolve,20000);
  });
  button.onclick = say;
  return say();
}
function launchConfetti() {
  const canvas = document.getElementById('cinemaConfetti');
  const ctx = canvas.getContext('2d');
  canvas.width = innerWidth; canvas.height = innerHeight;
  const particles = Array.from({length:180},()=>({x:Math.random()*canvas.width,y:-Math.random()*canvas.height,v:2+Math.random()*6,r:3+Math.random()*6,c:['#ffd76a','#fff','#52baff','#ff8060'][Math.floor(Math.random()*4)]}));
  const start = performance.now();
  function frame(now){ctx.clearRect(0,0,canvas.width,canvas.height); if(now-start>6500 || document.getElementById('cinemaDraw').hidden)return; for(const p of particles){p.y+=p.v;p.x+=Math.sin(p.y/30);ctx.fillStyle=p.c;ctx.fillRect(p.x,p.y,p.r,p.r*1.7);} requestAnimationFrame(frame);}
  requestAnimationFrame(frame);
}

// آغاز جشنواره جدید: حذف ثبت‌نام‌ها و بازنشانی نتیجه
(() => {
  const btn = document.getElementById("resetFestival");
  const msg = document.getElementById("resetMessage");
  const settings = db.collection("Settings").doc("Genral");
  const draw = db.collection("draws").doc("firstFestival");
  const result = db.collection("results").doc("firstFestival");
  let busy = false;
  async function isAdmin() {
    const user = auth.currentUser;
    if (!user) return false;
    const doc = await db.collection("admin").doc(user.uid).get({source:"server"});
    return auth.currentUser?.uid === user.uid && doc.exists && doc.data().role === "admin";
  }
  auth.onAuthStateChanged(async () => {
    btn.disabled = true;
    try { btn.disabled = busy || !(await isAdmin()); } catch(e) { console.error(e); }
  });
  btn.addEventListener("click", async () => {
    if (busy) return;
    if (!confirm("تمام ثبت‌نام‌ها و نتیجه قبلی برای همیشه حذف می‌شوند. جشنواره جدید آغاز شود؟")) return;
    busy = true; btn.disabled = true;
    const controls = ["openRegistration","closeRegistration","startDraw"].map(id=>document.getElementById(id));
    controls.forEach(el=>el.disabled=true);
    try {
      if (!(await isAdmin())) throw new Error("دسترسی مدیر تأیید نشد.");
      msg.textContent = "در حال بستن ثبت‌نام و پاک‌سازی...";
      await settings.update({RegistrationOpen:false});
      // حذف در بسته‌های کوچک برای محدودیت Firestore
      while (true) {
        const snapshot = await db.collection("participants").limit(400).get({source:"server"});
        if (snapshot.empty) break;
        const batch = db.batch();
        snapshot.docs.forEach(doc=>batch.delete(doc.ref));
        await batch.commit();
      }
      const del = firebase.firestore.FieldValue.delete();
      const batch = db.batch();
      batch.update(draw,{status:"pending",winnerName:del,winnerPhone:del,startedAt:del});
      batch.update(result,{status:"pending",winnerName:del,participants:del,startedAt:del});
      batch.update(settings,{RegistrationOpen:true});
      await batch.commit();
      msg.textContent = "✅ جشنواره جدید آغاز شد؛ تمام ثبت‌نام‌ها صفر شدند.";
      document.getElementById("registrationStatus").textContent = "🟢 باز";
      controls[0].disabled=true; controls[1].disabled=false; controls[2].disabled=true;
      document.getElementById("refreshParticipants").click();
    } catch(e) {
      console.error(e);
      msg.textContent = "❌ پاک‌سازی تکمیل نشد؛ ممکن است بخشی حذف شده باشد. ثبت‌نام را بسته نگه دارید و دوباره تلاش کنید. " + e.message;
    } finally {
      busy=false;
      try { btn.disabled=!(await isAdmin()); } catch(e) { btn.disabled=true; }
    }
  });
})();
