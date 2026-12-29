// ==================== ตั้งค่า QR Code ====================
const IMGBB_API_KEY = "3401b2e1eaf84c52b7d50f3f398778ef";

document.addEventListener("DOMContentLoaded", () => {
  let maxPhotos = 6;
  let selectedLayout = "2x3";
  let currentFilter = "normal";
  let capturedPhotos = [];
  let cameraStream = null;
  let facingMode = "user";
  let videoDevices = [];
  let currentDeviceIndex = 0;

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

  // ==================== หน้า 2: ระบบกล้อง & เว็บแคม USB ====================
  async function updateVideoDevices() {
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.enumerateDevices) return;
      const devices = await navigator.mediaDevices.enumerateDevices();
      videoDevices = devices.filter((d) => d.kind === "videoinput");
    } catch (err) {
      console.warn("Cannot list video devices:", err);
    }
  }

  async function startCamera(deviceId = null) {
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
        "เบราว์เซอร์นี้ไม่รองรับการเปิดกล้อง<br>กรุณาเปิดผ่าน <b>Chrome</b>, <b>Edge</b> หรือ <b>Safari</b> (บน HTTPS)";
      cameraErrorEl.classList.remove("hidden");
      return;
    }

    const constraintsList = [];
    if (deviceId) {
      constraintsList.push({ video: { deviceId: { exact: deviceId }, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false });
      constraintsList.push({ video: { deviceId: { exact: deviceId } }, audio: false });
    } else {
      constraintsList.push({ video: { facingMode: { ideal: facingMode }, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false });
      constraintsList.push({ video: { facingMode: facingMode }, audio: false });
      constraintsList.push({ video: true, audio: false });
    }

    let stream = null;
    let lastError = null;
    for (const constraints of constraintsList) {
      try {
        stream = await navigator.mediaDevices.getUserMedia(constraints);
        break;
      } catch (err) {
        lastError = err;
        console.warn("Camera attempt failed:", err);
      }
    }

    if (!stream) {
      let reason = "ไม่สามารถเปิดกล้องได้";
      if (lastError) {
        if (lastError.name === "NotAllowedError") reason = "ไม่ได้รับอนุญาตให้ใช้กล้อง (กรุณากด Allow / อนุญาต)";
        else if (lastError.name === "NotFoundError") reason = "ไม่พบกล้องหรือเว็บแคมที่เชื่อมต่อ";
        else if (lastError.name === "NotReadableError") reason = "กล้องถูกใช้งานโดยโปรแกรมอื่นอยู่ (เช่น Zoom, OBS, Line)";
      }

      cameraErrorEl.innerHTML =
        `⚠️ ${reason}<br><br>` +
        "1. ตรวจสอบว่าเสียบสายเว็บแคมแน่นแล้ว<br>" +
        "2. ปิดโปรแกรมอื่นที่อาจเปิดกล้องค้างไว้<br>" +
        "3. กดอนุญาต (Allow) การใช้กล้องในเบราว์เซอร์<br><br>" +
        "<button type='button' id='btn-retry-cam' style='padding:8px 16px;border:none;border-radius:8px;background:#2563eb;color:#fff;font-weight:600;cursor:pointer;'>ลองเปิดกล้องอีกครั้ง</button>";
      cameraErrorEl.classList.remove("hidden");

      const retryBtn = document.getElementById("btn-retry-cam");
      if (retryBtn) retryBtn.addEventListener("click", () => startCamera(deviceId));
      return;
    }

    cameraStream = stream;
    video.srcObject = stream;

    // อัปเดตรายชื่อกล้องทั้งหมดหลังได้รับสิทธิ์ใช้งานแล้ว
    await updateVideoDevices();
    const activeTrack = stream.getVideoTracks()[0];
    if (activeTrack && videoDevices.length > 0) {
      const activeId = activeTrack.getSettings().deviceId;
      const foundIdx = videoDevices.findIndex((d) => d.deviceId === activeId);
      if (foundIdx !== -1) currentDeviceIndex = foundIdx;
    }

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

  // ปุ่มสลับกล้อง: ถ้ามีมากกว่า 1 กล้อง (เช่น กล้องโน้ตบุ๊ก + เว็บแคม USB) จะวนสล
