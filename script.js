// ==================== ตั้งค่า QR Code ====================
const IMGBB_API_KEY = "3401b2e1eaf84c52b7d50f3f398778ef";

document.addEventListener("DOMContentLoaded", () => {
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
    Object.values(screens).forEach((el) => {
      if (el) el.classList.add("hidden");
    });
    if (screens[screenName]) screens[screenName].classList.remove("hidden");
  }

  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  function isInAppBrowser() {
    const ua = navigator.userAgent || navigator.vendor || "";
    return /Line|FBAN|FBAV|Instagram|Messenger|Twitter|MicroMessenger/i.test(ua);
  }

  // ==================== หน้า 1: เลือกเทมเพลต ====================
  const templateCards = document.querySelectorAll(".template-card");
  templateCards.forEach((card) => {
    card.addEventListener("click", async () => {
      maxPhotos = parseInt(card.dataset.count, 10) || 6;
      selectedLayout = card.dataset.layout || "2x3";
      capturedPhotos = [];
      currentFilter = "normal";

      document.querySelectorAll(".filter-btn").forEach((b) => b.classList.remove("active"));
      const normalBtn = document.querySelector('.filter-btn[data-filter="normal"]');
      if (normalBtn) normalBtn.classList.add("active");

      if (poseMessageEl) poseMessageEl.textContent = `แบบ ${maxPhotos} รูป — กดปุ่มเริ่มถ่ายได้เลย!`;
      if (countdownEl) countdownEl.textContent = "";
      if (btnStartShoot) btnStartShoot.disabled = false;

      showScreen("camera");
      await startCamera();
    });
  });

  // ==================== หน้า 2: ระบบกล้อง ====================
  async function startCamera() {
    stopCamera();
    if (cameraErrorEl) cameraErrorEl.classList.add("hidden");
    if (btnStartShoot) btnStartShoot.disabled = true;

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
    for (const constraints of constraintsList) {
      try {
        stream = await navigator.mediaDevices.getUserMedia(constraints);
        break;
      } catch (err) {
        console.warn("Camera attempt failed:", err);
      }
    }

    if (!stream) {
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
    video.classList.toggle("mirror", facingMode === "user");

    try {
      await video.play();
    } catch (err) {
      console.error("Video play error:", err);
    }
    btnStartShoot.disabled = false;
  }

  function stopCamera() {
    if (cameraStream) {
      cameraStream.getTracks().forEach((track) => track.stop());
      cameraStream = null;
    }
  }

  if (btnSwitchCamera) {
    btnSwitchCamera.addEventListener("click", async () => {
      facingMode = facingMode === "user" ? "environment" : "user";
      await startCamera();
    });
  }

  if (btnBackTemplate) {
    btnBackTemplate.addEventListener("click", () => {
      stopCamera();
      showScreen("template");
    });
  }

  if (btnStartShoot) {
    btnStartShoot.addEventListener("click", async () => {
      if (!video.videoWidth || !video.videoHeight) {
        alert("กำลังโหลดภาพจากกล้อง กรุณารอสักครู่แล้วกดใหม่ครับ");
        return;
      }

      btnStartShoot.disabled = true;
      btnBackTemplate.disabled = true;
      btnSwitchCamera.disabled = true;
      capturedPhotos = [];

      for (let i = 1; i <= maxPhotos; i++) {
        poseMessageEl.textContent = `กำลังถ่ายรูปที่ ${i} / ${maxPhotos}`;

        for (let sec = 5; sec >= 1; sec--) {
          countdownEl.textContent = sec;
          await sleep(1000);
        }

        countdownEl.textContent = "";
        triggerFlash();
        captureFrame();

        if (i < maxPhotos) {
          poseMessageEl.textContent = "แชะ! เปลี่ยนท่าเลย!";
          await sleep(2000);
        }
      }

      poseMessageEl.textContent = "ถ่ายครบแล้ว! กำลังรวมรูป...";
      await sleep(500);

      stopCamera();
      btnBackTemplate.disabled = false;
      btnSwitchCamera.disabled = false;
      drawComposite();
      showScreen("filter");
    });
  }

  function triggerFlash() {
    flashEl.style.opacity = "1";
    setTimeout(() => {
      flashEl.style.opacity = "0";
    }, 200);
  }

  function captureFrame() {
    const targetW = 480;
    const targetH = 360;
    const tempCanvas = document.createElement("canvas");
    tempCanvas.width = targetW;
    tempCanvas.height = targetH;
    const tCtx = tempCanvas.getContext("2d");

    const vw = video.videoWidth;
    const vh = video.videoHeight;
    const videoRatio = vw / vh;
    const targetRatio = targetW / targetH;

    let sx = 0, sy = 0, sw = vw, sh = vh;
    if (videoRatio > targetRatio) {
      sw = vh * targetRatio;
      sx = (vw - sw) / 2;
    } else {
      sh = vw / targetRatio;
      sy = (vh - sh) / 2;
    }

    if (facingMode === "user") {
      tCtx.translate(targetW, 0);
      tCtx.scale(-1, 1);
    }
    tCtx.drawImage(video, sx, sy, sw, sh, 0, 0, targetW, targetH);

    capturedPhotos.push(tempCanvas);
  }

  // ==================== หน้า 3: วาดรวมรูป & ฟิลเตอร์ ====================
  function applyPixelFilter(targetCtx, x, y, w, h, filterName) {
    if (filterName === "normal") return;
    const imgData = targetCtx.getImageData(x, y, w, h);
    const d = imgData.data;

    for (let i = 0; i < d.length; i += 4) {
      const r = d[i], g = d[i + 1], b = d[i + 2];
      if (filterName === "bw") {
        const avg = 0.299 * r + 0.587 * g + 0.114 * b;
        d[i] = d[i + 1] = d[i + 2] = avg;
      } else if (filterName === "vintage") {
        d[i] = Math.min(255, r * 0.393 + g * 0.769 + b * 0.189);
        d[i + 1] = Math.min(255, r * 0.349 + g * 0.686 + b * 0.168);
        d[i + 2] = Math.min(255, r * 0.272 + g * 0.534 + b * 0.131);
      } else if (filterName === "cool") {
        d[i] = Math.max(0, r * 0.92);
        d[i + 1] = Math.min(255, g * 1.02 + 5);
        d[i + 2] = Math.min(255, b * 1.15 + 18);
      } else if (filterName === "bright") {
        d[i] = Math.min(255, r * 1.12 + 12);
        d[i + 1] = Math.min(255, g * 1.12 + 12);
        d[i + 2] = Math.min(255, b * 1.12 + 12);
      }
    }
    targetCtx.putImageData(imgData, x, y);
  }

  function drawComposite() {
    const padding = 24;
    const gap = 16;
    const footerHeight = 64;
    const photoW = 480;
    const photoH = 360;

    const cols = selectedLayout === "2x3" ? 2 : 1;
    const rows = 3;

    canvas.width = padding * 2 + cols * photoW + (cols - 1) * gap;
    canvas.height = padding * 2 + rows * photoH + (rows - 1) * gap + footerHeight;

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = "#bfdbfe";
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, canvas.width - 6, canvas.height - 6);

    capturedPhotos.forEach((photoCanvas, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const x = padding + col * (photoW + gap);
      const y = padding + row * (photoH + gap);

      ctx.drawImage(photoCanvas, x, y, photoW, photoH);
      applyPixelFilter(ctx, x, y, photoW, photoH, currentFilter);
    });

    ctx.fillStyle = "#1e3a8a";
    ctx.font = "bold 22px -apple-system, BlinkMacSystemFont, sans-serif";
    ctx.textAlign = "center";
    const today = new Date().toLocaleDateString("th-TH");
    ctx.fillText(`BLUE PHOTO BOOTH  •  ${today}`, canvas.width / 2, canvas.height - 24);
  }

  document.querySelectorAll(".filter-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".filter-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      currentFilter = btn.dataset.filter;
      drawComposite();
    });
  });

  // ==================== หน้า 4: สรุปผล ดาวน์โหลด & QR Code ====================
  if (btnToResult) {
    btnToResult.addEventListener("click", async () => {
      const dataUrl = canvas.toDataURL("image/png");
      finalPhotoImg.src = dataUrl;
      showScreen("result");
      await generateQRCode();
    });
  }

  async function generateQRCode() {
    qrContainer.innerHTML = "";

    if (!IMGBB_API_KEY) {
      qrStatusEl.textContent = "กดค้างที่รูปภาพเพื่อบันทึก หรือกดปุ่มดาวน์โหลดด้านล่างได้เลย";
      return;
    }

    qrStatusEl.textContent = "กำลังอัปโหลดรูปเพื่อสร้าง QR Code...";

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000);

    try {
      const jpegDataUrl = canvas.toDataURL("image/jpeg", 0.85);
      const base64Image = jpegDataUrl.split(",")[1];
      const formData = new FormData();
      formData.append("image", base64Image);

      const res = await fetch(`https://api.imgbb.com/1/upload?key=${IMGBB_API_KEY}`, {
        method: "POST",
        body: formData,
        signal: controller.signal,
      });
      clearTimeout(timeoutId);

      const json = await res.json();

      if (json.success && json.data && json.data.url) {
        qrStatusEl.textContent = "สแกน QR Code เพื่อเปิดและบันทึกรูปได้เลย!";
        new QRCode(qrContainer, {
          text: json.data.url,
          width: 180,
          height: 180,
          colorDark: "#1e3a8a",
          colorLight: "#ffffff",
          correctLevel: QRCode.CorrectLevel.M,
        });
      } else {
        const msg = json.error && json.error.message ? json.error.message : "ไม่ทราบสาเหตุ";
        qrStatusEl.textContent = `อัปโหลดไม่สำเร็จ (${msg}) กดดาวน์โหลดด้านล่างแทนได้เลยครับ`;
      }
    } catch (err) {
      clearTimeout(timeoutId);
      console.error("Upload error:", err);
      if (err.name === "AbortError") {
        qrStatusEl.textContent = "อัปโหลดใช้เวลานานเกินไป กดดาวน์โหลดแทนได้เลยครับ";
      } else {
        qrStatusEl.textContent = `เกิดข้อผิดพลาด: ${err.message} กดดาวน์โหลดแทนได้เลยครับ`;
      }
    }
  }

  if (btnDownload) {
    btnDownload.addEventListener("click", () => {
      const dataUrl = canvas.toDataURL("image/png");
      const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent);

      if (isIOS) {
        const win = window.open();
        if (win) {
          win.document.write(
            `<title>บันทึกรูป</title><body style="margin:0;background:#0f172a;display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:100vh;color:#fff;font-family:sans-serif;text-align:center;padding:16px;"><p>กดค้างที่รูปภาพแล้วเลือก "บันทึกลงแอปรูปภาพ"</p><img src="${dataUrl}" style="max-width:100%;border-radius:12px;"/></body>`
          );
          return;
        }
      }

      canvas.toBlob((blob) => {
        if (!blob) return;
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `photobooth-${Date.now()}.png`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      }, "image/png");
    });
  }

  if (btnRetake) {
    btnRetake.addEventListener("click", () => {
      capturedPhotos = [];
      qrContainer.innerHTML = "";
      showScreen("template");
    });
  }
});
