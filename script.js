// ==================== ตั้งค่า QR Code & Firebase ====================
const IMGBB_API_KEY = "3401b2e1eaf84c52b7d50f3f398778ef";
const FIREBASE_DB_URL = "https://photobooth-8f06b-default-rtdb.asia-southeast1.firebasedatabase.app";

(function () {
  let maxPhotos = 6;
  let selectedLayout = "2x3";
  let currentFilter = "normal";
  let capturedPhotos = [];
  let cameraStream = null;
  let facingMode = "user";
  let videoDevices = [];
  let currentDeviceIndex = 0;

  // ฟังก์ชันส่งรูปเข้าคิว Firebase สำหรับหน้า Staff
  async function sendToPrintQueue(imageUrl) {
    try {
      const response = await fetch(`${FIREBASE_DB_URL}/queue.json`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageUrl: imageUrl,
          timestamp: Date.now(),
          status: "pending"
        })
      });
      if (response.ok) {
        console.log("ส่งรูปเข้าคิวปริ้นเรียบร้อยแล้ว!");
      } else {
        console.error("ส่งรูปเข้าคิวไม่สำเร็จ");
      }
    } catch (error) {
      console.error("เกิดข้อผิดพลาดในการส่งเข้าคิว Firebase:", error);
    }
  }

  function init() {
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
    const ctx = canvas ? canvas.getContext("2d") : null;
    const btnToResult = document.getElementById("btn-to-result");

    const finalPhotoImg = document.getElementById("final-photo");
    const qrStatusEl = document.getElementById("qr-status");
    const qrContainer = document.getElementById("qrcode-container");
    const btnDownload = document.getElementById("btn-download");
    const btnRetake = document.getElementById("btn-retake");

    // บังคับตั้งค่าสำหรับ Safari (iOS / iPadOS)
    if (video) {
      video.setAttribute("autoplay", "");
      video.setAttribute("muted", "");
      video.setAttribute("playsinline", "");
      video.muted = true;
      video.playsInline = true;
    }

    function showScreen(screenName) {
      Object.values(screens).forEach((el) => {
        if (el) el.classList.add("hidden");
      });
      if (screens[screenName]) {
        screens[screenName].classList.remove("hidden");
      }
      window.scrollTo(0, 0);
    }

    const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

    function isInAppBrowser() {
      const ua = navigator.userAgent || navigator.vendor || "";
      return /Line|FBAN|FBAV|Instagram|Messenger|Twitter|MicroMessenger/i.test(ua);
    }

    // ==================== หน้า 1: เลือกเทมเพลต ====================
    const templateCards = document.querySelectorAll(".template-card");
    templateCards.forEach((card) => {
      card.addEventListener("click", function (e) {
        e.preventDefault();
        try {
          maxPhotos = parseInt(card.getAttribute("data-count"), 10) || 6;
          selectedLayout = card.getAttribute("data-layout") || "2x3";
          capturedPhotos = [];
          currentFilter = "normal";

          document.querySelectorAll(".filter-btn").forEach((b) => b.classList.remove("active"));
          const normalBtn = document.querySelector('.filter-btn[data-filter="normal"]');
          if (normalBtn) normalBtn.classList.add("active");

          if (poseMessageEl) poseMessageEl.textContent = `แบบ ${maxPhotos} รูป — กดปุ่มเริ่มถ่ายได้เลย!`;
          if (countdownEl) countdownEl.textContent = "";
          if (btnStartShoot) btnStartShoot.disabled = false;

          showScreen("camera");
          startCamera();
        } catch (err) {
          alert("เกิดข้อผิดพลาดในการเปลี่ยนหน้า: " + err.message);
        }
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

    async function startCamera(deviceId) {
      stopCamera();
      if (cameraErrorEl) cameraErrorEl.classList.add("hidden");
      if (btnStartShoot) btnStartShoot.disabled = true;

      if (isInAppBrowser()) {
        if (cameraErrorEl) {
          cameraErrorEl.innerHTML =
            "⚠️ แอปที่เปิดอยู่ไม่รองรับการเปิดกล้อง<br><br>" +
            "กรุณากดเมนู <b>⋮</b> หรือ <b>...</b> มุมขวาบน<br>" +
            "แล้วเลือก <b>เปิดใน Safari / Chrome</b>";
          cameraErrorEl.classList.remove("hidden");
        }
        return;
      }

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        if (cameraErrorEl) {
          cameraErrorEl.innerHTML =
            "เบราว์เซอร์นี้ไม่รองรับการเปิดกล้อง<br>กรุณาเปิดผ่าน <b>Safari</b> หรือ <b>Chrome</b> (ต้องเป็นลิงก์ https://)";
          cameraErrorEl.classList.remove("hidden");
        }
        return;
      }

      const constraintsList = [];
      if (deviceId) {
        constraintsList.push({ video: { deviceId: { exact: deviceId } }, audio: false });
      } else {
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
          if (lastError.name === "NotAllowedError") reason = "ไม่ได้รับอนุญาตให้ใช้กล้อง (กรุณากด อนุญาต / Allow)";
          else if (lastError.name === "NotFoundError") reason = "ไม่พบกล้องหรือเว็บแคมที่เชื่อมต่อ";
          else if (lastError.name === "NotReadableError") reason = "กล้องถูกใช้งานโดยแอปอื่นอยู่";
        }

        if (cameraErrorEl) {
          cameraErrorEl.innerHTML =
            `⚠️ ${reason}<br><br>` +
            "1. กดอนุญาต (Allow) การใช้กล้องในเบราว์เซอร์<br>" +
            "2. ปิดแอปอื่นที่เปิดกล้องค้างไว้ (เช่น Zoom, OBS, Line)<br><br>" +
            "<button type='button' id='btn-retry-cam' style='padding:10px 18px;border:none;border-radius:10px;background:#dc2626;color:#fff;font-weight:600;cursor:pointer;'>ลองเปิดกล้องอีกครั้ง</button>";
          cameraErrorEl.classList.remove("hidden");

          const retryBtn = document.getElementById("btn-retry-cam");
          if (retryBtn) retryBtn.addEventListener("click", () => startCamera(deviceId));
        }
        return;
      }

      cameraStream = stream;
      video.srcObject = stream;
      video.classList.toggle("mirror", facingMode === "user");

      try {
        await video.play();
      } catch (err) {
        console.warn("Video play warning:", err);
      }

      if (btnStartShoot) btnStartShoot.disabled = false;
      updateVideoDevices();
    }

    function stopCamera() {
      if (cameraStream) {
        cameraStream.getTracks().forEach((track) => track.stop());
        cameraStream = null;
      }
    }

    if (btnSwitchCamera) {
      btnSwitchCamera.addEventListener("click", async () => {
        await updateVideoDevices();
        if (videoDevices.length > 1) {
          currentDeviceIndex = (currentDeviceIndex + 1) % videoDevices.length;
          const nextDevice = videoDevices[currentDeviceIndex];
          facingMode = facingMode === "user" ? "environment" : "user";
          await startCamera(nextDevice.deviceId);
          if (poseMessageEl && nextDevice.label) {
            poseMessageEl.textContent = `กำลังใช้: ${nextDevice.label}`;
          }
        } else {
          facingMode = facingMode === "user" ? "environment" : "user";
          await startCamera();
        }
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
        if (btnBackTemplate) btnBackTemplate.disabled = true;
        if (btnSwitchCamera) btnSwitchCamera.disabled = true;
        capturedPhotos = [];

        for (let i = 1; i <= maxPhotos; i++) {
          if (poseMessageEl) poseMessageEl.textContent = `กำลังถ่ายรูปที่ ${i} / ${maxPhotos}`;

          for (let sec = 5; sec >= 1; sec--) {
            if (countdownEl) countdownEl.textContent = sec;
            await sleep(1000);
          }

          if (countdownEl) countdownEl.textContent = "";
          triggerFlash();
          captureFrame();

          if (i < maxPhotos) {
            if (poseMessageEl) poseMessageEl.textContent = "แชะ! เปลี่ยนท่าเลย!";
            await sleep(2000);
          }
        }

        if (poseMessageEl) poseMessageEl.textContent = "ถ่ายครบแล้ว! กำลังรวมรูป...";
        await sleep(500);

        stopCamera();
        if (btnBackTemplate) btnBackTemplate.disabled = false;
        if (btnSwitchCamera) btnSwitchCamera.disabled = false;
        drawComposite();
        showScreen("filter");
      });
    }

    function triggerFlash() {
      if (!flashEl) return;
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

    // ==================== หน้า 3: วาดรวมรูป & ฟิลเตอร์ 16 โทน ====================
    function applyPixelFilter(targetCtx, x, y, w, h, filterName) {
      if (filterName === "normal") return;
      const imgData = targetCtx.getImageData(x, y, w, h);
      const d = imgData.data;

      for (let i = 0; i < d.length; i += 4) {
        let r = d[i], g = d[i + 1], b = d[i + 2];

        if (filterName === "bw") {
          const avg = 0.299 * r + 0.587 * g + 0.114 * b;
          d[i] = d[i + 1] = d[i + 2] = avg;
        } else if (filterName === "bw-high") {
          const avg = 0.299 * r + 0.587 * g + 0.114 * b;
          const v = Math.min(255, Math.max(0, (avg - 128) * 1.35 + 128));
          d[i] = d[i + 1] = d[i + 2] = v;
        } else if (filterName === "noir") {
          const avg = 0.299 * r + 0.587 * g + 0.114 * b;
          const v = Math.min(255, Math.max(0, (avg - 120) * 1.55 + 100));
          d[i] = d[i + 1] = d[i + 2] = v;
        } else if (filterName === "vintage") {
          d[i] = Math.min(255, r * 0.393 + g * 0.769 + b * 0.189);
          d[i + 1] = Math.min(255, r * 0.349 + g * 0.686 + b * 0.168);
          d[i + 2] = Math.min(255, r * 0.272 + g * 0.534 + b * 0.131);
        } else if (filterName === "film") {
          d[i] = Math.min(255, r * 1.05 + 14);
          d[i + 1] = Math.min(255, g * 1.02 + 12);
          d[i + 2] = Math.min(255, b * 0.9 + 18);
        } else if (filterName === "retro-green") {
          d[i] = Math.max(0, r * 0.92 + 6);
          d[i + 1] = Math.min(255, g * 1.04 + 10);
          d[i + 2] = Math.max(0, b * 0.88 + 8);
        } else if (filterName === "warm") {
          d[i] = Math.min(255, r * 1.12 + 12);
          d[i + 1] = Math.min(255, g * 1.03 + 4);
          d[i + 2] = Math.max(0, b * 0.85);
        } else if (filterName === "sunset") {
          d[i] = Math.min(255, r * 1.18 + 18);
          d[i + 1] = Math.min(255, g * 0.95 + 6);
          d[i + 2] = Math.max(0, b * 0.78);
        } else if (filterName === "cool") {
          d[i] = Math.max(0, r * 0.92);
          d[i + 1] = Math.min(255, g * 1.02 + 5);
          d[i + 2] = Math.min(255, b * 1.15 + 18);
        } else if (filterName === "cyber") {
          d[i] = Math.max(0, r * 0.82);
          d[i + 1] = Math.min(255, g * 1.05 + 8);
          d[i + 2] = Math.min(255, b * 1.25 + 22);
        } else if (filterName === "bright") {
          d[i] = Math.min(255, r * 1.12 + 12);
          d[i + 1] = Math.min(255, g * 1.12 + 12);
          d[i + 2] = Math.min(255, b * 1.12 + 12);
        } else if (filterName === "vivid") {
          const avg = (r + g + b) / 3;
          d[i] = Math.min(255, Math.max(0, avg + (r - avg) * 1.38));
          d[i + 1] = Math.min(255, Math.max(0, avg + (g - avg) * 1.38));
          d[i + 2] = Math.min(255, Math.max(0, avg + (b - avg) * 1.38));
        } else if (filterName === "pink") {
          d[i] = Math.min(255, r * 1.1 + 16);
          d[i + 1] = Math.min(255, g * 0.96 + 6);
          d[i + 2] = Math.min(255, b * 1.05 + 12);
        } else if (filterName === "fade") {
          d[i] = Math.min(255, r * 0.86 + 32);
          d[i + 1] = Math.min(255, g * 0.88 + 30);
          d[i + 2] = Math.min(255, b * 0.92 + 34);
        } else if (filterName === "purple") {
          d[i] = Math.min(255, r * 1.05 + 12);
          d[i + 1] = Math.max(0, g * 0.9 + 4);
          d[i + 2] = Math.min(255, b * 1.18 + 20);
        }
      }
      targetCtx.putImageData(imgData, x, y);
    }

    function drawComposite() {
      if (!canvas || !ctx) return;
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

      ctx.strokeStyle = "#d4d4d8";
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

      ctx.fillStyle = "#18181b";
      ctx.font = "bold 22px -apple-system, BlinkMacSystemFont, sans-serif";
      ctx.textAlign = "center";
      const today = new Date().toLocaleDateString("th-TH");
      ctx.fillText(`CW PHOTO BOOTH  •  ${today}`, canvas.width / 2, canvas.height - 24);
    }

    document.querySelectorAll(".filter-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll(".filter-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        currentFilter = btn.getAttribute("data-filter") || "normal";
        drawComposite();
      });
    });

    // ==================== หน้า 4: สรุปผล ดาวน์โหลด & QR Code ====================
    if (btnToResult) {
      btnToResult.addEventListener("click", async () => {
        if (!canvas) return;
        const dataUrl = canvas.toDataURL("image/png");
        if (finalPhotoImg) finalPhotoImg.src = dataUrl;
        showScreen("result");
        await generateQRCode();
      });
    }

    async function generateQRCode() {
      if (!qrContainer || !qrStatusEl) return;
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
          // ส่งลิงก์รูปเข้าคิว Firebase ทันที!
          sendToPrintQueue(json.data.url);

          qrStatusEl.textContent = "สแกน QR Code เพื่อเปิดและบันทึกรูปได้เลย!";
          new QRCode(qrContainer, {
            text: json.data.url,
            width: 180,
            height: 180,
            colorDark: "#18181b",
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
        if (!canvas) return;
        const dataUrl = canvas.toDataURL("image/png");
        const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent);

        if (isIOS) {
          const win = window.open();
          if (win) {
            win.document.write(
              `<title>บันทึกรูป</title><body style="margin:0;background:#18181b;display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:100vh;color:#fff;font-family:sans-serif;text-align:center;padding:16px;"><p>กดค้างที่รูปภาพแล้วเลือก "บันทึกลงแอปรูปภาพ"</p><img src="${dataUrl}" style="max-width:100%;border-radius:12px;"/></body>`
            );
            return;
          }
        }

        canvas.toBlob((blob) => {
          if (!blob) return;
          const url = URL.createObjectURL(blob);
          const link = document.createElement("a");
          link.href = url;
          link.download = `cw-photobooth-${Date.now()}.png`;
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
        if (qrContainer) qrContainer.innerHTML = "";
        showScreen("template");
      });
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
