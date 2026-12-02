const imageInput = document.getElementById('imageInput');
const editorSection = document.getElementById('editorSection');
const cropCanvas = document.getElementById('cropCanvas');
const ctx = cropCanvas.getContext('2d');
const normalModeBtn = document.getElementById('normalModeBtn');
const perspectiveModeBtn = document.getElementById('perspectiveModeBtn');
const formatSelect = document.getElementById('formatSelect');
const qualityRange = document.getElementById('qualityRange');
const qualityValue = document.getElementById('qualityValue');
const resetCropBtn = document.getElementById('resetCropBtn');
const processBtn = document.getElementById('processBtn');
const statusText = document.getElementById('statusText');

let img = new Image();
let originalSizeKB = 0;
let scale = 1;
let cropMode = 'normal'; // 'normal' ya 'perspective'
let corners = []; // [TL, TR, BR, BL]
let activeCorner = -1;

qualityRange.addEventListener('input', () => {
  qualityValue.textContent = qualityRange.value;
});

// Mode switching: Normal vs Perspective
normalModeBtn.addEventListener('click', () => {
  cropMode = 'normal';
  normalModeBtn.classList.add('active');
  perspectiveModeBtn.classList.remove('active');
  if (corners.length === 4) {
    snapToRectangle();
    draw();
  }
});

perspectiveModeBtn.addEventListener('click', () => {
  cropMode = 'perspective';
  perspectiveModeBtn.classList.add('active');
  normalModeBtn.classList.remove('active');
});

function snapToRectangle() {
  const minX = Math.min(...corners.map((c) => c.x));
  const maxX = Math.max(...corners.map((c) => c.x));
  const minY = Math.min(...corners.map((c) => c.y));
  const maxY = Math.max(...corners.map((c) => c.y));
  corners = [
    { x: minX, y: minY },
    { x: maxX, y: minY },
    { x: maxX, y: maxY },
    { x: minX, y: maxY }
  ];
}

// Image load hone par canvas aur 4 corners set karein
imageInput.addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (!file) return;

  originalSizeKB = (file.size / 1024).toFixed(1);
  statusText.textContent = `Original Size: ${originalSizeKB} KB — Blue dots drag karke crop area set karein.`;

  const reader = new FileReader();
  reader.onload = (event) => {
    img = new Image();
    img.onload = () => {
      editorSection.classList.remove('hidden');
      setupCanvas();
    };
    img.src = event.target.result;
  };
  reader.readAsDataURL(file);
});

function setupCanvas() {
  const maxWidth = 680;
  scale = img.width > maxWidth ? maxWidth / img.width : 1;
  cropCanvas.width = Math.round(img.width * scale);
  cropCanvas.height = Math.round(img.height * scale);
  resetCorners();
}

function resetCorners() {
  const padX = cropCanvas.width * 0.08;
  const padY = cropCanvas.height * 0.08;
  corners = [
    { x: padX, y: padY },                                        // Top-Left (0)
    { x: cropCanvas.width - padX, y: padY },                     // Top-Right (1)
    { x: cropCanvas.width - padX, y: cropCanvas.height - padY }, // Bottom-Right (2)
    { x: padX, y: cropCanvas.height - padY }                     // Bottom-Left (3)
  ];
  draw();
}

function draw() {
  ctx.clearRect(0, 0, cropCanvas.width, cropCanvas.height);
  ctx.drawImage(img, 0, 0, cropCanvas.width, cropCanvas.height);

  // Bahar ke area par dark overlay
  ctx.save();
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.beginPath();
  ctx.rect(0, 0, cropCanvas.width, cropCanvas.height);
  ctx.moveTo(corners[0].x, corners[0].y);
  for (let i = 1; i < 4; i++) ctx.lineTo(corners[i].x, corners[i].y);
  ctx.closePath();
  ctx.fill('evenodd');
  ctx.restore();

  // Blue border lines
  ctx.strokeStyle = '#1a73e8';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(corners[0].x, corners[0].y);
  for (let i = 1; i < 4; i++) ctx.lineTo(corners[i].x, corners[i].y);
  ctx.closePath();
  ctx.stroke();

  // 4 draggable corner handles
  corners.forEach((pt) => {
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, 10, 0, Math.PI * 2);
    ctx.fillStyle = '#1a73e8';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();
  });
}

