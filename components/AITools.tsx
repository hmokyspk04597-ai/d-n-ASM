import React, { useState, useRef } from 'react';
import { processUniversalFile, translateDocument } from '../services/geminiService';

const AITools: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'analysis' | 'translator' | 'suno'>('analysis');
  
  // Analysis State
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [prompt, setPrompt] = useState('');
  const [result, setResult] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Translator State
  const [translatorFile, setTranslatorFile] = useState<File | null>(null);
  const [targetLang, setTargetLang] = useState('Tiếng Việt');
  const [translatedText, setTranslatedText] = useState('');
  const [isTranslating, setIsTranslating] = useState(false);
  const translatorInputRef = useRef<HTMLInputElement>(null);

  // --- Handlers ---
  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      // Only create object URL for previewable types to avoid errors
      if (file.type.startsWith('image/') || file.type.startsWith('video/') || file.type.startsWith('audio/')) {
          setPreviewUrl(URL.createObjectURL(file));
      } else {
          setPreviewUrl(null);
      }
      setResult(''); 
    }
  };

  const handleTranslatorFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setTranslatorFile(file);
      setTranslatedText('');
    }
  };

  const handleProcess = async () => {
    if (!selectedFile || !prompt.trim()) return;
    setIsLoading(true);
    setResult('');
    
    try {
      const aiResponse = await processUniversalFile(selectedFile, prompt);
      setResult(aiResponse);
    } catch (error: any) {
      setResult(`LỖI: ${error.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  const handleTranslate = async () => {
      if (!translatorFile || !targetLang.trim()) return;
      setIsTranslating(true);
      setTranslatedText('');

      try {
          const result = await translateDocument(translatorFile, targetLang);
          setTranslatedText(result);
      } catch (e: any) {
          setTranslatedText(`LỖI: ${e.message}`);
      } finally {
          setIsTranslating(false);
      }
  };

  const downloadTranslation = () => {
      if (!translatedText) return;
      const blob = new Blob([translatedText], { type: 'text/plain' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `translated_${translatorFile?.name || 'doc'}.txt`;
      a.click();
      URL.revokeObjectURL(url);
  };

  return (
    <div className="w-full max-w-6xl mx-auto p-4 space-y-6">
      
      {/* Header */}
      <div className="bg-gradient-to-r from-teal-900 to-slate-900 p-8 rounded-2xl border border-teal-500/30 shadow-2xl relative overflow-hidden">
        <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-10"></div>
        <h1 className="text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-teal-400 to-cyan-300 relative z-10 mb-2">
          AI STUDIO ĐA NĂNG
        </h1>
        <p className="text-slate-300 relative z-10 text-lg">
          Trung tâm xử lý đa phương tiện: Phân tích thông minh & Dịch thuật mọi định dạng.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex justify-center mb-6 overflow-x-auto">
          <div className="bg-slate-800 p-1 rounded-xl flex shadow-lg border border-slate-700 whitespace-nowrap gap-1">
              <button
                onClick={() => setActiveTab('analysis')}
                className={`px-6 py-3 rounded-lg font-bold transition-all flex items-center gap-2 ${activeTab === 'analysis' ? 'bg-teal-600 text-white shadow' : 'text-slate-400 hover:text-white'}`}
              >
                 <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" /></svg>
                 Trợ Lý Đa Năng
              </button>
              <button
                onClick={() => setActiveTab('translator')}
                className={`px-6 py-3 rounded-lg font-bold transition-all flex items-center gap-2 ${activeTab === 'translator' ? 'bg-purple-600 text-white shadow' : 'text-slate-400 hover:text-white'}`}
              >
                 <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 5h12M9 3v2m1.048 9.5A18.022 18.022 0 016.412 9m6.088 9h7M11 21l5-10 5 10M12.751 5C11.783 10.77 8.07 15.61 3 18.129" /></svg>
                 Dịch Thuật Pro
              </button>
              <button
                onClick={() => setActiveTab('suno')}
                className={`px-6 py-3 rounded-lg font-bold transition-all flex items-center gap-2 ${activeTab === 'suno' ? 'bg-orange-600 text-white shadow' : 'text-slate-400 hover:text-white'}`}
              >
                 <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 10l12-3" /></svg>
                 Tạo Nhạc (Suno)
              </button>
          </div>
      </div>

      {/* --- TAB 1: UNIVERSAL ANALYSIS --- */}
      {activeTab === 'analysis' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 animate-fade-in">
            {/* Left Column: Input & Upload */}
            <div className="space-y-6">
            <div 
                onClick={() => fileInputRef.current?.click()}
                className={`border-3 border-dashed rounded-2xl p-8 text-center cursor-pointer transition-all group
                ${selectedFile ? 'border-teal-500 bg-teal-900/10' : 'border-slate-600 hover:border-teal-400 hover:bg-slate-800'}
                `}
            >
                <input 
                type="file" 
                ref={fileInputRef}
                onChange={handleFileChange} 
                accept="*/*"
                className="hidden" 
                />
                
                {!selectedFile ? (
                <div className="flex flex-col items-center gap-4">
                    <div className="w-16 h-16 bg-slate-700 rounded-full flex items-center justify-center group-hover:bg-teal-600 transition-colors">
                    <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"></path></svg>
                    </div>
                    <div>
                    <h3 className="text-lg font-bold text-white">Tải tập tin phân tích</h3>
                    <p className="text-sm text-slate-400">Hỗ trợ mọi định dạng (Ảnh, Video, Âm thanh, Tài liệu, Code, Zip...)</p>
                    </div>
                </div>
                ) : (
                <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-teal-600 rounded-lg flex items-center justify-center flex-shrink-0">
                        <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                    </div>
                    <div className="text-left overflow-hidden">
                        <p className="text-white font-medium truncate">{selectedFile.name}</p>
                        <p className="text-xs text-teal-400 font-mono">{(selectedFile.size / 1024 / 1024).toFixed(2)} MB</p>
                    </div>
                    <button 
                        onClick={(e) => { e.stopPropagation(); setSelectedFile(null); setPreviewUrl(null); }}
                        className="ml-auto p-2 hover:bg-slate-700 rounded-full text-slate-400 hover:text-red-400"
                    >
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
                    </button>
                </div>
                )}
            </div>

            <div className="bg-slate-800 p-6 rounded-2xl border border-slate-700">
                <label className="block text-sm font-bold text-slate-300 mb-2 uppercase tracking-wide">Yêu cầu của bạn (Prompt)</label>
                <textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Ví dụ: Phân tích hợp âm bài này, Dịch lời bài hát sang tiếng Anh, Tóm tắt nội dung video, Giải thích đoạn code này..."
                className="w-full bg-slate-900 border border-slate-600 rounded-xl p-4 text-white focus:ring-2 focus:ring-teal-500 outline-none min-h-[120px] resize-none"
                ></textarea>
                
                <button
                onClick={handleProcess}
                disabled={!selectedFile || !prompt || isLoading}
                className={`w-full mt-6 py-4 rounded-xl font-bold text-lg shadow-lg flex items-center justify-center gap-2 transition-all
                    ${!selectedFile || !prompt ? 'bg-slate-700 text-slate-500 cursor-not-allowed' : 'bg-gradient-to-r from-teal-600 to-cyan-600 hover:from-teal-500 hover:to-cyan-500 text-white transform hover:-translate-y-1'}
                `}
                >
                {isLoading ? (
                    <>
                    <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                    Đang Xử Lý...
                    </>
                ) : (
                    '🚀 Thực Hiện'
                )}
                </button>
            </div>
            </div>

            {/* Right Column: Result */}
            <div className="space-y-6">
                <div className="bg-black rounded-2xl overflow-hidden border border-slate-700 shadow-lg min-h-[200px] flex items-center justify-center relative">
                    {!previewUrl && !selectedFile ? (
                    <div className="text-slate-600 flex flex-col items-center">
                        <svg className="w-12 h-12 mb-2 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"></path></svg>
                        <span>Preview sẽ hiển thị tại đây</span>
                    </div>
                    ) : previewUrl ? (
                    <>
                        {selectedFile?.type.startsWith('image/') && <img src={previewUrl} alt="Preview" className="max-w-full max-h-[400px] object-contain" />}
                        {selectedFile?.type.startsWith('audio/') && (
                            <div className="w-full p-8 flex flex-col items-center">
                            <div className="w-32 h-32 bg-slate-800 rounded-full flex items-center justify-center mb-4 animate-pulse">
                                <svg className="w-16 h-16 text-teal-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 10l12-3" /></svg>
                            </div>
                            <audio src={previewUrl} controls className="w-full" />
                            </div>
                        )}
                        {selectedFile?.type.startsWith('video/') && <video src={previewUrl} controls className="w-full max-h-[400px]" />}
                    </>
                    ) : (
                        <div className="flex flex-col items-center justify-center p-8 text-center">
                            <svg className="w-16 h-16 text-slate-600 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                            <p className="text-white font-bold">{selectedFile?.name}</p>
                            <p className="text-slate-500 text-sm mt-1">File này không hỗ trợ xem trước, nhưng AI vẫn có thể xử lý.</p>
                        </div>
                    )}
                </div>

                <div className="bg-slate-800 rounded-2xl border border-slate-700 p-6 min-h-[300px] shadow-lg flex flex-col">
                    <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2 border-b border-slate-700 pb-2">
                        <span className="text-2xl">💡</span> Kết Quả Phân Tích
                    </h3>
                    
                    {isLoading ? (
                    <div className="flex-1 flex flex-col items-center justify-center text-slate-400 space-y-4">
                        <div className="flex gap-2">
                            <span className="w-3 h-3 bg-teal-500 rounded-full animate-bounce"></span>
                            <span className="w-3 h-3 bg-teal-500 rounded-full animate-bounce delay-100"></span>
                            <span className="w-3 h-3 bg-teal-500 rounded-full animate-bounce delay-200"></span>
                        </div>
                        <p className="animate-pulse">AI đang suy nghĩ và phân tích dữ liệu...</p>
                    </div>
                    ) : result ? (
                        <div className="prose prose-invert max-w-none text-slate-200 whitespace-pre-wrap leading-relaxed">
                        {result}
                        </div>
                    ) : (
                    <div className="flex-1 flex items-center justify-center text-slate-500 italic">
                        Chưa có kết quả. Hãy upload file và gửi yêu cầu.
                    </div>
                    )}
                </div>
            </div>
        </div>
      )}

      {/* --- TAB 2: DOCUMENT TRANSLATOR --- */}
      {activeTab === 'translator' && (
          <div className="animate-fade-in space-y-8">
              <div className="text-center">
                  <h2 className="text-2xl font-bold text-white mb-2">Dịch Thuật Tài Liệu Đa Ngôn Ngữ</h2>
                  <p className="text-slate-400 max-w-2xl mx-auto">Upload bất kỳ định dạng file nào (Word, PDF, Text, Code...) và để AI dịch sang bất kỳ ngôn ngữ nào.</p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                  {/* UPLOAD */}
                  <div className="space-y-6">
                      <div 
                          onClick={() => translatorInputRef.current?.click()}
                          className={`border-3 border-dashed rounded-2xl p-8 text-center cursor-pointer transition-all group min-h-[300px] flex flex-col items-center justify-center
                          ${translatorFile ? 'border-purple-500 bg-purple-900/10' : 'border-slate-600 hover:border-purple-500 hover:bg-slate-800'}
                          `}
                      >
                          <input 
                            type="file" 
                            ref={translatorInputRef}
                            onChange={handleTranslatorFileChange} 
                            accept="*/*"
                            className="hidden" 
                          />
                          {!translatorFile ? (
                              <>
                                <div className="w-16 h-16 bg-slate-700 rounded-full flex items-center justify-center group-hover:bg-purple-600 transition-colors mb-4">
                                  <svg className="w-8 h-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                                </div>
                                <h3 className="text-lg font-bold text-white">Chọn Tài Liệu</h3>
                                <p className="text-slate-400 mt-1">Hỗ trợ mọi định dạng tài liệu</p>
                              </>
                          ) : (
                              <div className="flex flex-col items-center">
                                  <div className="w-16 h-16 bg-purple-600 rounded-xl flex items-center justify-center mb-2 shadow-lg">
                                     <span className="text-white font-bold text-xl">FILE</span>
                                  </div>
                                  <p className="text-white font-medium">{translatorFile.name}</p>
                                  <p className="text-purple-300 text-sm mb-4">{(translatorFile.size / 1024).toFixed(1)} KB</p>
                                  <button onClick={(e) => {e.stopPropagation(); setTranslatorFile(null); setTranslatedText('')}} className="text-xs text-red-400 hover:text-red-300 underline">Xóa file</button>
                              </div>
                          )}
                      </div>

                      <div className="bg-slate-800 p-6 rounded-2xl border border-slate-700">
                          <label className="block text-sm font-bold text-slate-300 mb-2">Dịch sang ngôn ngữ:</label>
                          <input 
                            type="text" 
                            value={targetLang}
                            onChange={(e) => setTargetLang(e.target.value)}
                            placeholder="Ví dụ: Tiếng Anh, Tiếng Nhật, Tiếng Pháp, Tiếng Thái..."
                            className="w-full bg-slate-900 border border-slate-600 rounded-lg px-4 py-3 text-white focus:ring-2 focus:ring-purple-500 outline-none"
                          />
                          
                          <button
                              onClick={handleTranslate}
                              disabled={!translatorFile || !targetLang || isTranslating}
                              className={`w-full mt-4 py-4 rounded-xl font-bold text-lg shadow-lg transition-all
                                  ${!translatorFile || !targetLang ? 'bg-slate-700 text-slate-500 cursor-not-allowed' : 'bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white transform hover:-translate-y-1'}
                              `}
                          >
                              {isTranslating ? 'Đang Dịch...' : '🌍 Dịch Ngay'}
                          </button>
                      </div>
                  </div>

                  {/* RESULT */}
                  <div className="bg-slate-800 rounded-2xl border border-slate-700 p-6 min-h-[500px] flex flex-col shadow-xl">
                      <div className="flex justify-between items-center border-b border-slate-700 pb-4 mb-4">
                          <h3 className="text-xl font-bold text-white">Bản Dịch</h3>
                          {translatedText && !translatedText.startsWith("LỖI:") && (
                              <button 
                                onClick={downloadTranslation}
                                className="px-3 py-1 bg-green-600 hover:bg-green-500 text-white text-xs font-bold rounded flex items-center gap-1"
                              >
                                  <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                                  Lưu .TXT
                              </button>
                          )}
                      </div>
                      
                      <div className="flex-1 bg-slate-900 rounded-xl p-4 overflow-y-auto max-h-[500px] text-slate-200 leading-relaxed whitespace-pre-wrap font-serif">
                          {isTranslating ? (
                              <div className="flex flex-col items-center justify-center h-full text-slate-500 space-y-4">
                                  <div className="flex gap-2">
                                    <span className="w-3 h-3 bg-purple-500 rounded-full animate-bounce"></span>
                                    <span className="w-3 h-3 bg-purple-500 rounded-full animate-bounce delay-100"></span>
                                    <span className="w-3 h-3 bg-purple-500 rounded-full animate-bounce delay-200"></span>
                                  </div>
                                  <p>AI đang đọc tài liệu và dịch thuật...</p>
                              </div>
                          ) : translatedText ? (
                              <span className={translatedText.startsWith("LỖI:") ? "text-red-400 font-bold" : ""}>
                                {translatedText}
                              </span>
                          ) : (
                              <div className="flex items-center justify-center h-full text-slate-500 italic">
                                  Bản dịch sẽ hiển thị tại đây.
                              </div>
                          )}
                      </div>
                  </div>
              </div>
          </div>
      )}

      {/* --- TAB 3: SUNO AI --- */}
      {activeTab === 'suno' && (
          <div className="animate-fade-in flex flex-col items-center justify-center text-center space-y-8 py-10">
              <div className="bg-slate-800 p-10 rounded-3xl border border-slate-700 shadow-2xl max-w-4xl relative overflow-hidden group hover:border-orange-500 transition-all">
                  <div className="absolute top-0 right-0 w-64 h-64 bg-orange-600/20 rounded-full blur-3xl -translate-y-1/2 translate-x-1/3"></div>
                  <div className="absolute bottom-0 left-0 w-64 h-64 bg-pink-600/20 rounded-full blur-3xl translate-y-1/2 -translate-x-1/3"></div>

                  <div className="relative z-10">
                    <div className="w-24 h-24 mx-auto bg-black rounded-2xl flex items-center justify-center mb-6 shadow-xl border border-slate-700">
                        <span className="text-4xl font-black text-white">suno</span>
                    </div>
                    
                    <h2 className="text-4xl font-black text-white mb-4">
                        Suno AI - Tạo Âm Nhạc Bằng Trí Tuệ Nhân Tạo
                    </h2>
                    
                    <p className="text-xl text-slate-300 mb-8 max-w-2xl mx-auto leading-relaxed">
                        Biến ý tưởng văn bản của bạn thành những bài hát hoàn chỉnh với đầy đủ giọng hát (Vocal) và nhạc cụ (Instrumental) chỉ trong vài giây.
                    </p>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10 text-left">
                        <div className="bg-slate-900/50 p-6 rounded-xl border border-slate-700">
                            <h3 className="text-orange-400 font-bold text-lg mb-2">🎵 Tạo Nhạc Từ Văn Bản</h3>
                            <p className="text-slate-400 text-sm">Chỉ cần nhập mô tả bài hát (ví dụ: "Một bài Pop buồn về mưa"), Suno sẽ tự sáng tác giai điệu.</p>
                        </div>
                        <div className="bg-slate-900/50 p-6 rounded-xl border border-slate-700">
                            <h3 className="text-pink-400 font-bold text-lg mb-2">🎤 Tự Động Viết Lời</h3>
                            <p className="text-slate-400 text-sm">AI sẽ tự động viết lời bài hát phù hợp với chủ đề, hoặc bạn có thể tự nhập lời của mình.</p>
                        </div>
                        <div className="bg-slate-900/50 p-6 rounded-xl border border-slate-700">
                            <h3 className="text-purple-400 font-bold text-lg mb-2">🌍 Hỗ Trợ Tiếng Việt</h3>
                            <p className="text-slate-400 text-sm">Suno hỗ trợ tạo nhạc với lời tiếng Việt cực chuẩn và tự nhiên.</p>
                        </div>
                    </div>

                    <a 
                        href="https://suno.com" 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-3 px-10 py-5 bg-gradient-to-r from-orange-600 to-pink-600 hover:from-orange-500 hover:to-pink-500 text-white font-black text-xl rounded-full shadow-lg shadow-orange-500/20 transform transition-all hover:scale-105"
                    >
                        Truy Cập Suno AI Ngay
                        <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M14 5l7 7m0 0l-7 7m7-7H3" /></svg>
                    </a>
                    
                    <p className="mt-4 text-slate-500 text-sm">
                        * Bạn sẽ được chuyển hướng đến website chính thức của Suno.com
                    </p>
                  </div>
              </div>
          </div>
      )}

    </div>
  );
};

export default AITools;