const imageInput = document.getElementById('imageInput');
const editorSection = document.getElementById('editorSection');
const imagePreview = document.getElementById('imagePreview');
const formatSelect = document.getElementById('formatSelect');
const qualityRange = document.getElementById('qualityRange');
const qualityValue = document.getElementById('qualityValue');
const resetCropBtn = document.getElementById('resetCropBtn');
const processBtn = document.getElementById('processBtn');
const statusText = document.getElementById('statusText');

let cropper = null;
let originalSizeKB = 0;

// Quality slider ka number update karein
qualityRange.addEventListener('input', () => {
  qualityValue.textContent = qualityRange.value;
});

// Jab user image select kare
imageInput.addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (!file) return;

  originalSizeKB = (file.size / 1024).toFixed(1);
  statusText.textContent = `Original Size: ${originalSizeKB} KB`;

  const reader = new FileReader();
  reader.onload = (event) => {
    imagePreview.src = event.target.result;
    editorSection.classList.remove('hidden');

    // Purana cropper hata kar naya start karein
    if (cropper) {
      cropper.destroy();
    }
    cropper = new Cropper(imagePreview, {
      viewMode: 1,
      autoCropArea: 1,
    });
  };
  reader.readAsDataURL(file);
});

// Crop reset karne ke liye
resetCropBtn.addEventListener('click', () => {
  if (cropper) {
    cropper.reset();
  }
});

// Process aur Download button
processBtn.addEventListener('click', () => {
  if (!cropper) return;

  const format = formatSelect.value;
  const quality = parseInt(qualityRange.value, 10) / 100;
  const extension = format.split('/')[1].replace('jpeg', 'jpg');

  const canvas = cropper.getCroppedCanvas();

  canvas.toBlob(
    (blob) => {
      if (!blob) return;

      const newSizeKB = (blob.size / 1024).toFixed(1);
      statusText.textContent = `Original: ${originalSizeKB} KB → New: ${newSizeKB} KB (${extension.toUpperCase()})`;

      // File download trigger karein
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