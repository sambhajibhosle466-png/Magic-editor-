import React from 'react';
import { Download, Sparkles, ArrowRight, RefreshCcw } from 'lucide-react';
import { ImageFile, GenerationResult, TransformationType } from '../types';
import { Button } from './Button';

interface ComparisonViewProps {
  originalImage: ImageFile;
  result: GenerationResult | null;
  isGenerating: boolean;
  onReset: () => void;
}

export const ComparisonView: React.FC<ComparisonViewProps> = ({ 
  originalImage, 
  result, 
  isGenerating,
  onReset
}) => {
  const handleDownload = () => {
    if (!result) return;
    const link = document.createElement('a');
    link.href = result.imageUrl;
    // Generate filename based on type
    const suffix = result.type === TransformationType.CUSTOM ? 'edit' : result.type.toLowerCase();
    link.download = `gemini-magic-${suffix}-${Date.now()}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const getResultTitle = () => {
    if (!result) return 'Preview';
    switch (result.type) {
      case TransformationType.YOUNG: return 'Younger Version';
      case TransformationType.OLD: return 'Older Version';
      case TransformationType.CUSTOM: return 'Edited Version';
      default: return 'Result';
    }
  };

  return (
    <div className="w-full max-w-6xl mx-auto animate-fade-in pb-12">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start mb-10">
        {/* Original Image */}
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-slate-300">Original</h3>
          </div>
          <div className="relative aspect-[3/4] md:aspect-square w-full min-h-[300px] rounded-2xl overflow-hidden bg-slate-800 border border-slate-700 shadow-2xl">
            <img 
              src={originalImage.previewUrl} 
              alt="Original" 
              className="w-full h-full object-cover"
            />
          </div>
        </div>

        {/* Arrow for desktop */}
        <div className="hidden md:flex flex-col items-center justify-center h-full pt-32 text-slate-600">
          <ArrowRight size={32} className={`${isGenerating ? 'animate-pulse text-indigo-500' : ''}`} />
        </div>

        {/* Transformed Image */}
        <div className="flex flex-col gap-4">
           <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-slate-300">
              {getResultTitle()}
            </h3>
          </div>
          
          <div className="relative aspect-[3/4] md:aspect-square w-full min-h-[300px] rounded-2xl overflow-hidden bg-slate-800 border border-slate-700 shadow-2xl group">
            {isGenerating ? (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-slate-900/50 backdrop-blur-sm z-10">
                <div className="relative">
                  <div className="w-16 h-16 border-4 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin"></div>
                  <Sparkles className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-indigo-400 animate-pulse" size={24} />
                </div>
                <p className="text-indigo-300 font-medium animate-pulse">Transforming...</p>
              </div>
            ) : result ? (
              <img 
                src={result.imageUrl} 
                alt="Transformed" 
                className="w-full h-full object-cover transition-transform duration-700 hover:scale-105"
              />
            ) : (
              <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-500 p-8 text-center border-2 border-dashed border-slate-700/50 m-4 rounded-xl">
                <Sparkles size={48} className="mb-4 opacity-20" />
                <p>Use the controls above to generate the transformed image</p>
              </div>
            )}
          </div>
        </div>
      </div>
      
      {/* Action Bar - Prominent Buttons */}
      <div className="flex flex-col sm:flex-row justify-center items-center gap-4">
         {result && (
           <Button 
              variant="primary" 
              onClick={handleDownload}
              className="w-full sm:w-auto min-w-[200px] shadow-indigo-500/20"
              icon={<Download size={20} />}
            >
              Download Result
            </Button>
         )}
         
         <Button 
            variant="secondary" 
            onClick={onReset}
            icon={<RefreshCcw size={16} />}
            className="w-full sm:w-auto"
          >
            Start Over
          </Button>
      </div>
    </div>
  );
};