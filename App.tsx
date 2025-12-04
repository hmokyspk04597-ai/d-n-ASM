
import React, { useState } from 'react';
import { AppView } from './types';
import VirtualPiano from './components/VirtualPiano';
import VirtualGuitar from './components/VirtualGuitar';
import VirtualDrums from './components/VirtualDrums';
import VirtualBass from './components/VirtualBass';
import ChatInterface from './components/ChatInterface';
import LessonView from './components/LessonView';
import AITools from './components/AITools';
import Workspace from './components/Workspace';

const App: React.FC = () => {
  const [currentView, setCurrentView] = useState<AppView>(AppView.DASHBOARD);

  const renderContent = () => {
    switch (currentView) {
      case AppView.PIANO:
        return (
          <div className="flex flex-col items-center justify-center min-h-[60vh] animate-fade-in">
             <VirtualPiano />
             <p className="mt-8 text-slate-400 text-center max-w-lg">
                Sử dụng piano để thực hành các hợp âm và gam bạn đã học. Kết hợp với Gia sư AI để hỏi về cấu tạo của các hợp âm bạn đang chơi.
             </p>
          </div>
        );
      case AppView.GUITAR:
        return (
          <div className="flex flex-col items-center justify-center min-h-[60vh] animate-fade-in">
             <VirtualGuitar />
             <p className="mt-8 text-slate-400 text-center max-w-lg">
                Chọn hợp âm và gảy dây để nghe âm thanh. Thử "Quạt Chả" để nghe toàn bộ hợp âm.
             </p>
          </div>
        );
      case AppView.BASS:
        return (
          <div className="flex flex-col items-center justify-center min-h-[60vh] animate-fade-in">
             <VirtualBass />
             <p className="mt-8 text-slate-400 text-center max-w-lg">
                Cảm nhận nhịp điệu trầm lắng với Guitar Bass 4 dây. Nền tảng của Groove.
             </p>
          </div>
        );
      case AppView.DRUMS:
        return (
          <div className="flex flex-col items-center justify-center min-h-[60vh] animate-fade-in">
             <VirtualDrums />
             <p className="mt-8 text-slate-400 text-center max-w-lg">
                Tập giữ nhịp với Bass Drum, Snare và Hi-hat. Đây là nền tảng của mọi bản nhạc.
             </p>
          </div>
        );
      case AppView.CHAT:
        return (
          <div className="flex justify-center animate-fade-in">
            <ChatInterface />
          </div>
        );
      case AppView.LESSON:
        return (
          <div className="animate-fade-in">
            <LessonView />
          </div>
        );
      case AppView.AI_TOOLS:
        return (
          <div className="animate-fade-in">
            <AITools />
          </div>
        );
      case AppView.DIRECTORY:
        return (
          <div className="animate-fade-in">
            <Workspace />
          </div>
        );
      case AppView.DASHBOARD:
      default:
        return (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-fade-in pb-10">
            {/* Feature Card: Workspace (New) */}
            <div 
              onClick={() => setCurrentView(AppView.DIRECTORY)}
              className="group cursor-pointer bg-slate-800 p-8 rounded-2xl border border-slate-700 hover:border-teal-500 transition-all hover:shadow-2xl hover:shadow-teal-500/10 hover:-translate-y-1 col-span-1 md:col-span-2 lg:col-span-3 bg-gradient-to-r from-slate-800 to-indigo-900/20"
            >
              <div className="flex items-center gap-4">
                 <div className="w-14 h-14 bg-indigo-600 rounded-xl flex items-center justify-center text-white shadow-lg group-hover:scale-110 transition-transform">
                   <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" /></svg>
                 </div>
                 <div>
                   <h3 className="text-2xl font-bold text-white mb-1 group-hover:text-indigo-400">Thư Mục & Lịch Trình AI</h3>
                   <p className="text-slate-400">Quản lý file, ghi chú và để AI tự động sắp xếp thời gian biểu cho bạn.</p>
                 </div>
              </div>
            </div>

            {/* Feature Card 1: Lessons */}
            <div 
              onClick={() => setCurrentView(AppView.LESSON)}
              className="group cursor-pointer bg-slate-800 p-8 rounded-2xl border border-slate-700 hover:border-teal-500 transition-all hover:shadow-2xl hover:shadow-teal-500/10 hover:-translate-y-1"
            >
              <div className="w-14 h-14 bg-teal-900/50 rounded-xl flex items-center justify-center mb-6 text-teal-400 group-hover:bg-teal-600 group-hover:text-white transition-colors">
                <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"></path></svg>
              </div>
              <h3 className="text-xl font-bold text-white mb-2 group-hover:text-teal-400">Học Nhạc Lý</h3>
              <p className="text-slate-400">Tạo lộ trình học cá nhân hóa với các bài học từ cơ bản đến nâng cao được soạn thảo bởi AI.</p>
            </div>

            {/* Feature Card 2: AI Tutor */}
            <div 
              onClick={() => setCurrentView(AppView.CHAT)}
              className="group cursor-pointer bg-slate-800 p-8 rounded-2xl border border-slate-700 hover:border-blue-500 transition-all hover:shadow-2xl hover:shadow-blue-500/10 hover:-translate-y-1"
            >
               <div className="w-14 h-14 bg-blue-900/50 rounded-xl flex items-center justify-center mb-6 text-blue-400 group-hover:bg-blue-600 group-hover:text-white transition-colors">
                <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z"></path></svg>
              </div>
              <h3 className="text-xl font-bold text-white mb-2 group-hover:text-blue-400">Gia Sư AI</h3>
              <p className="text-slate-400">Trò chuyện trực tiếp với AI để giải đáp mọi thắc mắc về âm nhạc, lịch sử và kỹ thuật.</p>
            </div>

             {/* Feature Card: AI TOOLS */}
             <div 
              onClick={() => setCurrentView(AppView.AI_TOOLS)}
              className="group cursor-pointer bg-slate-800 p-8 rounded-2xl border border-slate-700 hover:border-cyan-500 transition-all hover:shadow-2xl hover:shadow-cyan-500/10 hover:-translate-y-1 relative overflow-hidden"
            >
               <div className="absolute top-0 right-0 p-2 bg-red-600 text-white text-[10px] font-bold rounded-bl-lg z-10">MỚI</div>
               <div className="w-14 h-14 bg-cyan-900/50 rounded-xl flex items-center justify-center mb-6 text-cyan-400 group-hover:bg-cyan-600 group-hover:text-white transition-colors">
                 <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19.428 15.428a2 2 0 00-1.022-.547l-2.384-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z"></path></svg>
              </div>
              <h3 className="text-xl font-bold text-white mb-2 group-hover:text-cyan-400">AI Studio Đa Năng</h3>
              <p className="text-slate-400">Tải lên bất kỳ file nào (Ảnh, Video, MP3) và yêu cầu AI phân tích, dịch thuật hoặc xử lý theo ý muốn.</p>
            </div>

            {/* Feature Card 3: Piano */}
            <div 
              onClick={() => setCurrentView(AppView.PIANO)}
              className="group cursor-pointer bg-slate-800 p-8 rounded-2xl border border-slate-700 hover:border-purple-500 transition-all hover:shadow-2xl hover:shadow-purple-500/10 hover:-translate-y-1"
            >
               <div className="w-14 h-14 bg-purple-900/50 rounded-xl flex items-center justify-center mb-6 text-purple-400 group-hover:bg-purple-600 group-hover:text-white transition-colors">
                 <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 10l12-3"></path></svg>
              </div>
              <h3 className="text-xl font-bold text-white mb-2 group-hover:text-purple-400">Piano Ảo</h3>
              <p className="text-slate-400">Thực hành trực quan trên bàn phím ảo. Hiểu rõ khoảng cách các nốt và cấu tạo hợp âm.</p>
            </div>

            {/* Feature Card 4: Guitar */}
             <div 
              onClick={() => setCurrentView(AppView.GUITAR)}
              className="group cursor-pointer bg-slate-800 p-8 rounded-2xl border border-slate-700 hover:border-amber-500 transition-all hover:shadow-2xl hover:shadow-amber-500/10 hover:-translate-y-1"
            >
               <div className="w-14 h-14 bg-amber-900/50 rounded-xl flex items-center justify-center mb-6 text-amber-400 group-hover:bg-amber-600 group-hover:text-white transition-colors">
                 <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z"></path></svg>
              </div>
              <h3 className="text-xl font-bold text-white mb-2 group-hover:text-amber-400">Guitar</h3>
              <p className="text-slate-400">Mô phỏng 6 dây đàn Guitar. Chọn hợp âm và gảy dây để luyện cảm âm.</p>
            </div>

            {/* Feature Card 5: Bass */}
             <div 
              onClick={() => setCurrentView(AppView.BASS)}
              className="group cursor-pointer bg-slate-800 p-8 rounded-2xl border border-slate-700 hover:border-indigo-500 transition-all hover:shadow-2xl hover:shadow-indigo-500/10 hover:-translate-y-1"
            >
               <div className="w-14 h-14 bg-indigo-900/50 rounded-xl flex items-center justify-center mb-6 text-indigo-400 group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                 <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 10l12-3"></path></svg>
              </div>
              <h3 className="text-xl font-bold text-white mb-2 group-hover:text-indigo-400">Guitar Bass</h3>
              <p className="text-slate-400">4 dây trầm ấm. Luyện tập Root notes và Walking Bass.</p>
            </div>

            {/* Feature Card 6: Drums */}
             <div 
              onClick={() => setCurrentView(AppView.DRUMS)}
              className="group cursor-pointer bg-slate-800 p-8 rounded-2xl border border-slate-700 hover:border-red-500 transition-all hover:shadow-2xl hover:shadow-red-500/10 hover:-translate-y-1"
            >
               <div className="w-14 h-14 bg-red-900/50 rounded-xl flex items-center justify-center mb-6 text-red-400 group-hover:bg-red-600 group-hover:text-white transition-colors">
                 <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5.636 18.364a9 9 0 010-12.728m12.728 0a9 9 0 010 12.728m-9.9-2.829a5 5 0 010-7.07m7.072 0a5 5 0 010 7.07M13 12a1 1 0 11-2 0 1 1 0 012 0z"></path></svg>
              </div>
              <h3 className="text-xl font-bold text-white mb-2 group-hover:text-red-400">Trống</h3>
              <p className="text-slate-400">Giữ nhịp với bộ trống cơ bản gồm Kick, Snare và Hi-hat.</p>
            </div>

          </div>
        );
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col font-sans">
      {/* Navigation */}
      <nav className="border-b border-slate-800 bg-slate-900/90 backdrop-blur sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-3 cursor-pointer group" onClick={() => setCurrentView(AppView.DASHBOARD)}>
              <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-teal-400 to-purple-500 flex items-center justify-center text-white font-bold text-xl shadow-lg shadow-teal-500/20 shrink-0 group-hover:scale-105 transition-transform">S</div>
              <div className="flex flex-col">
                <span className="text-lg font-black tracking-tighter bg-clip-text text-transparent bg-gradient-to-r from-teal-400 to-purple-400 leading-none uppercase">
                  SUÔN KAZATA
                </span>
                <span className="text-[10px] text-slate-500 tracking-[0.2em] font-semibold group-hover:text-slate-300 transition-colors">
                  MUSIC IN AUDIO.COM
                </span>
              </div>
            </div>
            
            <div className="hidden lg:block">
              <div className="ml-10 flex items-baseline space-x-2">
                <button 
                  onClick={() => setCurrentView(AppView.DASHBOARD)}
                  className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${currentView === AppView.DASHBOARD ? 'bg-slate-800 text-white' : 'text-slate-300 hover:bg-slate-800 hover:text-white'}`}
                >
                  Trang chủ
                </button>
                <button 
                  onClick={() => setCurrentView(AppView.DIRECTORY)}
                  className={`px-3 py-2 rounded-md text-sm font-bold transition-all flex items-center gap-1 ${currentView === AppView.DIRECTORY ? 'bg-indigo-900/40 text-indigo-200 border border-indigo-500/50' : 'text-slate-300 hover:bg-slate-800 hover:text-white'}`}
                >
                  📂 Thư Mục
                </button>
                <button 
                  onClick={() => setCurrentView(AppView.AI_TOOLS)}
                  className={`px-3 py-2 rounded-md text-sm font-bold transition-all flex items-center gap-1 ${currentView === AppView.AI_TOOLS ? 'bg-cyan-900/40 text-cyan-200 border border-cyan-500/50' : 'text-slate-300 hover:bg-slate-800 hover:text-white'}`}
                >
                  <span className="text-xs bg-red-600 px-1 rounded text-white mr-1">HOT</span>
                  AI Studio
                </button>
                <div className="h-4 w-px bg-slate-700 mx-2"></div>
                <button 
                  onClick={() => setCurrentView(AppView.PIANO)}
                  className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${currentView === AppView.PIANO ? 'bg-purple-900/40 text-purple-200 border border-purple-900/50' : 'text-slate-300 hover:bg-slate-800 hover:text-white'}`}
                >
                  Piano
                </button>
                <button 
                  onClick={() => setCurrentView(AppView.GUITAR)}
                  className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${currentView === AppView.GUITAR ? 'bg-amber-900/40 text-amber-200 border border-amber-900/50' : 'text-slate-300 hover:bg-slate-800 hover:text-white'}`}
                >
                  Guitar
                </button>
                <button 
                  onClick={() => setCurrentView(AppView.BASS)}
                  className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${currentView === AppView.BASS ? 'bg-indigo-900/40 text-indigo-200 border border-indigo-900/50' : 'text-slate-300 hover:bg-slate-800 hover:text-white'}`}
                >
                  Bass
                </button>
                 <button 
                  onClick={() => setCurrentView(AppView.DRUMS)}
                  className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${currentView === AppView.DRUMS ? 'bg-red-900/40 text-red-200 border border-red-900/50' : 'text-slate-300 hover:bg-slate-800 hover:text-white'}`}
                >
                  Trống
                </button>
                
              </div>
            </div>
            
            {/* Mobile menu button (Simplified) */}
            <div className="lg:hidden flex items-center">
              <button onClick={() => setCurrentView(AppView.DASHBOARD)} className="text-slate-300 hover:text-white p-2">
                 <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" /></svg>
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">
        {renderContent()}
      </main>

      <footer className="border-t border-slate-800 bg-slate-900 py-6">
        <div className="max-w-7xl mx-auto px-4 text-center text-slate-500 text-sm">
          <p>© 2024 SUÔN KAZATA. Powered by Gemini API.</p>
        </div>
      </footer>
    </div>
  );
};

export default App;
