const dropZone = document.getElementById('drop-zone');
const fileInput = document.getElementById('file-input');
const previewContainer = document.getElementById('preview-container');
const imagePreview = document.getElementById('image-preview');
const classifyBtn = document.getElementById('classify-btn');
const resultSection = document.getElementById('result-section');
const resultClass = document.getElementById('result-class');
const resultConfidence = document.getElementById('result-confidence');

// IndexedDB Setup
let db;
const request = indexedDB.open("WeatherImageDB", 1);

request.onupgradeneeded = function (event) {
    db = event.target.result;
    // Store images only. 
    const objectStore = db.createObjectStore("uploaded_images", { keyPath: "id", autoIncrement: true });
    objectStore.createIndex("date", "date", { unique: false });
};

request.onsuccess = function (event) {
    db = event.target.result;
    console.log("Database opened successfully");
};

request.onerror = function (event) {
    console.error("Database error: " + event.target.errorCode);
};

// Event Listeners
dropZone.addEventListener('click', () => fileInput.click());

fileInput.addEventListener('change', handleFileSelect);

dropZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropZone.classList.add('dragover');
});

dropZone.addEventListener('dragleave', () => {
    dropZone.classList.remove('dragover');
});

dropZone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropZone.classList.remove('dragover');
    if (e.dataTransfer.files.length) {
        fileInput.files = e.dataTransfer.files;
        handleFileSelect();
    }
});

function handleFileSelect() {
    const file = fileInput.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = (e) => {
            imagePreview.src = e.target.result;
            dropZone.style.display = 'none';
            previewContainer.style.display = 'block';
            classifyBtn.disabled = false;
            resultSection.style.display = 'none';
        };
        reader.readAsDataURL(file);
    }
}

function resetUpload() {
    fileInput.value = '';
    dropZone.style.display = 'block';
    previewContainer.style.display = 'none';
    classifyBtn.disabled = true;
    resultSection.style.display = 'none';
}

classifyBtn.addEventListener('click', async () => {
    const file = fileInput.files[0];
    if (!file) return;

    classifyBtn.disabled = true;
    classifyBtn.textContent = 'Menganalisis...';

    const formData = new FormData();
    formData.append('file', file);

    try {
        const response = await fetch('/predict', {
            method: 'POST',
            body: formData
        });

        const data = await response.json();

        if (response.ok) {
            resultClass.textContent = data.class;
            resultConfidence.textContent = data.confidence.toFixed(2) + '%';
            resultSection.style.display = 'block';

            // Save image to IndexedDB (Silent storage)
            saveImageToDB(file, data.class);
        } else {
            alert('Error: ' + data.error);
        }

    } catch (error) {
        console.error('Error:', error);
        alert('Terjadi kesalahan saat menghubungi server.');
    } finally {
        classifyBtn.disabled = false;
        classifyBtn.textContent = 'Klasifikasi Cuaca';
    }
});

function saveImageToDB(file, classificationResult) {
    const reader = new FileReader();
    reader.onload = (e) => {
        const transaction = db.transaction(["uploaded_images"], "readwrite");
        const objectStore = transaction.objectStore("uploaded_images");
        const entry = {
            image: e.target.result, // Base64 image
            classification: classificationResult, // Metadata
            date: new Date()
        };
        const request = objectStore.add(entry);
        request.onsuccess = () => {
            console.log("Image saved to IndexedDB.");
        };
        request.onerror = (e) => {
            console.error("Error saving image:", e);
        };
    };
    reader.readAsDataURL(file);
}
