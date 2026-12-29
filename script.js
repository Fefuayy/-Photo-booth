// ==================== ตั้งค่าพื้นฐาน ====================
// ใส่ API Key จากเว็บ ImgBB (สมัครฟรีที่ https://api.imgbb.com/) เพื่อให้มือถือสแกน QR Code แล้วได้รูปจริง
// ถ้ายังไม่ใส่ ระบบจะสร้าง QR Code เป็นลิงก์หน้าเว็บนี้แทนชั่วคราว
const IMGBB_API_KEY = ""; 

// ตัวแปรเก็บสถานะ
let maxPhotos = 4;
let selectedLayout = "1x4";
let currentFilter = "none";
let capturedPhotos = [];
let cameraStream = null;

// อ้างอิง Element จาก index.html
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

// ==================== ฟังก์ชันสลับหน้าจอ ====================
function showScreen(screenName) {
  Object.values(screens).forEach((el) => el.classList.add("hidden"));
  screens[screenName].classList.remove("hidden");
}

// ฟังก์ชันหน่วงเวลา (ใช้กับตัวนับถอยหลัง)
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// ==================== หน้า 1: เลือกเทมเพลต ====================
document.querySelectorAll(".template-card").forEach((card) => {
  card.addEventListener("click", async () => {
    maxPhotos = parseInt(card.dataset.count, 10);
    selectedLayout = card.dataset.layout;
    captured
