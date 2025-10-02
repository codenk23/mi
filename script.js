const { useState, useEffect, useRef } = React;

function App() {
  const [original, setOriginal] = useState([]);
  const [compressed, setCompressed] = useState([]);
  const [quality, setQuality] = useState(0.7);
  const [isDark, setIsDark] = useState(false);
  const dropRef = useRef();

  const handleFiles = async (files) => {
    if (!files || files.length === 0) return;

    let originalUrls = [];
    let compressedUrls = [];

    for (const file of files) {
      originalUrls.push(URL.createObjectURL(file));

      const options = {
        maxSizeMB: 1,
        maxWidthOrHeight: 800,
        useWebWorker: true,
        initialQuality: quality
      };

      try {
        const compressedFile = await imageCompression(file, options);
        compressedUrls.push(URL.createObjectURL(compressedFile));
      } catch (err) {
        console.error("Compression error:", err);
      }
    }

    setOriginal(originalUrls);
    setCompressed(compressedUrls);
  };

  useEffect(() => {
    const dropArea = dropRef.current;

    const handleDragOver = (e) => {
      e.preventDefault();
      dropArea.classList.add("drag-over");
    };
    const handleDragLeave = () => dropArea.classList.remove("drag-over");
    const handleDrop = (e) => {
      e.preventDefault();
      dropArea.classList.remove("drag-over");
      handleFiles(e.dataTransfer.files);
    };

    dropArea.addEventListener("dragover", handleDragOver);
    dropArea.addEventListener("dragleave", handleDragLeave);
    dropArea.addEventListener("drop", handleDrop);

    return () => {
      dropArea.removeEventListener("dragover", handleDragOver);
      dropArea.removeEventListener("dragleave", handleDragLeave);
      dropArea.removeEventListener("drop", handleDrop);
    };
  }, []);

  const handleDownloadCompressed = (index) => {
    const link = document.createElement("a");
    link.href = compressed[index];
    link.download = "compressed_image_" + (index+1) + ".jpg";
    link.click();
  };

  const handleDownloadPDF = async () => {
    if (!compressed || compressed.length === 0) return;
    const { jsPDF } = window.jspdf;
    const pdf = new jsPDF();

    for (let i = 0; i < compressed.length; i++) {
      const img = new Image();
      img.src = compressed[i];
      await new Promise((resolve) => {
        img.onload = () => {
          const ratio = img.width / img.height;
          const width = 180;
          const height = width / ratio;
          const x = (210 - width) / 2;
          const y = i === 0 ? 10 : 10; 
          if(i>0) pdf.addPage();
          pdf.addImage(img, "JPEG", x, y, width, height);
          resolve();
        };
      });
    }
    pdf.save("images.pdf");
  };

  return (
    <div className={`p-8 rounded-2xl shadow-2xl w-full bg-white ${isDark ? "bg-gray-900 text-white" : "bg-white text-gray-800"}`}>
      <h1 className="text-4xl font-bold mb-6 text-center">🖼️ Smart Image Tools</h1>

      {/* Dark Mode Toggle */}
      <div className="flex justify-end mb-4">
        <button 
          className="px-4 py-2 rounded-full bg-gradient-to-r from-gray-300 to-gray-400 text-gray-800 dark:from-gray-700 dark:to-gray-600 dark:text-white"
          onClick={() => setIsDark(!isDark)}
        >
          {isDark ? "☀️ Light Mode" : "🌙 Dark Mode"}
        </button>
      </div>

      {/* Drag & Drop */}
      <div 
        ref={dropRef}
        id="drop-area"
        className={`border-4 border-dashed rounded-xl p-8 mb-6 cursor-pointer transition-all ${isDark ? "border-gray-500 bg-gray-800" : "border-gray-300 bg-gray-50"}`}
        onClick={() => document.getElementById("fileInput").click()}
      >
        <p className="text-gray-500 text-lg text-center">📤 Drag & drop image(s) here, or click to select</p>
        <input 
          type="file" 
          id="fileInput" 
          accept="image/*" 
          multiple
          className="hidden" 
          onChange={(e) => handleFiles(e.target.files)}
        />
      </div>

      {/* Compression Slider */}
      <div className="mb-6">
        <label className="font-semibold text-lg">Compression Quality: {(quality*100).toFixed(0)}%</label>
        <input
          type="range"
          min="0.1"
          max="1"
          step="0.1"
          value={quality}
          onChange={(e) => setQuality(parseFloat(e.target.value))}
          className="w-full mt-2"
        />
      </div>

      {/* Image Previews */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {original.map((orig, i) => (
          <div key={i} className="bg-gray-50 dark:bg-gray-800 rounded-xl p-4 shadow-lg">
            <h2 className="font-semibold mb-2">Original {i+1}</h2>
            <img src={orig} alt={`Original ${i+1}`} className="rounded-lg w-full shadow-md mb-2" />

            {compressed[i] && (
              <>
                <h2 className="font-semibold mb-2">Compressed {i+1}</h2>
                <img src={compressed[i]} alt={`Compressed ${i+1}`} className="rounded-lg w-full shadow-md mb-2" />
                <button 
                  onClick={() => handleDownloadCompressed(i)}
                  className="w-full py-2 mt-2 bg-gradient-to-r from-green-400 to-green-600 text-white rounded-full hover:from-green-500 hover:to-green-700"
                >
                  ⬇️ Download
                </button>
              </>
            )}
          </div>
        ))}
      </div>

      {/* PDF Button */}
      {compressed.length > 0 && (
        <div className="mt-6 text-center">
          <button 
            onClick={handleDownloadPDF}
            className="px-6 py-3 bg-gradient-to-r from-blue-400 to-blue-600 text-white rounded-full hover:from-blue-500 hover:to-blue-700 text-lg"
          >
            📄 Download All as PDF
          </button>
        </div>
      )}
    </div>
  );
}

ReactDOM.render(<App />, document.getElementById("root"));