function getPointerPos(e) {
  const rect = cropCanvas.getBoundingClientRect();
  const scaleX = cropCanvas.width / rect.width;
  const scaleY = cropCanvas.height / rect.height;
  return {
    x: (e.clientX - rect.left) * scaleX,
    y: (e.clientY - rect.top) * scaleY
  };
}

cropCanvas.addEventListener('pointerdown', (e) => {
  const pos = getPointerPos(e);
  activeCorner = corners.findIndex((pt) => Math.hypot(pt.x - pos.x, pt.y - pos.y) < 22);
  if (activeCorner !== -1) cropCanvas.setPointerCapture(e.pointerId);
});

cropCanvas.addEventListener('pointermove', (e) => {
  if (activeCorner === -1) return;
  const pos = getPointerPos(e);
  const newX = Math.max(0, Math.min(cropCanvas.width, pos.x));
  const newY = Math.max(0, Math.min(cropCanvas.height, pos.y));

  if (cropMode === 'perspective') {
    corners[activeCorner].x = newX;
    corners[activeCorner].y = newY;
  } else {
    // Normal rectangular crop: opposite sides ko seedha rakhein
    const minGap = 20;
    if (activeCorner === 0) {
      corners[0].x = Math.min(newX, corners[1].x - minGap);
      corners[0].y = Math.min(newY, corners[3].y - minGap);
      corners[3].x = corners[0].x;
      corners[1].y = corners[0].y;
    } else if (activeCorner === 1) {
      corners[1].x = Math.max(newX, corners[0].x + minGap);
      corners[1].y = Math.min(newY, corners[2].y - minGap);
      corners[2].x = corners[1].x;
      corners[0].y = corners[1].y;
    } else if (activeCorner === 2) {
      corners[2].x = Math.max(newX, corners[3].x + minGap);
      corners[2].y = Math.max(newY, corners[1].y + minGap);
      corners[1].x = corners[2].x;
      corners[3].y = corners[2].y;
    } else if (activeCorner === 3) {
      corners[3].x = Math.min(newX, corners[2].x - minGap);
      corners[3].y = Math.max(newY, corners[0].y + minGap);
      corners[0].x = corners[3].x;
      corners[2].y = corners[3].y;
    }
  }
  draw();
});

cropCanvas.addEventListener('pointerup', () => {
  activeCorner = -1;
});

resetCropBtn.addEventListener('click', () => {
  if (img.src) resetCorners();
});

// Homography Solver (Perspective Crop ke liye)
function solveHomography(srcPts, dstPts) {
  const A = [];
  const b = [];
  for (let i = 0; i < 4; i++) {
    const X = dstPts[i].x, Y = dstPts[i].y;
    const u = srcPts[i].x, v = srcPts[i].y;
    A.push([X, Y, 1, 0, 0, 0, -u * X, -u * Y]);
    b.push(u);
    A.push([0, 0, 0, X, Y, 1, -v * X, -v * Y]);
    b.push(v);
  }

  const n = 8;
  for (let i = 0; i < n; i++) {
    let maxRow = i;
    for (let k = i + 1; k < n; k++) {
      if (Math.abs(A[k][i]) > Math.abs(A[maxRow][i])) maxRow = k;
    }
    [A[i], A[maxRow]] = [A[maxRow], A[i]];
    [b[i], b[maxRow]] = [b[maxRow], b[i]];

    for (let k = i + 1; k < n; k++) {
      const factor = A[k][i] / A[i][i];
      b[k] -= factor * b[i];
      for (let j = i; j < n; j++) A[k][j] -= factor * A[i][j];
    }
  }

  const h = new Array(n);
  for (let i = n - 1; i >= 0; i--) {
    let sum = b[i];
    for (let j = i + 1; j < n; j++) sum -= A[i][j] * h[j];
    h[i] = sum / A[i][i];
  }
  return h;
}

function getNormalCroppedCanvas() {
  const x = Math.round(corners[0].x / scale);
  const y = Math.round(corners[0].y / scale);
  const w = Math.round((corners[1].x - corners[0].x) / scale);
  const h = Math.round((corners[3].y - corners[0].y) / scale);

  const outCanvas = document.createElement('canvas');
  outCanvas.width = w;
  outCanvas.height = h;
  const outCtx = outCanvas.getContext('2d');
  outCtx.drawImage(img, x, y, w, h, 0, 0, w, h);
  return outCanvas;
}

