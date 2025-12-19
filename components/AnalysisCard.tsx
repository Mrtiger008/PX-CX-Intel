
import React, { useState, useMemo, useEffect } from 'react';
import { AnalysisResult } from '../types';

interface AnalysisCardProps {
  result: AnalysisResult;
  file: File;
}

const AnalysisCard: React.FC<AnalysisCardProps> = ({ result, file }) => {
  const [activeTab, setActiveTab] = useState<'summary' | 'transcript' | 'translation' | 'insights'>('summary');
  
  // Create an object URL for the audio file
  const audioUrl = useMemo(() => URL.createObjectURL(file), [file]);

  // Clean up object URL when component unmounts
  useEffect(() => {
    return () => URL.revokeObjectURL(audioUrl);
  }, [audioUrl]);

  const getSentimentColor = (sentiment: string) => {
    switch (sentiment) {
      case 'positive': return 'bg-green-100 text-green-800 border-green-200';
      case 'negative': return 'bg-red-100 text-red-800 border-red-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getSentimentIcon = (sentiment: string) => {
    switch (sentiment) {
      case 'positive': return <i className="fa-solid fa-circle-check"></i>;
      case 'negative': return <i className="fa-solid fa-circle-exclamation"></i>;
      default: return <i className="fa-solid fa-circle-info"></i>;
    }
  };

  // Helper to format transcript text by bolding labels
  const renderFormattedText = (text: string, isDark = false) => {
    return text.split('\n').map((line, i) => {
      const parts = line.split(/^((?:PX|CX|Speaker \d+):)/i);
      if (parts.length > 1) {
        return (
          <div key={i} className="mb-3 last:mb-0">
            <span className={`font-bold ${
              parts[1].toUpperCase().includes('PX:') 
                ? 'text-indigo-400' 
                : parts[1].toUpperCase().includes('CX:') 
                  ? 'text-amber-400' 
                  : isDark ? 'text-slate-400' : 'text-slate-500'
            }`}>
              {parts[1]}
            </span>
            <span>{parts.slice(2).join('')}</span>
          </div>
        );
      }
      return <div key={i} className="mb-2">{line}</div>;
    });
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden mb-8">
      {/* Header */}
      <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <i className="fa-solid fa-file-audio text-indigo-600 text-xl"></i>
            <h3 className="text-lg font-bold text-slate-800">{result.fileName}</h3>
          </div>
          <div className="flex flex-wrap gap-2 mt-2">
            {result.detectedLanguages.map((lang, idx) => (
              <span key={idx} className="px-2 py-0.5 bg-indigo-50 text-indigo-700 text-xs font-medium rounded-full border border-indigo-100">
                {lang}
              </span>
            ))}
          </div>
        </div>
        <div className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border font-semibold text-sm capitalize ${getSentimentColor(result.insights.sentiment)}`}>
          {getSentimentIcon(result.insights.sentiment)}
          {result.insights.sentiment} Sentiment
        </div>
      </div>

      {/* Persistent Audio Player Section */}
      <div className="bg-slate-50 px-6 py-4 border-b border-slate-200 flex flex-col sm:flex-row items-center gap-4 sticky top-16 z-40 shadow-sm backdrop-blur-sm bg-opacity-90">
        <div className="flex items-center gap-3 min-w-max">
          <div className="w-10 h-10 bg-indigo-100 rounded-full flex items-center justify-center text-indigo-600">
            <i className="fa-solid fa-play"></i>
          </div>
          <div className="text-xs font-bold text-slate-500 uppercase tracking-widest">Original Recording</div>
        </div>
        <audio controls src={audioUrl} className="w-full h-10 rounded-lg outline-none">
          Your browser does not support the audio element.
        </audio>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-200 overflow-x-auto bg-white">
        {(['summary', 'transcript', 'translation', 'insights'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-6 py-3 text-sm font-medium transition-colors whitespace-nowrap border-b-2 ${
              activeTab === tab
                ? 'border-indigo-600 text-indigo-600 bg-white'
                : 'border-transparent text-slate-500 hover:text-slate-700 hover:bg-slate-50'
            }`}
          >
            {tab.charAt(0).toUpperCase() + tab.slice(1)}
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="p-6">
        {activeTab === 'summary' && (
          <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
            <section>
              <h4 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-2">Objective of the Call</h4>
              <p className="text-slate-600 leading-relaxed">{result.summary.objective}</p>
            </section>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <section>
                <h4 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-3 flex items-center gap-2">
                  <i className="fa-solid fa-list-ul text-indigo-500"></i> Key Discussion Points
                </h4>
                <ul className="space-y-2">
                  {result.summary.keyDiscussionPoints.map((point, i) => (
                    <li key={i} className="flex gap-3 text-slate-600 text-sm">
                      <span className="w-1.5 h-1.5 bg-indigo-400 rounded-full mt-1.5 flex-shrink-0"></span>
                      {point}
                    </li>
                  ))}
                </ul>
              </section>

              <section>
                <h4 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-3 flex items-center gap-2">
                  <i className="fa-solid fa-triangle-exclamation text-amber-500"></i> Customer Pain Points
                </h4>
                <ul className="space-y-2">
                  {result.summary.customerPainPoints.map((point, i) => (
                    <li key={i} className="flex gap-3 text-slate-600 text-sm">
                      <span className="w-1.5 h-1.5 bg-amber-400 rounded-full mt-1.5 flex-shrink-0"></span>
                      {point}
                    </li>
                  ))}
                </ul>
              </section>
            </div>

            <section className="bg-slate-50 p-4 rounded-lg border border-slate-100 shadow-inner">
              <h4 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-3">Final Outcome & Next Steps</h4>
              <p className="text-slate-600 text-sm mb-4 italic">"{result.summary.finalOutcome}"</p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {result.summary.nextSteps.map((step, i) => (
                  <div key={i} className="flex items-center gap-3 bg-white p-3 rounded border border-slate-200 text-sm text-slate-700 shadow-sm transition-transform hover:translate-x-1">
                    <i className="fa-solid fa-arrow-right text-indigo-500"></i>
                    {step}
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}

        {activeTab === 'transcript' && (
          <div className="animate-in fade-in slide-in-from-bottom-2 duration-300">
            <div className="flex items-center justify-between mb-4">
              <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-4">
                <span>Original Audio Verbatim</span>
                <span className="flex items-center gap-3 normal-case font-medium">
                  <span className="flex items-center gap-1"><span className="w-2 h-2 bg-indigo-400 rounded-full"></span> PX (Expert)</span>
                  <span className="flex items-center gap-1"><span className="w-2 h-2 bg-amber-400 rounded-full"></span> CX (Customer)</span>
                </span>
              </h4>
              <span className="text-[10px] bg-slate-100 text-slate-500 px-2 py-0.5 rounded font-mono">ROLE DIARIZATION</span>
            </div>
            <div className="bg-slate-900 rounded-lg p-6 text-slate-300 font-mono text-sm max-h-[600px] overflow-y-auto whitespace-pre-wrap leading-relaxed shadow-inner border border-slate-800 scrollbar-thin scrollbar-thumb-slate-700">
              {renderFormattedText(result.originalTranscript, true)}
            </div>
          </div>
        )}

        {activeTab === 'translation' && (
          <div className="animate-in fade-in slide-in-from-bottom-2 duration-300">
             <div className="flex items-center justify-between mb-4">
              <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-4">
                <span>English Business Translation</span>
                <span className="flex items-center gap-3 normal-case font-medium">
                  <span className="flex items-center gap-1"><span className="w-2 h-2 bg-indigo-500 rounded-full"></span> PX</span>
                  <span className="flex items-center gap-1"><span className="w-2 h-2 bg-amber-500 rounded-full"></span> CX</span>
                </span>
              </h4>
            </div>
            <div className="bg-white rounded-lg p-6 text-slate-800 text-sm max-h-[600px] overflow-y-auto whitespace-pre-wrap leading-relaxed border border-slate-200 shadow-sm scrollbar-thin scrollbar-thumb-slate-200">
              {renderFormattedText(result.englishTranslation)}
            </div>
          </div>
        )}

        {activeTab === 'insights' && (
          <div className="space-y-8 animate-in fade-in slide-in-from-bottom-2 duration-300">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="p-4 border border-slate-200 rounded-xl bg-white shadow-sm transition-all hover:shadow-md">
                <h5 className="font-bold text-slate-900 flex items-center gap-2 mb-4">
                  <i className="fa-solid fa-shield-virus text-red-500"></i> Risks Identified
                </h5>
                <ul className="space-y-3">
                  {result.insights.risks.map((risk, i) => (
                    <li key={i} className="text-sm text-slate-600 bg-red-50 p-2 rounded border-l-4 border-red-500 shadow-sm">{risk}</li>
                  ))}
                </ul>
              </div>

              <div className="p-4 border border-slate-200 rounded-xl bg-white shadow-sm transition-all hover:shadow-md">
                <h5 className="font-bold text-slate-900 flex items-center gap-2 mb-4">
                  <i className="fa-solid fa-layer-group text-indigo-500"></i> Common Themes
                </h5>
                <ul className="space-y-3">
                  {result.insights.themes.map((theme, i) => (
                    <li key={i} className="text-sm text-slate-600 bg-indigo-50 p-2 rounded border-l-4 border-indigo-500 shadow-sm">{theme}</li>
                  ))}
                </ul>
              </div>

              <div className="p-4 border border-slate-200 rounded-xl bg-white shadow-sm transition-all hover:shadow-md">
                <h5 className="font-bold text-slate-900 flex items-center gap-2 mb-4">
                  <i className="fa-solid fa-lightbulb text-amber-500"></i> Opportunities
                </h5>
                <ul className="space-y-3">
                  {result.insights.opportunities.map((opp, i) => (
                    <li key={i} className="text-sm text-slate-600 bg-amber-50 p-2 rounded border-l-4 border-amber-500 shadow-sm">{opp}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AnalysisCard;
