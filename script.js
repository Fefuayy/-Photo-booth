const IMGBB_API_KEY = ""; // ใส่ API Key จาก ImgBB เพื่อให้สแกนรับรูปจริง

let maxPhotos = 6;
let selectedLayout = "2x3";
let currentFilter = "none";
let capturedPhotos = [];
let cameraStream = null;

const screens = {
  template: document.getElementById("screen-template"),
  camera: document.getElementById("screen-camera"),
  filter: document.getElementById("screen-filter"),
  result: document.getElementById("screen-result"),
};

const video = document.getElementById("video");
const countdownEl = document.getElementById("countdown");
const poseMessageEl = document.getElementById("pose-message");
const flashEl = document.getElementById("flash-effect");
const btnStartShoot = document.getElementById("btn-start-shoot");
const btnBackTemplate = document.getElementById("btn-back-template");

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

// หน้า 1: กดเลือกแล้วเด้งไปหน้ากล้องทันที
document.querySelectorAll(".template-card").forEach((card) => {
  card.addEventListener("click", async () => {
    maxPhotos = parseInt(card.dataset.count, 10);
    selectedLayout = card.dataset.layout;
    capturedPhotos = [];
    currentFilter = "none";

    document.querySelectorAll(".filter-btn").forEach((b) => b.classList.remove("active"));
    document.querySelector('.filter-btn[data-filter="none"]').classList.add("active");

    poseMessageEl.textContent = `แบบ ${maxPhotos} รูป — กดปุ่มเริ่มถ่ายได้เลย!`;
    countdownEl.textContent = "";
    btnStartShoot.disabled = false;

    showScreen("camera");
    await startCamera();
  });
});

// หน้า 2: ระบบกล้องและนับถอยหลัง 10 วิ
async function startCamera() {
  stopCamera();
  try {
    cameraStream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } },
      audio: false,
    });
    video.srcObject = cameraStream;
  } catch (err) {
    alert("ไม่สามารถเปิดกล้องได้ กรุณากดอนุญาตการใช้กล้องบนเบราว์เซอร์ครับ");
    console.error(err);
  }
}

function stopCamera() {
  if (cameraStream) {
    cameraStream.getTracks().forEach((track) => track.stop());
    cameraStream = null;
  }
}

btnBackTemplate.addEventListener("click", () => {
  stopCamera();
  showScreen("template");
});

btnStartShoot.addEventListener("click", async () => {
  btnStartShoot.disabled = true;
  btnBackTemplate.disabled = true;
  capturedPhotos = [];

  for (let i = 1; i <= maxPhotos; i++) {
    poseMessageEl.textContent = `กำลังถ่ายรูปที่ ${i} / ${maxPhotos}`;

    for (let sec = 10; sec >= 1; sec--) {
      countdownEl.textContent = sec;
      await sleep(1000);
    }

    countdownEl.textContent = "";
    triggerFlash();
    captureFrame();

    if (i < maxPhotos) {
      poseMessageEl.textContent = "📸 แชะ! เปลี่ยนท่าเลย!";
      await sleep(2000);
    }
  }

  poseMessageEl.textContent = "ถ่ายครบแล้ว! กำลังรวมรูป...";
  await sleep(600);

  stopCamera();
  btnBackTemplate.disabled = false;
  drawComposite();
  showScreen("filter");
});

function triggerFlash() {
  flashEl.style.opacity = "1";
  setTimeout(() => {
    flashEl.style.opacity = "0";
  }, 200);
}

function captureFrame() {
  const tempCanvas = document.createElement("canvas");
  const w = video.videoWidth || 640;
  const h = video.videoHeight || 480;
  tempCanvas.width = w;
  tempCanvas.height = h;

  const tCtx = tempCanvas.getContext("2d");
  tCtx.translate(w, 0);
  tCtx.scale(-1, 1);
  tCtx.drawImage(video, 0, 0, w, h);

  capturedPhotos.push(tempCanvas);
}

// หน้า 3: วาดรวมรูป (2x3 หรือ 1x3) และใส่ฟิลเตอร์
function drawComposite() {
  const padding = 24;
  const gap = 16;
  const footerHeight = 60;
  const photoW = 480;
  const photoH = 360;

  let cols = selectedLayout === "2x3" ? 2 : 1;
  let rows = 3; // ทั้ง 2 แบบมี 3 แถวเท่ากัน

  canvas.width = padding * 2 + cols * photoW + (cols - 1) * gap;
  canvas.height = padding * 2 + rows * photoH + (rows - 1) * gap + footerHeight;

  ctx.filter = "none";
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  capturedPhotos.forEach((photoCanvas, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const x = padding + col * (photoW + gap);
    const y = padding + row * (photoH + gap);

    ctx.save();
    ctx.filter = currentFilter;
    ctx.drawImage(photoCanvas, x, y, photoW, photoH);
    ctx.restore();
  });

  ctx.filter = "none";
  ctx.fillStyle = "#444444";
  ctx.font = "bold 22px sans-serif";
  ctx.textAlign = "center";
  const today = new Date().toLocaleDateString("th-TH");
  ctx.fillText(`MY PHOTO BOOTH  •  ${today}`, canvas.width / 2, canvas.height - 22);
}

document.querySelectorAll(".filter-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".filter-btn").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    currentFilter = btn.dataset.filter;
    drawComposite();
  });
});

// หน้า 4: สรุปผล & QR Code
btnToResult.addEventListener("click", async () => {
  const dataUrl = canvas.toDataURL("image/png");
  finalPhotoImg.src = dataUrl;
  showScreen("result");
  await generateQRCode(dataUrl);
});

async function generateQRCode(dataUrl) {
  qrContainer.innerHTML = "";
  qrStatusEl.textContent = "กำลังสร้าง QR Code...";

  let targetUrl = window.location.href;

  if (IMGBB_API_KEY) {
    try {
      const base64Image = dataUrl.split(",")[1];
      const formData = new FormData();
      formData.append("image", base64Image);

      const res = await fetch(`https://api.imgbb.com/1/upload?key=${IMGBB_API_KEY}`, {
        method: "POST",
        body: formData,
      });
      const json = await res.json();

      if (json.success && json.data && json.data.url) {
        targetUrl = json.data.url;
        qrStatusEl.textContent = "สแกนเพื่อบันทึกรูปเข้ามือถือได้เลย!";
      } else {
        qrStatusEl.textContent = "อัปโหลดไม่สำเร็จ (กดปุ่มดาวน์โหลดด้านล่างแทนได้)";
      }
    } catch (err) {
      console.error("Upload error:", err);
      qrStatusEl.textContent = "เกิดข้อผิดพลาดในการสร้าง QR Code";
    }
  } else {
    qrStatusEl.textContent = "โหมดตัวอย่าง (ใส่ IMGBB_API_KEY เพื่อสแกนรับรูปจริง)";
  }

  new QRCode(qrContainer, {
    text: targetUrl,
    width: 180,
    height: 180,
    colorDark: "#000000",
    colorLight: "#ffffff",
    correctLevel: QRCode.CorrectLevel.M,
  });
}

btnDownload.addEventListener("click", () => {
  const link = document.createElement("a");
  link.download = `photobooth-${Date.now()}.png`;
  link.href = canvas.toDataURL("image/png");
  link.click();
});

btnRetake.addEventListener("click", () => {
  capturedPhotos = [];
  qrContainer.innerHTML = "";
  showScreen("template");
});
