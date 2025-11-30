import React, { useState, useEffect } from 'react';
import { X, CheckCircle, Crown, ShieldCheck, Zap, ArrowLeft, Loader2, CreditCard } from 'lucide-react';
import { Button } from './Button';

interface PaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirmPayment: () => void;
}

export const PaymentModal: React.FC<PaymentModalProps> = ({
  isOpen,
  onClose,
  onConfirmPayment
}) => {
  const [step, setStep] = useState<'qr' | 'verify'>('qr');
  const [transactionId, setTransactionId] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);
  const [error, setError] = useState('');

  // Reset state when modal opens
  useEffect(() => {
    if (isOpen) {
      setStep('qr');
      setTransactionId('');
      setIsVerifying(false);
      setError('');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleVerify = () => {
    setError('');

    // Basic validation for Transaction ID
    if (!transactionId || transactionId.trim().length < 10) {
      setError('Please enter a valid 12-digit UPI Transaction ID / UTR.');
      return;
    }

    setIsVerifying(true);

    // Simulate API verification delay
    setTimeout(() => {
      // In a real app, here we would send the transactionId to the backend
      setIsVerifying(false);
      onConfirmPayment();
    }, 2500); // 2.5 seconds delay
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/90 backdrop-blur-sm transition-opacity duration-300">
      <div className="bg-slate-800 border border-indigo-500/30 rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden relative transform transition-all scale-100">
        
        {/* Close Button */}
        <button 
          onClick={onClose}
          className="absolute top-4 right-4 text-white/50 hover:text-white z-10 transition-colors"
          disabled={isVerifying}
        >
          <X size={24} />
        </button>

        {/* Header Section */}
        <div className="bg-gradient-to-br from-indigo-900 via-purple-900 to-slate-900 p-8 text-center relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-full bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-10"></div>
            
            <div className="relative z-10">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/20 border border-amber-500/40 text-amber-300 mb-4">
                  <Crown size={14} fill="currentColor" />
                  <span className="text-xs font-bold tracking-wider uppercase">Premium Plus</span>
                </div>
                <h2 className="text-3xl font-bold text-white mb-2 tracking-tight">Unlimited Access</h2>
                <div className="flex justify-center items-baseline gap-1 mt-2">
                  <span className="text-lg text-slate-300">Only</span>
                  <span className="text-4xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-amber-300 to-yellow-500">₹99</span>
                  <span className="text-slate-400 font-medium line-through ml-2">₹499</span>
                </div>
            </div>
        </div>

        {/* Content Section */}
        <div className="p-6 sm:p-8 bg-slate-800">
            
            {step === 'qr' ? (
              // STEP 1: QR CODE VIEW
              <div className="flex flex-col md:flex-row gap-8">
                {/* Left Side: Benefits */}
                <div className="flex-1 space-y-4">
                  <h3 className="font-semibold text-slate-200">Plan Benefits:</h3>
                  <ul className="space-y-3">
                    <li className="flex items-center gap-3 text-sm text-slate-300">
                      <div className="bg-green-500/20 p-1 rounded-full text-green-400"><CheckCircle size={14} /></div>
                      Unlimited Generations
                    </li>
                    <li className="flex items-center gap-3 text-sm text-slate-300">
                      <div className="bg-green-500/20 p-1 rounded-full text-green-400"><CheckCircle size={14} /></div>
                      High Priority Processing
                    </li>
                    <li className="flex items-center gap-3 text-sm text-slate-300">
                      <div className="bg-green-500/20 p-1 rounded-full text-green-400"><CheckCircle size={14} /></div>
                      Commercial Usage Rights
                    </li>
                  </ul>
                </div>

                {/* Right Side: QR Code */}
                <div className="flex-1 flex flex-col items-center">
                  <div className="bg-white p-3 rounded-xl shadow-lg w-full max-w-[200px]">
                      <div className="bg-white border-2 border-slate-100 rounded-lg overflow-hidden">
                          <img 
                              src="https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=upi%3A%2F%2Fpay%3Fpa%3D7498596813%40fam%26pn%3DPrathamesh%2520Madhavrao%2520Dhavle%26am%3D99%26cu%3DINR"
                              alt="UPI Payment QR Code"
                              className="w-full h-auto object-contain"
                          />
                      </div>
                  </div>
                  <p className="text-xs text-center text-slate-500 mt-2 mb-4">Scan with GooglePay, PhonePe, Paytm</p>
                  
                  <Button 
                      variant="primary" 
                      onClick={() => setStep('verify')}
                      className="w-full bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-500 hover:to-indigo-600"
                  >
                      I've Made the Payment
                  </Button>
                </div>
              </div>
            ) : (
              // STEP 2: VERIFICATION INPUT VIEW
              <div className="max-w-md mx-auto animate-fade-in">
                <button 
                  onClick={() => setStep('qr')}
                  className="flex items-center text-sm text-slate-400 hover:text-white mb-6 transition-colors"
                  disabled={isVerifying}
                >
                  <ArrowLeft size={16} className="mr-1" /> Back to QR Code
                </button>

                <div className="text-center mb-6">
                  <div className="w-12 h-12 bg-indigo-500/20 rounded-full flex items-center justify-center mx-auto mb-3 text-indigo-400">
                    <CreditCard size={24} />
                  </div>
                  <h3 className="text-xl font-bold text-white">Payment Verification</h3>
                  <p className="text-sm text-slate-400 mt-1">
                    Please enter the UPI Transaction ID / UTR number from your payment app to activate your plan.
                  </p>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-1.5">Transaction ID / UTR</label>
                    <input
                      type="text"
                      value={transactionId}
                      onChange={(e) => {
                        setTransactionId(e.target.value);
                        setError('');
                      }}
                      disabled={isVerifying}
                      className="block w-full px-4 py-3 border border-slate-700 rounded-xl bg-slate-900/50 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-colors"
                      placeholder="e.g. 329012345678"
                    />
                    {error && <p className="mt-2 text-sm text-red-400">{error}</p>}
                  </div>

                  <Button 
                    variant="primary" 
                    onClick={handleVerify}
                    className="w-full bg-gradient-to-r from-amber-500 to-yellow-600 hover:from-amber-400 hover:to-yellow-500 text-slate-900 font-bold"
                    disabled={isVerifying}
                    isLoading={isVerifying}
                    icon={!isVerifying ? <Zap size={18} fill="currentColor" /> : undefined}
                  >
                    {isVerifying ? 'Verifying Payment...' : 'Activate Premium'}
                  </Button>

                  <p className="text-xs text-center text-slate-500">
                    Verification usually takes a few seconds. Do not close this window.
                  </p>
                </div>
              </div>
            )}

        </div>
        
        <div className="px-8 pb-6 text-center">
           <div className="flex items-center justify-center gap-2 text-xs text-slate-500">
             <ShieldCheck size={14} />
             Secure Payment • Instant Activation
           </div>
        </div>
      </div>
    </div>
  );
};
