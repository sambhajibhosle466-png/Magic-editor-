import React, { useState, useRef } from 'react';
import { ImageUploader } from './components/ImageUploader';
import { ComparisonView } from './components/ComparisonView';
import { Button } from './components/Button';
import { PaymentModal } from './components/PaymentModal';
import { LoginModal } from './components/LoginModal';
import { CanvasEditor, CanvasEditorRef } from './components/CanvasEditor';
import { ImageFile, TransformationType, GenerationResult } from './types';
import { transformImage } from './services/geminiService';
import { useAuth } from './contexts/AuthContext';
import { User as UserIcon, LogOut, Baby, Wand2, History, Sparkles, Crown, Zap, Paintbrush, Undo, Redo, Eraser } from 'lucide-react';

const App: React.FC = () => {
  const { user, login, logout, upgradeToPremium, incrementUsage, FREE_LIMIT } = useAuth();
  
  const [selectedImage, setSelectedImage] = useState<ImageFile | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [result, setResult] = useState<GenerationResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [customPrompt, setCustomPrompt] = useState("");
  
  // Brush Mode State
  const [isBrushMode, setIsBrushMode] = useState(false);
  const [brushSize, setBrushSize] = useState(20);
  const canvasRef = useRef<CanvasEditorRef>(null);

  // Modals
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [showLoginModal, setShowLoginModal] = useState(false);

  const handleImageSelected = (image: ImageFile) => {
    setSelectedImage(image);
    setResult(null);
    setError(null);
    setCustomPrompt("");
    setIsBrushMode(false);
  };

  const handleTransformation = async (type: TransformationType) => {
    if (!selectedImage) return;

    // 1. Check Auth - If no user, force login before they can do heavy processing? 
    // Or let them do it if they have usage left? 
    // Requirement: User must authenticate for paid plan.
    // Strategy: If user is not logged in, prompt login when they try to generate.
    if (!user) {
      setShowLoginModal(true);
      return;
    }
    
    // 2. Check usage limits
    if (!user.isPremium && user.generationCount >= FREE_LIMIT) {
      setShowPaymentModal(true);
      return;
    }

    // 3. Validate inputs
    if (type === TransformationType.CUSTOM && !customPrompt.trim()) {
      setError("Please enter a description for the edit.");
      return;
    }

    if (type === TransformationType.BRUSH_EDIT) {
      if (!customPrompt.trim()) {
        setError("Please describe what to do with the painted area.");
        return;
      }
      if (!canvasRef.current?.hasStrokes()) {
        setError("Please paint over the area you want to edit.");
        return;
      }
    }

    setIsGenerating(true);
    setError(null);

    try {
      let maskBase64: string | undefined = undefined;
      
      if (type === TransformationType.BRUSH_EDIT && canvasRef.current) {
         const mask = canvasRef.current.getMaskBase64();
         if (mask) maskBase64 = mask;
      }

      const imageUrl = await transformImage(
        selectedImage.base64,
        selectedImage.mimeType,
        type,
        (type === TransformationType.CUSTOM || type === TransformationType.BRUSH_EDIT) ? customPrompt : undefined,
        maskBase64
      );
      
      // Increment usage count in context (persisted)
      if (!user.isPremium) {
        incrementUsage();
      }
      
      setResult({ imageUrl, type });
      setIsBrushMode(false); // Exit brush mode to show result
    } catch (err) {
      setError("Failed to transform image. Please try again later or use a different photo.");
      console.error(err);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleReset = () => {
    setSelectedImage(null);
    setResult(null);
    setError(null);
    setCustomPrompt("");
    setIsBrushMode(false);
  };
  
  const handleConfirmPayment = () => {
    upgradeToPremium();
    setShowPaymentModal(false);
  };

  const toggleBrushMode = () => {
    setIsBrushMode(!isBrushMode);
    setError(null);
    // If turning on brush mode, ensure we clear previous results to show the editor
    if (!isBrushMode) {
        setResult(null);
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 selection:bg-indigo-500/30">
      <PaymentModal 
        isOpen={showPaymentModal}
        onClose={() => setShowPaymentModal(false)}
        onConfirmPayment={handleConfirmPayment}
      />
      
      <LoginModal 
        isOpen={showLoginModal}
        onClose={() => setShowLoginModal(false)}
        onLogin={login}
      />

      {/* Header */}
      <header className="fixed top-0 left-0 right-0 z-40 bg-slate-900/80 backdrop-blur-md border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2" onClick={handleReset} style={{cursor: 'pointer'}}>
            <div className="bg-indigo-600 p-2 rounded-lg">
              <Sparkles size={20} className="text-white" />
            </div>
            <h1 className="text-xl font-bold bg-gradient-to-r from-indigo-400 to-cyan-400 bg-clip-text text-transparent hidden sm:block">
              Magic Editor
            </h1>
            <h1 className="text-xl font-bold bg-gradient-to-r from-indigo-400 to-cyan-400 bg-clip-text text-transparent sm:hidden">
              Magic
            </h1>
          </div>
          
          <div className="flex items-center gap-3">
            {/* User Info / Usage */}
            {user ? (
               <>
                 <div className={`flex items-center px-3 py-1.5 rounded-full border ${user.isPremium ? 'bg-amber-500/10 border-amber-500/30 text-amber-400' : 'bg-slate-800 border-slate-700 text-slate-400'}`}>
                   {user.isPremium ? (
                     <>
                       <Crown size={14} className="mr-1.5" fill="currentColor" />
                       <span className="text-xs font-semibold tracking-wide">PLUS</span>
                     </>
                   ) : (
                     <>
                       <Zap size={14} className={`mr-1.5 ${user.generationCount >= FREE_LIMIT ? 'text-red-400' : 'text-indigo-400'}`} fill="currentColor" />
                       <span className="text-xs font-medium">
                         {Math.max(0, FREE_LIMIT - user.generationCount)} left
                       </span>
                     </>
                   )}
                 </div>
                 <div className="h-6 w-px bg-slate-800 hidden sm:block"></div>
                 <div className="flex items-center gap-2 group relative">
                    <span className="text-sm font-medium text-slate-300 hidden sm:block">{user.email.split('@')[0]}</span>
                    <button onClick={logout} className="p-2 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-white transition-colors" title="Logout">
                      <LogOut size={18} />
                    </button>
                 </div>
               </>
            ) : (
               <Button variant="ghost" onClick={() => setShowLoginModal(true)} className="text-sm h-9 px-4">
                 Sign In
               </Button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="pt-24 pb-12 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        {!selectedImage ? (
          // Hero / Upload View
          <div className="flex flex-col items-center justify-center min-h-[70vh] gap-8 animate-fade-in-up">
            <div className="text-center max-w-2xl">
              {user?.isPremium && (
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-400 mb-6 animate-pulse">
                  <Crown size={14} fill="currentColor" />
                  <span className="text-xs font-bold tracking-wider uppercase">Premium Active</span>
                </div>
              )}
              <h2 className="text-4xl sm:text-5xl font-bold mb-6 tracking-tight">
                Edit photos with <span className="text-indigo-400">Magic</span> words.
              </h2>
              <p className="text-lg text-slate-400 mb-8 leading-relaxed">
                Upload a photo and use AI to change age, add objects, or completely transform the style. 
                {!user?.isPremium && " Try for free."}
              </p>
            </div>
            <ImageUploader onImageSelected={handleImageSelected} />
            
            {/* Features grid */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mt-12 w-full max-w-4xl opacity-70">
              {[
                { icon: <Baby className="text-cyan-400" />, title: "Age & Youth", desc: "Transform age instantly" },
                { icon: <Paintbrush className="text-red-400" />, title: "Magic Brush", desc: "Select and replace objects" },
                { icon: <History className="text-purple-400" />, title: "Fast API", desc: "Results in seconds" },
              ].map((feature, i) => (
                <div key={i} className="flex flex-col items-center text-center p-4 rounded-xl bg-slate-800/50 border border-slate-700/50">
                  <div className="mb-3 p-3 bg-slate-900 rounded-full shadow-inner">{feature.icon}</div>
                  <h3 className="font-semibold text-slate-200 mb-1">{feature.title}</h3>
                  <p className="text-sm text-slate-500">{feature.desc}</p>
                </div>
              ))}
            </div>
          </div>
        ) : (
          // Transformation View
          <div className="flex flex-col gap-8 animate-fade-in">
            {/* Control Panel */}
            <div className="w-full max-w-3xl mx-auto mb-4 flex flex-col gap-6">
               
               {/* Toggle Brush Mode */}
               <div className="flex justify-center">
                  <div className="bg-slate-800 p-1 rounded-xl flex items-center shadow-lg border border-slate-700">
                    <button
                      onClick={() => setIsBrushMode(false)}
                      className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${!isBrushMode ? 'bg-slate-700 text-white shadow-sm' : 'text-slate-400 hover:text-white'}`}
                    >
                      Filters & Effects
                    </button>
                    <button
                      onClick={toggleBrushMode}
                      className={`px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2 ${isBrushMode ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-400 hover:text-white'}`}
                    >
                      <Paintbrush size={14} />
                      Magic Brush
                    </button>
                  </div>
               </div>

               {!isBrushMode ? (
                 /* Standard Controls */
                 <div className="grid grid-cols-2 gap-4 animate-fade-in">
                  <Button
                    variant={result?.type === TransformationType.YOUNG ? "primary" : "secondary"}
                    onClick={() => handleTransformation(TransformationType.YOUNG)}
                    isLoading={isGenerating && result?.type !== TransformationType.YOUNG}
                    disabled={isGenerating}
                    className="h-14 sm:h-16 text-sm sm:text-lg relative overflow-hidden group"
                    icon={<Baby className={result?.type === TransformationType.YOUNG ? "text-white" : "text-cyan-400"} />}
                  >
                    <span className="relative z-10">Make Young</span>
                  </Button>

                  <Button
                    variant={result?.type === TransformationType.OLD ? "primary" : "secondary"}
                    onClick={() => handleTransformation(TransformationType.OLD)}
                    isLoading={isGenerating && result?.type !== TransformationType.OLD}
                    disabled={isGenerating}
                    className="h-14 sm:h-16 text-sm sm:text-lg relative overflow-hidden group"
                    icon={<History className={result?.type === TransformationType.OLD ? "text-white" : "text-purple-400"} />}
                  >
                    <span className="relative z-10">Make Old</span>
                  </Button>
                 </div>
               ) : (
                  /* Brush Controls */
                  <div className="bg-slate-800/50 p-4 rounded-xl border border-slate-700 animate-fade-in">
                    <div className="flex flex-wrap items-center gap-4 mb-2">
                        <span className="text-sm text-slate-400 font-medium whitespace-nowrap">Size</span>
                        <input 
                          type="range" 
                          min="5" 
                          max="50" 
                          value={brushSize}
                          onChange={(e) => setBrushSize(Number(e.target.value))}
                          className="flex-1 min-w-[100px] h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                        />
                        
                        {/* Undo / Redo Buttons */}
                        <div className="flex items-center gap-1 border-l border-slate-700 pl-4">
                           <button 
                             onClick={() => canvasRef.current?.undo()}
                             className="p-2 text-slate-400 hover:text-white hover:bg-slate-700 rounded-lg transition-colors"
                             title="Undo"
                           >
                             <Undo size={18} />
                           </button>
                           <button 
                             onClick={() => canvasRef.current?.redo()}
                             className="p-2 text-slate-400 hover:text-white hover:bg-slate-700 rounded-lg transition-colors"
                             title="Redo"
                           >
                             <Redo size={18} />
                           </button>
                        </div>

                        <button 
                          onClick={() => canvasRef.current?.clearCanvas()}
                          className="p-2 text-slate-400 hover:text-red-400 hover:bg-slate-700 rounded-lg transition-colors ml-auto"
                          title="Clear Mask"
                        >
                          <Eraser size={20} />
                        </button>
                    </div>
                    <p className="text-xs text-indigo-300 text-center">
                      Paint over the area to edit, then describe the change below.
                    </p>
                  </div>
               )}

               {/* Custom Prompt Input (Always Visible) */}
                <div className="flex flex-col sm:flex-row gap-3">
                  <input
                    type="text"
                    value={customPrompt}
                    onChange={(e) => setCustomPrompt(e.target.value)}
                    placeholder={isBrushMode ? "Describe change (e.g. 'Replace with a red hat')" : "Describe edit (e.g. 'Cyberpunk style')"}
                    className="flex-1 bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
                    onKeyDown={(e) => {
                       if (e.key === 'Enter' && customPrompt.trim()) {
                         handleTransformation(isBrushMode ? TransformationType.BRUSH_EDIT : TransformationType.CUSTOM);
                       }
                    }}
                  />
                  <Button
                      variant="primary"
                      onClick={() => handleTransformation(isBrushMode ? TransformationType.BRUSH_EDIT : TransformationType.CUSTOM)}
                      disabled={!customPrompt.trim() || isGenerating}
                      isLoading={isGenerating}
                      icon={<Wand2 size={20} className="text-indigo-200" />}
                      className="whitespace-nowrap min-w-[120px]"
                  >
                    {isBrushMode ? "Edit" : "Generate"}
                  </Button>
                </div>
            </div>

            {error && (
              <div className="max-w-2xl mx-auto w-full p-4 bg-red-500/10 border border-red-500/20 rounded-xl flex items-center justify-center gap-2 text-red-400">
                <span className="font-medium">Error:</span> {error}
              </div>
            )}

            {/* Display Area */}
            {isBrushMode && !result ? (
               // Canvas Editor View
               <div className="w-full max-w-3xl mx-auto pb-12">
                   <div className="relative aspect-[3/4] md:aspect-square w-full min-h-[50vh] rounded-2xl overflow-hidden bg-slate-800 border border-slate-700 shadow-2xl">
                      <CanvasEditor 
                        ref={canvasRef}
                        imageUrl={selectedImage.previewUrl}
                        brushSize={brushSize}
                        isActive={true}
                      />
                   </div>
               </div>
            ) : (
               // Result / Comparison View
               <ComparisonView 
                originalImage={selectedImage}
                result={result}
                isGenerating={isGenerating}
                onReset={handleReset}
              />
            )}
            
          </div>
        )}
      </main>
      
      {/* Footer */}
      <footer className="py-8 text-center text-slate-600 text-sm">
        <p>© {new Date().getFullYear()} Magic Editor. Built with Gemini 2.5 Flash.</p>
      </footer>
    </div>
  );
};

export default App;
