
import React, { useState, useRef, useEffect } from 'react';
import { Camera, Download, Upload, RefreshCw, Heart, MessageCircle, Send, Bookmark, MoreHorizontal, Key, AlertCircle } from 'lucide-react';
import { transformFaceImage } from './services/geminiService';
import { AppState, TransformationResult } from './types';

// Defining AIStudio interface to avoid type conflicts with global declarations
interface AIStudio {
  hasSelectedApiKey: () => Promise<boolean>;
  openSelectKey: () => Promise<void>;
}

// Declaring global for TypeScript
declare global {
  interface Window {
    aistudio: AIStudio;
  }
}

const App: React.FC = () => {
  const [state, setState] = useState<AppState>(AppState.IDLE);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<TransformationResult | null>(null);
  const [hasKey, setHasKey] = useState<boolean>(true);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    checkApiKey();
  }, []);

  const checkApiKey = async () => {
    if (window.aistudio) {
      try {
        const selected = await window.aistudio.hasSelectedApiKey();
        setHasKey(selected || !!process.env.API_KEY);
      } catch (e) {
        setHasKey(!!process.env.API_KEY);
      }
    } else {
      setHasKey(!!process.env.API_KEY);
    }
  };

  const handleOpenKeyDialog = async () => {
    if (window.aistudio) {
      await window.aistudio.openSelectKey();
      // Assume success as per race condition guidelines
      setHasKey(true);
      setError(null);
    }
  };

  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = (error) => reject(error);
    });
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!hasKey && !process.env.API_KEY) {
      setError("API 키가 필요합니다. 먼저 키를 설정해 주세요.");
      return;
    }

    setState(AppState.PROCESSING);
    setError(null);

    try {
      const base64 = await fileToBase64(file);
      const resultImageUrl = await transformFaceImage(base64, file.type);
      
      setResult({
        originalUrl: base64,
        resultUrl: resultImageUrl,
        timestamp: Date.now()
      });
      setState(AppState.COMPLETED);
    } catch (err: any) {
      if (err.message === 'API_KEY_RESET_REQUIRED') {
        setHasKey(false);
        setError("API 키가 만료되었거나 올바르지 않습니다. 다시 설정해 주세요.");
      } else {
        setError(err.message || '이미지 변환 중 오류가 발생했습니다.');
      }
      setState(AppState.ERROR);
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const triggerUpload = () => {
    if (!hasKey && !process.env.API_KEY) {
      handleOpenKeyDialog();
      return;
    }
    fileInputRef.current?.click();
  };

  const reset = () => {
    setResult(null);
    setState(AppState.IDLE);
    setError(null);
  };

  const downloadImage = () => {
    if (!result) return;
    const link = document.createElement('a');
    link.href = result.resultUrl;
    link.download = `stylized-me-${result.timestamp}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="min-h-screen flex flex-col items-center pb-20 md:pb-0">
      {/* Header - Instagram Style */}
      <header className="sticky top-0 z-50 w-full bg-white border-b border-gray-200 h-16 flex items-center justify-center">
        <div className="max-w-screen-md w-full px-4 flex justify-between items-center">
          <h1 className="text-2xl font-bold tracking-tighter cursor-pointer select-none" onClick={reset}>
            FaceStylist
          </h1>
          <div className="flex gap-4 items-center">
            <button 
              onClick={handleOpenKeyDialog}
              className={`p-1.5 rounded-full transition-colors ${hasKey ? 'text-green-500 hover:bg-green-50' : 'text-gray-400 hover:bg-gray-100'}`}
              title="API 키 설정"
            >
              <Key className="w-5 h-5" />
            </button>
            <Heart className="w-6 h-6 text-gray-700 cursor-pointer hidden sm:block" />
            <Send className="w-6 h-6 text-gray-700 cursor-pointer" />
          </div>
        </div>
      </header>

      <main className="max-w-screen-md w-full flex flex-col gap-6 mt-4 p-4">
        {/* API Key Call to Action if missing */}
        {!hasKey && !process.env.API_KEY && (
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 flex items-start gap-3 mb-2 shadow-sm animate-pulse">
            <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="text-sm font-semibold text-amber-800">API 키가 설정되지 않았습니다</p>
              <p className="text-xs text-amber-700 mb-2">이미지 생성을 위해 API 키 설정이 필요합니다.</p>
              <button 
                onClick={handleOpenKeyDialog}
                className="text-xs font-bold text-amber-900 underline underline-offset-2"
              >
                지금 설정하기 (billing docs)
              </button>
            </div>
          </div>
        )}

        {state === AppState.IDLE && (
          <div className="bg-white border border-gray-200 rounded-lg p-10 flex flex-col items-center justify-center text-center gap-6 shadow-sm">
            <div className="w-20 h-20 bg-gradient-to-tr from-yellow-400 via-red-500 to-purple-600 rounded-full flex items-center justify-center p-1">
              <div className="bg-white w-full h-full rounded-full flex items-center justify-center">
                 <Camera className="w-10 h-10 text-gray-700" />
              </div>
            </div>
            <div className="space-y-2">
              <h2 className="text-xl font-bold">새로운 스타일로 변신해보세요</h2>
              <p className="text-gray-500 text-sm max-w-xs mx-auto">
                본인의 얼굴 사진을 업로드하면, 인공지능이 세련된 IT 스타트업 오피스 배경과 비즈니스 캐주얼 복장으로 바꿔드립니다.
              </p>
            </div>
            <button 
              onClick={triggerUpload}
              className="bg-[#0095f6] hover:bg-[#1877f2] text-white px-8 py-2.5 rounded-lg font-semibold transition-colors flex items-center gap-2 shadow-md active:scale-95 transition-transform"
            >
              <Upload className="w-4 h-4" />
              사진 업로드
            </button>
          </div>
        )}

        {(state === AppState.PROCESSING) && (
          <div className="bg-white border border-gray-200 rounded-lg p-12 flex flex-col items-center justify-center gap-6 shadow-sm">
            <div className="relative">
              <div className="w-16 h-16 border-4 border-[#0095f6] border-t-transparent rounded-full animate-spin"></div>
            </div>
            <div className="text-center">
              <p className="font-semibold text-lg">스타일링 중...</p>
              <p className="text-gray-400 text-sm">Nano Banana 모델이 이미지를 생성하고 있습니다.</p>
            </div>
          </div>
        )}

        {state === AppState.ERROR && (
          <div className="bg-white border border-red-200 rounded-lg p-8 flex flex-col items-center justify-center gap-4 shadow-sm">
            <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center">
              <AlertCircle className="w-6 h-6 text-red-500" />
            </div>
            <p className="text-red-600 font-medium text-center">{error}</p>
            <div className="flex gap-4">
              <button 
                onClick={reset}
                className="text-gray-500 font-semibold text-sm hover:underline"
              >
                취소
              </button>
              <button 
                onClick={handleOpenKeyDialog}
                className="text-[#0095f6] font-semibold text-sm hover:underline"
              >
                API 키 다시 설정
              </button>
            </div>
          </div>
        )}

        {state === AppState.COMPLETED && result && (
          <div className="bg-white border border-gray-200 rounded-lg shadow-sm overflow-hidden flex flex-col animate-in fade-in zoom-in duration-300">
            {/* Post Header */}
            <div className="p-3 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center overflow-hidden border border-gray-100">
                  <img src={result.originalUrl} alt="User" className="w-full h-full object-cover" />
                </div>
                <span className="font-semibold text-sm">Professional AI Transformation</span>
              </div>
              <MoreHorizontal className="w-5 h-5 text-gray-500" />
            </div>

            {/* Post Content - Result Image */}
            <div className="relative aspect-square bg-gray-50 flex items-center justify-center group">
              <img 
                src={result.resultUrl} 
                alt="Transformed Result" 
                className="max-w-full max-h-full object-contain"
              />
              
              <div className="absolute top-4 right-4 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                <button 
                  onClick={downloadImage}
                  className="bg-white/95 p-3 rounded-full shadow-lg hover:scale-110 transition-transform active:bg-gray-100"
                  title="결과 다운로드"
                >
                  <Download className="w-5 h-5 text-gray-800" />
                </button>
              </div>
            </div>

            {/* Post Actions */}
            <div className="p-4 space-y-3">
              <div className="flex justify-between items-center">
                <div className="flex gap-4">
                  <Heart className="w-6 h-6 text-red-500 fill-red-500" />
                  <MessageCircle className="w-6 h-6" />
                  <Send className="w-6 h-6" />
                </div>
                <Bookmark className="w-6 h-6" />
              </div>

              <div className="space-y-1">
                <p className="text-sm font-semibold">좋아요 1,234개</p>
                <div className="text-sm">
                  <span className="font-semibold mr-2">Nano Banana</span>
                  <span>세련된 IT 스타트업 사무실에서 비즈니스 캐주얼로 변신 성공! ✨</span>
                </div>
                <p className="text-xs text-gray-400 uppercase mt-2">방금 전</p>
              </div>
            </div>

            {/* Persistent CTA Button */}
            <div className="p-4 border-t border-gray-100 flex gap-2">
              <button 
                onClick={reset}
                className="flex-1 border border-gray-300 py-2.5 rounded-lg font-semibold text-sm hover:bg-gray-50 flex items-center justify-center gap-2 transition-colors"
              >
                <RefreshCw className="w-4 h-4" />
                다시 하기
              </button>
              <button 
                onClick={downloadImage}
                className="flex-1 bg-[#0095f6] text-white py-2.5 rounded-lg font-semibold text-sm hover:bg-[#1877f2] flex items-center justify-center gap-2 shadow-sm transition-colors"
              >
                <Download className="w-4 h-4" />
                결과 다운로드
              </button>
            </div>
          </div>
        )}

        <input 
          type="file" 
          ref={fileInputRef} 
          className="hidden" 
          accept="image/*" 
          onChange={handleFileUpload}
        />
      </main>

      {/* Footer Navigation (Mobile Style) */}
      <nav className="fixed bottom-0 w-full h-14 bg-white border-t border-gray-200 flex items-center justify-around md:hidden">
        <button onClick={reset}><div className="w-6 h-6 bg-black rounded"></div></button>
        <button><MoreHorizontal className="w-6 h-6 text-gray-400" /></button>
        <button onClick={triggerUpload} className="p-1 border-2 border-black rounded-lg"><Upload className="w-5 h-5" /></button>
        <button><Heart className="w-6 h-6 text-gray-400" /></button>
        <button className="w-6 h-6 rounded-full bg-gray-200 overflow-hidden">
          <img src="https://picsum.photos/100" alt="profile" className="w-full h-full object-cover" />
        </button>
      </nav>
    </div>
  );
};

export default App;