function getPerspectiveCroppedCanvas() {
  const srcPts = corners.map((pt) => ({ x: pt.x / scale, y: pt.y / scale }));

  const widthTop = Math.hypot(srcPts[1].x - srcPts[0].x, srcPts[1].y - srcPts[0].y);
  const widthBottom = Math.hypot(srcPts[2].x - srcPts[3].x, srcPts[2].y - srcPts[3].y);
  const outW = Math.round(Math.max(widthTop, widthBottom));

  const heightLeft = Math.hypot(srcPts[3].x - srcPts[0].x, srcPts[3].y - srcPts[0].y);
  const heightRight = Math.hypot(srcPts[2].x - srcPts[1].x, srcPts[2].y - srcPts[1].y);
  const outH = Math.round(Math.max(heightLeft, heightRight));

  const dstPts = [
    { x: 0, y: 0 },
    { x: outW, y: 0 },
    { x: outW, y: outH },
    { x: 0, y: outH }
  ];

  const h = solveHomography(srcPts, dstPts);

  const srcCanvas = document.createElement('canvas');
  srcCanvas.width = img.width;
  srcCanvas.height = img.height;
  const srcCtx = srcCanvas.getContext('2d');
  srcCtx.drawImage(img, 0, 0);
  const srcData = srcCtx.getImageData(0, 0, img.width, img.height).data;

  const outCanvas = document.createElement('canvas');
  outCanvas.width = outW;
  outCanvas.height = outH;
  const outCtx = outCanvas.getContext('2d');
  const outImgData = outCtx.createImageData(outW, outH);
  const outData = outImgData.data;

  const srcW = img.width;
  const srcH = img.height;

  for (let y = 0; y < outH; y++) {
    for (let x = 0; x < outW; x++) {
      const denom = h[6] * x + h[7] * y + 1;
      const u = (h[0] * x + h[1] * y + h[2]) / denom;
      const v = (h[3] * x + h[4] * y + h[5]) / denom;

      const u0 = Math.floor(u);
      const v0 = Math.floor(v);

      if (u0 >= 0 && u0 < srcW - 1 && v0 >= 0 && v0 < srcH - 1) {
        const dx = u - u0;
        const dy = v - v0;
        const idx00 = (v0 * srcW + u0) * 4;
        const idx10 = idx00 + 4;
        const idx01 = idx00 + srcW * 4;
        const idx11 = idx01 + 4;
        const outIdx = (y * outW + x) * 4;

        for (let c = 0; c < 4; c++) {
          const top = srcData[idx00 + c] * (1 - dx) + srcData[idx10 + c] * dx;
          const bottom = srcData[idx01 + c] * (1 - dx) + srcData[idx11 + c] * dx;
          outData[outIdx + c] = top * (1 - dy) + bottom * dy;
        }
      }
    }
  }

  outCtx.putImageData(outImgData, 0, 0);
  return outCanvas;
}

// Process & Download (Image ya PDF)
processBtn.addEventListener('click', () => {
  if (!img.src) return;

  statusText.textContent = 'Processing...';

  const outCanvas = cropMode === 'normal' ? getNormalCroppedCanvas() : getPerspectiveCroppedCanvas();
  const format = formatSelect.value;
  const quality = parseInt(qualityRange.value, 10) / 100;

  if (format === 'application/pdf') {
    const { jsPDF } = window.jspdf;
    const orientation = outCanvas.width > outCanvas.height ? 'l' : 'p';
    const pdf = new jsPDF({
      orientation: orientation,
      unit: 'px',
      format: [outCanvas.width, outCanvas.height]
    });

    const imgData = outCanvas.toDataURL('image/jpeg', quality);
    pdf.addImage(imgData, 'JPEG', 0, 0, outCanvas.width, outCanvas.height);
    pdf.save('converted-image.pdf');
    statusText.textContent = `PDF successfully generated! (${outCanvas.width} × ${outCanvas.height}px)`;
    return;
  }

  const extension = format.split('/')[1].replace('jpeg', 'jpg');
  outCanvas.toBlob(
    (blob) => {
      if (!blob) return;
      const newSizeKB = (blob.size / 1024).toFixed(1);
      statusText.textContent = `Original: ${originalSizeKB} KB → New: ${newSizeKB} KB (${extension.toUpperCase()})`;

      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `edited-image.${extension}`;
      a.click();
      URL.revokeObjectURL(url);
    },
    format,
    quality
  );
});