document.addEventListener('DOMContentLoaded', () => {
    const tabUpload = document.getElementById('tab-upload');
    const tabWebcam = document.getElementById('tab-webcam');
    const uploadSection = document.getElementById('upload-section');
    const webcamSection = document.getElementById('webcam-section');
    const startWebcamBtn = document.getElementById('start-webcam');
    const webcamVideo = document.getElementById('webcam');
    const predictionText = document.getElementById('prediction-text');
    const confidenceText = document.getElementById('confidence-text');

    let stream;
    let predictionInterval;

    function switchTab(activeTab) {
        if (activeTab === 'upload') {
            tabUpload.classList.add('active');
            tabWebcam.classList.remove('active');
            uploadSection.classList.add('active');
            webcamSection.classList.remove('active');
            stopWebcam(); 
        } else {
            tabWebcam.classList.add('active');
            tabUpload.classList.remove('active');
            webcamSection.classList.add('active');
            uploadSection.classList.remove('active');
        }
    }

    tabUpload.addEventListener('click', () => switchTab('upload'));
    tabWebcam.addEventListener('click', () => switchTab('webcam'));

    async function startWebcam() {
        try {
            if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
                stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
                webcamVideo.srcObject = stream;
                startWebcamBtn.style.display = 'none'; 

                predictionInterval = setInterval(captureAndPredict, 1000);
            }
        } catch (error) {
            console.error("Error accessing the webcam:", error);
            predictionText.textContent = "Camera error";
        }
    }

    function stopWebcam() {
        if (stream) {
            stream.getTracks().forEach(track => track.stop());
            webcamVideo.srcObject = null;
            startWebcamBtn.style.display = 'block';
            clearInterval(predictionInterval);
        }
    }

    async function captureAndPredict() {
        if (!stream) return;

        const canvas = document.createElement('canvas');
        canvas.width = webcamVideo.videoWidth;
        canvas.height = webcamVideo.videoHeight;
        const context = canvas.getContext('2d');
        context.drawImage(webcamVideo, 0, 0, canvas.width, canvas.height);

        const imageData = canvas.toDataURL('image/jpeg');

        try {
            const response = await fetch('/predict_webcam', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ image_data: imageData }),
            });
            const data = await response.json();

            predictionText.textContent = data.prediction;
            confidenceText.textContent = `Confidence: ${data.confidence}%`;
        } catch (error) {
            console.error("Error when sending data to the server:", error);
        }
    }

    startWebcamBtn.addEventListener('click', startWebcam);
});