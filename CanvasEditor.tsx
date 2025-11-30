import React, { useRef, useEffect, useState, forwardRef, useImperativeHandle } from 'react';

interface CanvasEditorProps {
  imageUrl: string;
  brushSize: number;
  isActive: boolean;
}

export interface CanvasEditorRef {
  getMaskBase64: () => string | null;
  clearCanvas: () => void;
  hasStrokes: () => boolean;
  undo: () => void;
  redo: () => void;
}

export const CanvasEditor = forwardRef<CanvasEditorRef, CanvasEditorProps>(({ imageUrl, brushSize, isActive }, ref) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [hasDrawn, setHasDrawn] = useState(false);
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 });

  // History for Undo/Redo
  const historyRef = useRef<ImageData[]>([]);
  const historyStepRef = useRef<number>(-1);

  // Save current state to history
  const saveState = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // If we are in the middle of the history stack and draw new, truncate the future
    if (historyStepRef.current < historyRef.current.length - 1) {
      historyRef.current = historyRef.current.slice(0, historyStepRef.current + 1);
    }

    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    historyRef.current.push(imageData);
    historyStepRef.current = historyRef.current.length - 1;
    setHasDrawn(true);
  };

  // Robust sizing logic
  useEffect(() => {
    const updateSize = () => {
      if (containerRef.current) {
        const newWidth = containerRef.current.clientWidth;
        const newHeight = containerRef.current.clientHeight;
        
        setDimensions({
          width: newWidth,
          height: newHeight
        });
      }
    };

    updateSize();
    const resizeObserver = new ResizeObserver(() => updateSize());
    if (containerRef.current) {
      resizeObserver.observe(containerRef.current);
    }
    window.addEventListener('resize', updateSize);

    return () => {
      window.removeEventListener('resize', updateSize);
      resizeObserver.disconnect();
    };
  }, []);

  // Sync canvas size and restore content if possible
  useEffect(() => {
    const canvas = canvasRef.current;
    if (canvas && dimensions.width > 0 && dimensions.height > 0) {
      // Note: Resizing clears the canvas. 
      // In a complex app we might want to scale the existing image data, 
      // but for simplicity here we reset the history on resize to avoid distortion artifacts.
      canvas.width = dimensions.width;
      canvas.height = dimensions.height;
      
      // Clear history on resize to prevent restoring mismatched image data
      historyRef.current = [];
      historyStepRef.current = -1;
      setHasDrawn(false);
    }
  }, [dimensions]);

  useImperativeHandle(ref, () => ({
    getMaskBase64: () => {
      const canvas = canvasRef.current;
      if (!canvas) return null;

      const tempCanvas = document.createElement('canvas');
      tempCanvas.width = canvas.width;
      tempCanvas.height = canvas.height;
      const ctx = tempCanvas.getContext('2d');
      if (!ctx) return null;

      // 1. Fill background black
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, tempCanvas.width, tempCanvas.height);

      // 2. Draw the strokes from the main canvas
      ctx.drawImage(canvas, 0, 0);

      // 3. Use composite operation to turn non-transparent pixels (strokes) to white
      // 'source-in' keeps the new drawing (white rect) only where it overlaps with existing non-transparent pixels
      ctx.globalCompositeOperation = 'source-in';
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, tempCanvas.width, tempCanvas.height);

      // Reset composite operation just in case
      ctx.globalCompositeOperation = 'source-over';
      
      return tempCanvas.toDataURL('image/png').split(',')[1];
    },
    clearCanvas: () => {
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        ctx?.clearRect(0, 0, canvas.width, canvas.height);
        historyRef.current = [];
        historyStepRef.current = -1;
        setHasDrawn(false);
      }
    },
    hasStrokes: () => hasDrawn,
    undo: () => {
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (!canvas || !ctx || historyStepRef.current <= 0) {
          // If step is 0 (first drawing), clearing it makes it empty
          if(historyStepRef.current === 0) {
             ctx?.clearRect(0, 0, canvas.width, canvas.height);
             historyStepRef.current = -1;
             setHasDrawn(false);
          }
          return;
      }

      historyStepRef.current -= 1;
      const previousState = historyRef.current[historyStepRef.current];
      ctx.putImageData(previousState, 0, 0);
    },
    redo: () => {
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (!canvas || !ctx || historyStepRef.current >= historyRef.current.length - 1) return;

      historyStepRef.current += 1;
      const nextState = historyRef.current[historyStepRef.current];
      ctx.putImageData(nextState, 0, 0);
      setHasDrawn(true);
    }
  }));

  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isActive) return;
    setIsDrawing(true);
    setHasDrawn(true);
    
    // If we are starting a new line from an empty state or a redone state, ensure current state is in history
    // actually, usually we push to history AFTER the stroke is done.
    draw(e);
  };

  const stopDrawing = () => {
    if (isDrawing) {
      setIsDrawing(false);
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (ctx) ctx.beginPath();
      
      // Save state to history after stroke is complete
      saveState();
    }
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawing || !isActive) return;
    
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const rect = canvas.getBoundingClientRect();
    let clientX, clientY;
    
    if ('touches' in e) {
        clientX = e.touches[0].clientX;
        clientY = e.touches[0].clientY;
    } else {
        clientX = (e as React.MouseEvent).clientX;
        clientY = (e as React.MouseEvent).clientY;
    }
    
    const x = clientX - rect.left;
    const y = clientY - rect.top;

    ctx.lineWidth = brushSize;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    
    // Change to Light Purple/Lavender color
    // Using a semi-transparent purple to see image behind
    ctx.strokeStyle = 'rgba(192, 132, 252, 0.6)'; // Purple-400 with 60% opacity
    
    ctx.lineTo(x, y);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x, y);
  };

  return (
    <div ref={containerRef} className="relative w-full h-full min-h-full">
      {/* Base Image */}
      <img 
        src={imageUrl} 
        alt="Canvas Background" 
        className="w-full h-full object-cover select-none pointer-events-none block" 
      />
      
      {/* Drawing Canvas Overlay */}
      <canvas
        ref={canvasRef}
        className={`absolute inset-0 touch-none ${isActive ? 'cursor-crosshair' : 'cursor-default pointer-events-none'}`}
        onMouseDown={startDrawing}
        onMouseMove={draw}
        onMouseUp={stopDrawing}
        onMouseLeave={stopDrawing}
        onTouchStart={startDrawing}
        onTouchMove={draw}
        onTouchEnd={stopDrawing}
      />
    </div>
  );
});

CanvasEditor.displayName = 'CanvasEditor';