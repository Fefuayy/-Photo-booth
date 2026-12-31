/* ==================== สไตล์: Gray & Red Editorial Studio ==================== */
:root {
  --bg-gray: #e4e4e7;
  --card-white: #f4f4f5;
  --ink: #18181b;
  --accent: #dc2626;
  --accent-dark: #b91c1c;
  --accent-soft: #fee2e2;
  --muted: #52525b;
  --border-thick: 2.5px solid #18181b;
  --shadow-hard: 6px 6px 0px #18181b;
  --shadow-hard-sm: 3px 3px 0px #18181b;
}

* {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
  -webkit-tap-highlight-color: transparent;
}

body {
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Prompt", sans-serif;
  background-color: var(--bg-gray);
  background-image: radial-gradient(#a1a1aa 1.2px, transparent 1.2px);
  background-size: 20px 20px;
  color: var(--ink);
  min-height: 100vh;
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 24px 16px;
}

.hidden {
  display: none !important;
}

/* ==================== กล่องหลัก ==================== */
.container {
  width: 100%;
  max-width: 880px;
  background: var(--card-white);
  border: var(--border-thick);
  border-radius: 20px;
  padding: 40px 30px;
  box-shadow: 10px 10px 0px var(--ink);
  text-align: center;
}

.screen {
  animation: popIn 0.25s cubic-bezier(0.16, 1, 0.3, 1);
}

@keyframes popIn {
  from { opacity: 0; transform: scale(0.97) translateY(8px); }
  to { opacity: 1; transform: scale(1) translateY(0); }
}

/* ==================== หัวข้อ ==================== */
.header h1 {
  font-size: clamp(2.4rem, 6vw, 3.4rem);
  font-weight: 900;
  letter-spacing: -0.04em;
  text-transform: uppercase;
  color: var(--ink);
  line-height: 1;
  margin-bottom: 12px;
}

.header p {
  display: inline-block;
  background: var(--accent-soft);
  color: var(--accent);
  font-weight: 700;
  font-size: 0.95rem;
  padding: 6px 16px;
  border-radius: 999px;
  border: 2px solid var(--ink);
  margin-bottom: 36px;
}

#screen-filter h2,
#screen-result h2 {
  font-size: 1.8rem;
  font-weight: 900;
  letter-spacing: -0.02em;
  margin-bottom: 18px;
  color: var(--ink);
}

/* ==================== หน้า 1: เลือกเทมเพลต ==================== */
.template-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(230px, 1fr));
  gap: 24px;
  max-width: 600px;
  margin: 0 auto;
}

.template-card {
  background: #ffffff;
  border: var(--border-thick);
  border-radius: 16px;
  padding: 28px 20px;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 20px;
  color: var(--ink);
  box-shadow: var(--shadow-hard);
  transition: transform 0.12s ease, box-shadow 0.12s ease, background 0.12s ease;
  touch-action: manipulation;
}

.template-card:hover {
  background: var(--accent-soft);
  transform: translate(-2px, -2px);
  box-shadow: 8px 8px 0px var(--ink);
}

.template-card:active {
  transform: translate(4px, 4px);
  box-shadow: 2px 2px 0px var(--ink);
}

.template-preview {
  display: grid;
  gap: 6px;
  background: var(--bg-gray);
  padding: 10px;
  border: 2px solid var(--ink);
  border-radius: 6px;
}

.preview-2x3 {
  grid-template-columns: repeat(2, 46px);
  grid-template-rows: repeat(3, 34px);
}

.preview-1x3 {
  grid-template-columns: 64px;
  grid-template-rows: repeat(3, 38px);
}

.template-preview span {
  background: var(--accent);
  border: 1.5px solid var(--ink);
  border-radius: 2px;
}

.template-label strong {
  display: block;
  font-size: 1.25rem;
  font-weight: 800;
  margin-bottom: 4px;
}

.template-label small {
  color: var(--muted);
  font-weight: 500;
  font-size: 0.9rem;
}

/* ==================== หน้า 2: กล้องถ่ายรูป ==================== */
.camera-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  margin-bottom: 18px;
  flex-wrap: wrap;
}

