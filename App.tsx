
import React, { useState, useRef, useCallback, useEffect } from 'react';
import { FileProcessingState } from './types';
import { analyzeAudioFile } from './services/geminiService';
import AnalysisCard from './components/AnalysisCard';

const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50MB

const App: React.FC = () => {
  const [processingStates, setProcessingStates] = useState<FileProcessingState[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Function to process a specific file in the queue
  const processNextFile = useCallback(async (state: FileProcessingState) => {
    setProcessingStates(prev => 
      prev.map(s => s.id === state.id ? { ...s, status: 'processing', progress: 15 } : s)
    );

    try {
      // Analyze file using Gemini API
      const result = await analyzeAudioFile(state.file);
      
      setProcessingStates(prev => 
        prev.map(s => s.id === state.id ? { 
          ...s, 
          status: 'completed', 
          progress: 100, 
          result 
        } : s)
      );
    } catch (error: any) {
      console.error(`Error processing ${state.file.name}:`, error);
      setProcessingStates(prev => 
        prev.map(s => s.id === state.id ? { 
          ...s, 
          status: 'error', 
          error: error.message || 'An unknown error occurred during analysis.' 
        } : s)
      );
    }
  }, []);

  // Queue Manager: Monitors state and triggers next processing job
  useEffect(() => {
    const activeProcessing = processingStates.some(s => s.status === 'processing');
    if (!activeProcessing) {
      const nextInQueue = processingStates.find(s => s.status === 'queued');
      if (nextInQueue) {
        processNextFile(nextInQueue);
      }
    }
  }, [processingStates, processNextFile]);

  const handleFiles = useCallback((files: FileList | null) => {
    if (!files) return;

    const newFiles = Array.from(files);
    const newStates: FileProcessingState[] = newFiles.map(file => {
      const isTooLarge = file.size > MAX_FILE_SIZE;
      return {
        id: `${file.name}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        file,
        status: isTooLarge ? 'error' : 'queued',
        progress: 0,
        error: isTooLarge 
          ? `File size (${(file.size / (1024 * 1024)).toFixed(1)}MB) exceeds the 50MB limit. Please compress the file or upload a shorter segment.` 
          : undefined
      };
    });

    setProcessingStates(prev => [...prev, ...newStates]);
  }, []);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    handleFiles(e.target.files);
    if (e.target) e.target.value = '';
  };

  const triggerFileInput = () => {
    fileInputRef.current?.click();
  };

  const clearAll = () => {
    setProcessingStates([]);
  };

  const removeFromQueue = (id: string) => {
    setProcessingStates(prev => prev.filter(s => s.id !== id));
  };

  const activeJobs = processingStates.filter(s => s.status === 'queued' || s.status === 'processing');
  const completedJobs = processingStates.filter(s => s.status === 'completed');
  const errorJobs = processingStates.filter(s => s.status === 'error');

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Navigation */}
      <nav className="bg-white border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16 items-center">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-indigo-600 rounded-lg flex items-center justify-center shadow-lg shadow-indigo-100">
                <i className="fa-solid fa-headset text-white text-xl"></i>
              </div>
              <div>
                <h1 className="text-xl font-bold text-slate-900 tracking-tight">PX-CX Intel</h1>
                <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest leading-none mt-0.5">Queue Intelligence v2</p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              {processingStates.length > 0 && (
                <button 
                  onClick={clearAll}
                  className="text-sm font-semibold text-slate-500 hover:text-red-600 transition-colors px-3 py-2 rounded-md hover:bg-red-50"
                >
                  Clear All
                </button>
              )}
              <button 
                onClick={triggerFileInput}
                className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-indigo-700 transition-all flex items-center gap-2 shadow-md shadow-indigo-100 active:scale-95"
              >
                <i className="fa-solid fa-cloud-arrow-up"></i>
                Analyze Audio
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">
        {processingStates.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 text-center">
            <div className="w-24 h-24 bg-white text-indigo-400 rounded-full flex items-center justify-center mb-6 border-2 border-indigo-50 border-dashed shadow-sm">
              <i className="fa-solid fa-microphone-lines text-5xl animate-pulse"></i>
            </div>
            <h2 className="text-2xl font-bold text-slate-900 mb-2">Conversation Analysis Queue</h2>
            <p className="text-slate-500 max-w-lg mb-8">
              Drop one or multiple audio recordings here. Our system processes them sequentially to ensure the highest quality PX-CX deep analysis.
            </p>
            <div 
              onClick={triggerFileInput}
              className="group cursor-pointer p-12 border-2 border-dashed border-slate-300 rounded-2xl bg-white hover:border-indigo-400 hover:bg-indigo-50 transition-all flex flex-col items-center w-full max-w-md"
            >
              <i className="fa-solid fa-plus-circle text-4xl text-slate-300 group-hover:text-indigo-500 mb-4"></i>
              <span className="text-slate-700 font-semibold group-hover:text-indigo-600">Click to Select Audio Files</span>
              <div className="flex flex-col items-center gap-1 mt-2">
                <span className="text-slate-400 text-xs uppercase tracking-widest font-bold">Multiple uploads allowed</span>
                <span className="text-amber-600 text-[10px] font-bold uppercase tracking-widest bg-amber-50 px-2 py-0.5 rounded border border-amber-100">Max 50MB per file</span>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-10">
            {/* Queue Section */}
            {activeJobs.length > 0 && (
              <section>
                <div className="flex items-center justify-between mb-4 px-2">
                  <h3 className="text-sm font-bold text-slate-500 uppercase tracking-widest flex items-center gap-2">
                    <i className="fa-solid fa-spinner fa-spin text-indigo-500"></i>
                    Processing Queue ({activeJobs.length})
                  </h3>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {activeJobs.map((s) => (
                    <div key={s.id} className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm relative overflow-hidden group">
                      {s.status === 'processing' && (
                        <div className="absolute top-0 left-0 h-1 bg-indigo-500 w-full overflow-hidden">
                          <div className="h-full bg-indigo-300 animate-[progress_2s_infinite_linear]" style={{ width: '30%' }}></div>
                        </div>
                      )}
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-2 truncate pr-4">
                          <i className={`fa-solid ${s.status === 'processing' ? 'fa-compact-disc fa-spin text-indigo-500' : 'fa-clock text-slate-400'}`}></i>
                          <span className="text-sm font-semibold text-slate-700 truncate">{s.file.name}</span>
                        </div>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase tracking-tighter ${
                          s.status === 'processing' ? 'bg-indigo-100 text-indigo-700' : 'bg-slate-100 text-slate-500'
                        }`}>
                          {s.status}
                        </span>
                      </div>
                      <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                        <div 
                          className={`h-full transition-all duration-700 ${s.status === 'processing' ? 'bg-indigo-600' : 'bg-slate-200'}`}
                          style={{ width: `${s.status === 'processing' ? s.progress : 0}%` }}
                        ></div>
                      </div>
                      <button 
                        onClick={() => removeFromQueue(s.id)}
                        className="absolute top-2 right-2 p-1 text-slate-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
                        title="Remove from queue"
                      >
                        <i className="fa-solid fa-circle-xmark"></i>
                      </button>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Error Jobs */}
            {errorJobs.length > 0 && (
              <section className="space-y-4">
                <h3 className="text-sm font-bold text-red-500 uppercase tracking-widest px-2">Processing Errors</h3>
                {errorJobs.map((s) => (
                  <div key={s.id} className="bg-red-50 border border-red-100 p-4 rounded-xl flex items-start gap-4 shadow-sm">
                    <div className="w-10 h-10 bg-red-100 rounded-full flex items-center justify-center flex-shrink-0">
                      <i className="fa-solid fa-triangle-exclamation text-red-600 text-xl"></i>
                    </div>
                    <div className="flex-1">
                      <div className="flex justify-between items-start">
                        <h4 className="font-bold text-red-900 mb-1">{s.file.name}</h4>
                        <button onClick={() => removeFromQueue(s.id)} className="text-red-400 hover:text-red-600">
                          <i className="fa-solid fa-xmark"></i>
                        </button>
                      </div>
                      <p className="text-red-700 text-sm leading-relaxed">{s.error}</p>
                      {/* Only show retry if it's not a size limit error */}
                      {!s.error?.includes('exceeds the 50MB limit') && (
                        <button 
                          onClick={() => {
                            setProcessingStates(prev => prev.map(item => item.id === s.id ? { ...item, status: 'queued', error: undefined } : item));
                          }}
                          className="mt-3 text-xs font-bold bg-white px-3 py-1 rounded border border-red-200 text-red-800 hover:bg-red-100 transition-colors shadow-sm"
                        >
                          Retry Analysis
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </section>
            )}

            {/* Completed Results */}
            {completedJobs.length > 0 && (
              <section>
                <h3 className="text-sm font-bold text-slate-500 uppercase tracking-widest mb-6 px-2 flex items-center gap-2">
                  <i className="fa-solid fa-check-double text-green-500"></i>
                  Analysis Results ({completedJobs.length})
                </h3>
                <div className="space-y-8">
                  {completedJobs.slice().reverse().map((s) => (
                    <AnalysisCard key={s.id} result={s.result!} file={s.file} />
                  ))}
                </div>
              </section>
            )}
          </div>
        )}
      </main>

      <input 
        type="file" 
        ref={fileInputRef}
        onChange={handleInputChange}
        className="hidden"
        multiple
        accept="audio/*"
      />

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 py-8 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row justify-between items-center gap-6">
            <div className="text-slate-500 text-sm flex items-center gap-3">
              <div className="px-2 py-1 bg-indigo-50 text-indigo-600 text-[10px] font-black rounded uppercase border border-indigo-100">AI Enabled</div>
              Powered by Gemini 3 Multi-modal Analysis
            </div>
            <div className="text-slate-400 text-xs font-medium">
              PX-CX Insights Platform &copy; 2025 • Expert Analysis Ready
            </div>
          </div>
        </div>
      </footer>

      <style>{`
        @keyframes progress {
          from { transform: translateX(-100%); }
          to { transform: translateX(400%); }
        }
      `}</style>
    </div>
  );
};

export default App;
