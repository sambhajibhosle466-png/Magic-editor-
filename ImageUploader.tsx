import React, { useRef, useState } from 'react';
import { Upload, Image as ImageIcon, AlertCircle } from 'lucide-react';
import { ImageFile } from '../types';

interface ImageUploaderProps {
  onImageSelected: (image: ImageFile) => void;
}

export const ImageUploader: React.FC<ImageUploaderProps> = ({ onImageSelected }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFile = (file: File) => {
    setError(null);
    
    // Robust file validation
    // Note: Some systems return empty string for file.type, so we only validate if type is present
    if (file.type && !file.type.startsWith('image/')) {
      setError("Please upload a valid image file (JPEG, PNG, WEBP).");
      // Reset input immediately if validation fails so they can try again or try a different file
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    if (file.size > 10 * 1024 * 1024) { // 10MB limit
      setError("File size too large. Please upload an image under 10MB.");
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    const reader = new FileReader();
    
    reader.onload = (e) => {
      const result = e.target?.result;
      
      if (typeof result === 'string') {
        try {
          // Extract base64 content
          const base64 = result.split(',')[1];
          // Fallback mime type if original is missing
          const mimeType = file.type || 'image/png';
          
          onImageSelected({
            file,
            previewUrl: result,
            base64,
            mimeType
          });
        } catch (err) {
          console.error("Error processing file data:", err);
          setError("Failed to process image data.");
        }
      } else {
        console.error("FileReader returned non-string result");
        setError("Failed to read file.");
      }
    };

    reader.onerror = () => {
      console.error("FileReader error:", reader.error);
      setError("Failed to read file. Please try another image.");
    };

    // Only reset the input AFTER the read is complete (success or failure)
    // This prevents "NotReadableError" caused by resetting the input while read is pending
    reader.onloadend = () => {
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    };

    try {
      reader.readAsDataURL(file);
    } catch (err) {
      console.error("Error starting file read:", err);
      setError("Could not read this file.");
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const onDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const onDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  return (
    <div className="w-full max-w-2xl mx-auto">
      <div
        className={`relative group cursor-pointer border-2 border-dashed rounded-2xl p-12 transition-all duration-300 ease-in-out text-center
          ${isDragging 
            ? 'border-indigo-500 bg-indigo-500/10' 
            : 'border-slate-600 bg-slate-800/50 hover:border-slate-500 hover:bg-slate-800'
          }
        `}
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        onDrop={onDrop}
        onClick={() => fileInputRef.current?.click()}
      >
        <input
          type="file"
          ref={fileInputRef}
          className="hidden"
          accept="image/*"
          onChange={(e) => {
            if (e.target.files && e.target.files[0]) {
              handleFile(e.target.files[0]);
            }
          }}
        />
        
        <div className="flex flex-col items-center gap-4">
          <div className={`p-4 rounded-full transition-colors ${isDragging ? 'bg-indigo-500/20 text-indigo-400' : 'bg-slate-700 text-slate-400 group-hover:bg-slate-600 group-hover:text-slate-300'}`}>
            {isDragging ? <Upload size={32} /> : <ImageIcon size={32} />}
          </div>
          <div>
            <h3 className="text-xl font-semibold text-white mb-2">
              Upload your photo
            </h3>
            <p className="text-slate-400">
              Drag & drop or click to browse
            </p>
          </div>
          <p className="text-xs text-slate-500 mt-2">
            Supports JPG, PNG, WEBP up to 10MB
          </p>
        </div>
      </div>
      
      {error && (
        <div className="mt-4 p-4 bg-red-500/10 border border-red-500/20 rounded-xl flex items-center gap-3 text-red-400 animate-fade-in">
          <AlertCircle size={20} />
          <p>{error}</p>
        </div>
      )}
    </div>
  );
};