#pose-message {
  font-weight: 800;
  font-size: 1rem;
  color: #ffffff;
  background: var(--ink);
  padding: 8px 18px;
  border-radius: 999px;
  flex: 1;
  text-align: center;
  min-width: 160px;
}

.camera-wrapper {
  position: relative;
  width: 100%;
  max-width: 660px;
  aspect-ratio: 4 / 3;
  margin: 0 auto 24px;
  background: var(--ink);
  border-radius: 14px;
  overflow: hidden;
  border: 3px solid var(--ink);
  box-shadow: var(--shadow-hard);
}

#video {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

#video.mirror {
  transform: scaleX(-1);
}

#camera-error {
  position: absolute;
  inset: 0;
  background: rgba(24, 24, 27, 0.95);
  color: #ffffff;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  padding: 24px;
  line-height: 1.6;
  font-size: 0.95rem;
  z-index: 10;
}

#countdown {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  font-size: clamp(6rem, 18vw, 9.5rem);
  font-weight: 900;
  color: #ffffff;
  -webkit-text-stroke: 4px var(--ink);
  text-shadow: 6px 6px 0px var(--accent);
  pointer-events: none;
  z-index: 5;
}

#flash-effect {
  position: absolute;
  inset: 0;
  background: #ffffff;
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.15s ease-out;
  z-index: 6;
}

.camera-controls {
  display: flex;
  justify-content: center;
}

/* ==================== ปุ่มต่างๆ ==================== */
.btn-primary,
.btn-secondary {
  font-family: inherit;
  border: var(--border-thick);
  border-radius: 12px;
  font-weight: 800;
  cursor: pointer;
  transition: transform 0.1s ease, box-shadow 0.1s ease;
  touch-action: manipulation;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
}

.btn-primary {
  background: var(--accent);
  color: #ffffff;
  padding: 15px 30px;
  font-size: 1.05rem;
  box-shadow: var(--shadow-hard-sm);
}

.btn-primary:hover:not(:disabled) {
  background: var(--accent-dark);
  transform: translate(-1px, -1px);
  box-shadow: 5px 5px 0px var(--ink);
}

.btn-primary:active:not(:disabled) {
  transform: translate(3px, 3px);
  box-shadow: 0px 0px 0px var(--ink);
}

.btn-primary:disabled,
.btn-secondary:disabled {
  opacity: 0.5;
  cursor: not-allowed;
  transform: none;
}

.btn-secondary {
  background: #ffffff;
  color: var(--ink);
  padding: 10px 18px;
  font-size: 0.94rem;
  box-shadow: var(--shadow-hard-sm);
}

.btn-secondary:hover:not(:disabled) {
  background: var(--bg-gray);
  transform: translate(-1px, -1px);
  box-shadow: 4px 4px 0px var(--ink);
}

.btn-secondary:active:not(:disabled) {
  transform: translate(2px, 2px);
  box-shadow: 0px 0px 0px var(--ink);
}

/* ==================== หน้า 3: ปัดซ้าย-ขวา + แถวตัวอย่างโทน ==================== */
.filter-stage {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 14px;
  margin-bottom: 10px;
}

.canvas-wrapper {
  position: relative;
  display: inline-flex;
  justify-content: center;
  align-items: center;
  max-width: 100%;
  cursor: grab;
  user-select: none;
  touch-action: pan-y;
}

.canvas-wrapper:active {
  cursor: grabbing;
}

#photo-canvas {
  max-width: 100%;
  height: auto;
  max-height: 55vh;
  border: var(--border-thick);
  border-radius: 10px;
  box-shadow: var(--shadow-hard);
  background: #ffffff;
  display: block;
}

.filter-badge {
  position: absolute;
  top: 12px;
  left: 50%;
  transform: translateX(-50%);
  background: rgba(24, 24, 27, 0.86);
  color: #ffffff;
  font-size: 0.88rem;
  font-weight: 800;
  padding: 5px 14px;
  border-radius: 999px;
  border: 1.5px solid #ffffff;
  pointer-events: none;
  white-space: nowrap;
}

