// ==================== ตั้งค่า QR Code ====================
const IMGBB_API_KEY = "3401b2e1eaf84c52b7d50f3f398778ef";

let maxPhotos = 6;
let selectedLayout = "2x3";
let currentFilter = "normal";
let capturedPhotos = [];
let cameraStream = null;
let facingMode = "user";

const screens = {
  template: document.getElementById("screen-template"),
  camera: document.getElementById("screen-camera"),
  filter: document.getElementById("screen-filter"),
  result: document.getElementById("screen-result"),
};

const video = document.getElementById("video");
const cameraErrorEl = document.getElementById("camera-error");
const countdownEl = document.getElementById("countdown");
const poseMessageEl = document.getElementById("pose-message");
const flashEl = document.getElementById("flash-effect");
const btnStartShoot = document.getElementById("btn-start-shoot");
const btnBackTemplate = document.getElementById("btn-back-template");
const btnSwitchCamera = document.getElementById("btn-switch-camera");

const canvas = document.getElementById("photo-canvas");
const ctx = canvas.getContext("2d");
const btnToResult = document.getElementById("btn-to-result");

const finalPhotoImg = document.getElementById("final-photo");
const qrStatusEl = document.getElementById("qr-status");
const qrContainer = document.getElementById("qrcode-container");
const btnDownload = document.getElementById("btn-download");
const btnRetake = document.getElementById("btn-retake");

function showScreen(screenName) {
  Object.values(screens).forEach((el) => el.classList.add("hidden"));
  screens[screenName].classList.remove("hidden");
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// ตรวจจับว่าเปิดจากแอปแชท (LINE, IG, FB, Messenger) หรือไม่
function isInAppBrowser() {
  const ua = navigator.userAgent || navigator.vendor || "";
  return /Line|FBAN|FBAV|Instagram|Messenger|Twitter|MicroMessenger/i.test(ua);
}

// ==================== หน้า 1: เลือกเทมเพลต ====================
document.querySelectorAll(".template-card").forEach((card) => {
  card.addEventListener("click", async () => {
    maxPhotos = parseInt(card.dataset.count, 10);
    selectedLayout = card.dataset.layout;
    capturedPhotos = [];
    currentFilter = "normal";

    document.querySelectorAll(".filter-btn").forEach((b) => b.classList.remove("active"));
    document.querySelector('.filter-btn[data-filter="normal"]').classList.add("active");

    poseMessageEl.textContent = `แบบ ${maxPhotos} รูป — กดปุ่มเริ่มถ่ายได้เลย!`;
    countdownEl.textContent = "";
    btnStartShoot.disabled = false;

    showScreen("camera");
    await startCamera();
  });
});

// ==================== หน้า 2: ระบบกล้อง ====================
async function startCamera() {
  stopCamera();
  cameraErrorEl.classList.add("hidden");
  btnStartShoot.disabled = true;

  if (isInAppBrowser()) {
    cameraErrorEl.innerHTML =
      "⚠️ แอปที่เปิดอยู่ไม่รองรับการเปิดกล้อง<br><br>" +
      "กรุณากดเมนู <b>⋮</b> หรือ <b>...</b> มุมขวาบน<br>" +
      "แล้วเลือก <b>เปิดใน Safari / Chrome</b>";
    cameraErrorEl.classList.remove("hidden");
    return;
  }

  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    cameraErrorEl.innerHTML =
      "เบราว์เซอร์นี้ไม่รองรับการเปิดกล้อง<br>กรุณาเปิดผ่าน <b>Safari</b> หรือ <b>Chrome</b>";
    cameraErrorEl.classList.remove("hidden");
    return;
  }

  const constraintsList = [
    { video: { facingMode: { ideal: facingMode }, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false },
    { video: { facingMode: facingMode }, audio: false },
    { video: true, audio: false },
  ];

  let stream = null;
  let lastError = null;

  for (const constraints of constraintsList) {
    try {
      stream = await navigator.mediaDevices.getUserMedia(constraints);
      break;
    } catch (err) {
      lastError = err;
    }
  }

  if (!stream) {
    console.error("Camera error:", lastError);
    cameraErrorEl.innerHTML =
      "ไม่สามารถเปิดกล้องได้<br><br>" +
      "1. กดอนุญาต (Allow) การใช้กล้อง<br>" +
      "2. หากเปิดจาก LINE/IG ให้กดเปิดใน Safari หรือ Chrome<br><br>" +
      "<button type='button' id='btn-retry-cam' style='padding:8px 16px;border:none;border-radius:8px;background:#2563eb;color:#fff;font-weight:600;cursor:pointer;'>ลองเปิดกล้องอีกครั้ง</button>";
    cameraErrorEl.classList.remove("hidden");

    const retryBtn = document.getElementById("btn-retry-cam");
    if (retryBtn) retryBtn.addEventListener("click", () => startCamera());
    return;
  }

  cameraStream = stream;
  video.srcObject = stream;
  video.classList.toggle("mirror", facingMode