.swipe-nav-btn {
  width: 44px;
  height: 44px;
  flex-shrink: 0;
  border-radius: 50%;
  border: var(--border-thick);
  background: #ffffff;
  color: var(--ink);
  font-size: 1.7rem;
  font-weight: 900;
  line-height: 1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  box-shadow: var(--shadow-hard-sm);
  transition: transform 0.1s ease, background 0.1s ease;
}

.swipe-nav-btn:hover {
  background: var(--accent-soft);
}

.swipe-nav-btn:active {
  transform: translate(2px, 2px);
  box-shadow: 0px 0px 0px var(--ink);
}

.swipe-hint {
  font-size: 0.85rem;
  color: var(--muted);
  font-weight: 600;
  margin-bottom: 14px;
}

.filter-toggle-wrap {
  margin-bottom: 14px;
}

/* แถวภาพตัวอย่างเล็กๆ เลื่อนแนวนอนได้ */
.filter-strip {
  display: flex;
  gap: 12px;
  overflow-x: auto;
  padding: 12px 6px 14px;
  margin: 0 auto;
  max-width: 100%;
  scroll-snap-type: x proximity;
  -webkit-overflow-scrolling: touch;
}

.filter-strip::-webkit-scrollbar {
  height: 6px;
}

.filter-strip::-webkit-scrollbar-thumb {
  background: #a1a1aa;
  border-radius: 999px;
}

.filter-thumb-card {
  flex: 0 0 auto;
  width: 82px;
  background: #ffffff;
  border: 2px solid var(--ink);
  border-radius: 10px;
  padding: 5px;
  cursor: pointer;
  scroll-snap-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 5px;
  transition: transform 0.12s ease, border-color 0.12s ease, box-shadow 0.12s ease;
}

.filter-thumb-card img {
  width: 100%;
  height: 54px;
  object-fit: cover;
  border-radius: 5px;
  display: block;
}

.filter-thumb-card span {
  font-size: 0.72rem;
  font-weight: 800;
  color: var(--ink);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 100%;
}

.filter-thumb-card.active {
  border-color: var(--accent);
  background: var(--accent-soft);
  box-shadow: 3px 3px 0px var(--accent);
  transform: translateY(-3px);
}

/* ==================== หน้า 4: สรุปผล & QR Code ==================== */
.result-layout {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
  gap: 28px;
  align-items: center;
}

.result-photo-box img {
  max-width: 100%;
  max-height: 62vh;
  border: var(--border-thick);
  border-radius: 10px;
  box-shadow: var(--shadow-hard);
  background: #ffffff;
}

.result-qr-box {
  background: #ffffff;
  border: var(--border-thick);
  border-radius: 16px;
  padding: 28px 22px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 14px;
  box-shadow: var(--shadow-hard);
}

.result-qr-box h3 {
  color: var(--ink);
  font-size: 1.25rem;
  font-weight: 900;
}

#qr-status {
  font-size: 0.92rem;
  color: var(--muted);
  font-weight: 600;
  line-height: 1.5;
}

#qrcode-container {
  min-width: 204px;
  min-height: 204px;
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 12px;
  background: #ffffff;
  border: 2px solid var(--ink);
  border-radius: 12px;
  box-shadow: var(--shadow-hard-sm);
}

.result-actions {
  display: flex;
  flex-direction: column;
  width: 100%;
  max-width: 260px;
  gap: 12px;
  margin-top: 8px;
}

.result-actions .btn-primary,
.result-actions .btn-secondary {
  width: 100%;
}

/* ==================== รองรับจอมือถือ ==================== */
@media (max-width: 640px) {
  .container {
    padding: 24px 14px;
    box-shadow: 6px 6px 0px var(--ink);
  }

  .camera-header {
    justify-content: center;
  }

  #pose-message {
    order: 3;
    width: 100%;
  }

  .swipe-nav-btn {
    width: 36px;
    height: 36px;
    font-size: 1.4rem;
  }

  .filter-stage {
    gap: 8px;
  }
}
