
import React, { useState, useRef, useEffect } from 'react';
import { Note, Task, UserFile } from '../types';
import { chatWithOrganizer } from '../services/geminiService';

const Workspace: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'files' | 'notes' | 'schedule'>('files');

  // --- STATE FOR FILES ---
  // Start with empty list to ensure all files have valid File objects
  const [savedFiles, setSavedFiles] = useState<UserFile[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // Delete Modal State
  const [deleteModal, setDeleteModal] = useState<{isOpen: boolean, fileId: string | null}>({
    isOpen: false, 
    fileId: null
  });

  // --- STATE FOR NOTES ---
  const [notes, setNotes] = useState<Note[]>([
    { id: '1', title: 'Ý tưởng bài hát mới', content: 'Vòng hợp âm: C - G - Am - F. Giai điệu vui tươi.', date: '2024-05-20' }
  ]);
  const [editingNote, setEditingNote] = useState<Note | null>(null);
  const [noteTitle, setNoteTitle] = useState('');
  const [noteContent, setNoteContent] = useState('');

  // --- STATE FOR SCHEDULE & AI ---
  const [tasks, setTasks] = useState<Task[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [chatFile, setChatFile] = useState<File | null>(null);
  const [chatHistory, setChatHistory] = useState<{role: 'user' | 'model', text: string}[]>([
    { role: 'model', text: 'Chào bạn! Tôi là Trợ lý Tổ chức. Bạn có thể gửi lịch trình dạng ảnh hoặc tài liệu để tôi giúp bạn sắp xếp.' }
  ]);
  const [isProcessingAI, setIsProcessingAI] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const chatFileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatHistory]);

  // --- FILE HANDLERS ---
  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const addFileToStorage = (file: File) => {
    const newFile: UserFile = {
        id: `file_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        name: file.name,
        size: formatFileSize(file.size),
        type: file.type || file.name.split('.').pop()?.toUpperCase() || 'FILE',
        date: new Date().toLocaleDateString('vi-VN'),
        originalFile: file
    };
    setSavedFiles(prev => [newFile, ...prev]);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      Array.from(files).forEach(file => addFileToStorage(file));
    }
    // Reset input so same file can be selected again
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleDownloadFile = (file: UserFile) => {
    // Create a temporary URL for the file blob
    const url = URL.createObjectURL(file.originalFile);
    const a = document.createElement('a');
    a.href = url;
    a.download = file.name;
    document.body.appendChild(a);
    a.click();
    
    // Cleanup
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // Trigger the delete modal
  const promptDeleteFile = (id: string) => {
    setDeleteModal({ isOpen: true, fileId: id });
  };

  // Confirm delete action
  const confirmDeleteFile = () => {
    if (deleteModal.fileId) {
      setSavedFiles(prev => prev.filter(f => f.id !== deleteModal.fileId));
      setDeleteModal({ isOpen: false, fileId: null });
    }
  };

  // Cancel delete action
  const cancelDeleteFile = () => {
    setDeleteModal({ isOpen: false, fileId: null });
  };

  // --- NOTE HANDLERS ---
  const saveNote = () => {
    if (!noteTitle.trim()) return;
    if (editingNote) {
      setNotes(notes.map(n => n.id === editingNote.id ? { ...n, title: noteTitle, content: noteContent } : n));
      setEditingNote(null);
    } else {
      const newNote: Note = {
        id: Date.now().toString(),
        title: noteTitle,
        content: noteContent,
        date: new Date().toLocaleDateString('vi-VN')
      };
      setNotes([newNote, ...notes]);
    }
    setNoteTitle('');
    setNoteContent('');
  };

  const editNote = (note: Note) => {
    setEditingNote(note);
    setNoteTitle(note.title);
    setNoteContent(note.content);
  };

  const deleteNote = (id: string) => {
    if (window.confirm('Xóa ghi chú này?')) {
       setNotes(notes.filter(n => n.id !== id));
    }
  };

  // --- SCHEDULE HANDLERS ---
  const toggleTask = (id: string) => {
    setTasks(tasks.map(t => t.id === id ? { ...t, status: t.status === 'completed' ? 'pending' : 'completed' } : t));
  };

  const handleChatFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) {
          setChatFile(file);
      }
  };

  const handleChat = async () => {
    if (!chatInput.trim() && !chatFile) return;
    const userMsg = chatInput;
    const fileToSend = chatFile;
    
    setChatInput('');
    setChatFile(null); // Clear file input UI
    
    let displayMsg = userMsg;
    if (fileToSend) {
        displayMsg = `[Đã gửi file: ${fileToSend.name}] ${userMsg}`;
    }
    
    setChatHistory(prev => [...prev, { role: 'user', text: displayMsg }]);
    setIsProcessingAI(true);

    const result = await chatWithOrganizer(userMsg || "Hãy phân tích file này giúp tôi.", fileToSend);
    
    if (result) {
      let botResponse = result.suggestion;

      // Handle Automatic File Saving
      if (result.saveGeneratedFile) {
         const { filename, content } = result.saveGeneratedFile;
         const blob = new Blob([content], { type: 'text/plain' });
         const newFile = new File([blob], filename, { type: 'text/plain' });
         addFileToStorage(newFile);
         botResponse += `\n\n✅ Đã tự động lưu file "${filename}" vào Kho tài liệu.`;
      }

      if (result.saveUploadedFile && fileToSend) {
         addFileToStorage(fileToSend);
         botResponse += `\n\n✅ Đã lưu file "${fileToSend.name}" vào Kho tài liệu.`;
      }

      setChatHistory(prev => [...prev, { role: 'model', text: botResponse }]);
      
      // Merge new tasks suggested by AI
      if (result.tasks && result.tasks.length > 0) {
         const newTasksWithIds = result.tasks.map((t, idx) => ({
             ...t,
             id: t.id || `ai_${Date.now()}_${idx}`,
             status: 'pending' as const
         }));
         setTasks(prev => [...prev, ...newTasksWithIds]);
      }
    } else {
      setChatHistory(prev => [...prev, { role: 'model', text: 'Xin lỗi, tôi gặp chút trục trặc khi lên lịch. Bạn thử lại nhé?' }]);
    }
    setIsProcessingAI(false);
  };

  return (
    <div className="w-full max-w-7xl mx-auto p-4 flex flex-col h-[calc(100vh-100px)] relative">
      
      {/* Delete Confirmation Modal */}
      {deleteModal.isOpen && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 backdrop-blur-sm animate-fade-in px-4">
          <div className="bg-slate-800 p-6 rounded-xl border border-red-500/50 shadow-2xl max-w-md w-full transform transition-all scale-100">
            <div className="flex items-center gap-3 mb-4 text-red-500">
               <div className="w-10 h-10 rounded-full bg-red-900/50 flex items-center justify-center border border-red-500/50">
                 <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
               </div>
               <h3 className="text-xl font-bold text-white">Xóa Vĩnh Viễn?</h3>
            </div>
            
            <p className="text-slate-300 mb-8 leading-relaxed">
              Bạn có chắc chắn muốn xóa tập tin này không? <br/>
              <span className="text-sm text-slate-500 italic">Hành động này sẽ xóa file khỏi bộ nhớ và không thể hoàn tác.</span>
            </p>
            
            <div className="flex gap-3 justify-end">
              <button
                onClick={cancelDeleteFile}
                className="px-5 py-2.5 bg-slate-700 hover:bg-slate-600 text-white rounded-lg font-bold transition-colors"
              >
                Không, giữ lại
              </button>
              <button
                onClick={confirmDeleteFile}
                className="px-5 py-2.5 bg-red-600 hover:bg-red-500 text-white rounded-lg font-bold transition-colors shadow-lg shadow-red-500/20 flex items-center gap-2"
              >
                Có, xóa vĩnh viễn
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="flex items-center gap-4 mb-6">
        <div className="w-12 h-12 bg-indigo-600 rounded-xl flex items-center justify-center text-white shadow-lg">
           <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" /></svg>
        </div>
        <div>
          <h1 className="text-2xl font-bold text-white">Thư mục cá nhân</h1>
          <p className="text-slate-400 text-sm">Lưu trữ file không giới hạn, ghi chú và lịch trình tập luyện</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-slate-800 p-1 rounded-lg w-fit mb-6">
        <button onClick={() => setActiveTab('files')} className={`px-4 py-2 rounded-md text-sm font-bold transition-colors ${activeTab === 'files' ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-white'}`}>
           📂 Tài liệu (Files)
        </button>
        <button onClick={() => setActiveTab('notes')} className={`px-4 py-2 rounded-md text-sm font-bold transition-colors ${activeTab === 'notes' ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-white'}`}>
           📝 Ghi chú
        </button>
        <button onClick={() => setActiveTab('schedule')} className={`px-4 py-2 rounded-md text-sm font-bold transition-colors ${activeTab === 'schedule' ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-white'}`}>
           📅 Lịch trình & AI
        </button>
      </div>

      {/* --- FILES VIEW --- */}
      {activeTab === 'files' && (
        <div className="bg-slate-800 rounded-xl border border-slate-700 shadow-xl p-6 flex-1 overflow-hidden flex flex-col animate-fade-in">
           <div className="flex justify-between items-center mb-4">
             <h2 className="text-lg font-bold text-white">Kho Lưu Trữ</h2>
             <input 
               type="file" 
               multiple
               ref={fileInputRef} 
               onChange={handleFileUpload} 
               className="hidden" 
               accept="*/*"
             />
             <button onClick={() => fileInputRef.current?.click()} className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-bold rounded flex items-center gap-2 transition-all shadow-lg shadow-indigo-500/20">
               <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
               Tải tập tin lên
             </button>
           </div>
           
           <div className="flex-1 overflow-y-auto">
             <table className="w-full text-left border-collapse">
               <thead>
                 <tr className="text-slate-400 text-sm border-b border-slate-700 uppercase tracking-wider text-xs">
                   <th className="py-3 pl-2 font-bold">Tên tập tin</th>
                   <th className="py-3 font-bold">Loại</th>
                   <th className="py-3 font-bold">Kích thước</th>
                   <th className="py-3 font-bold">Ngày tải lên</th>
                   <th className="py-3 text-right pr-2 font-bold">Hành động</th>
                 </tr>
               </thead>
               <tbody className="text-slate-200">
                 {savedFiles.map((f, i) => (
                   <tr key={f.id} className="border-b border-slate-700/50 hover:bg-slate-700/30 transition-colors group">
                     <td className="py-3 pl-2 flex items-center gap-3">
                       <span className="text-2xl opacity-80">
                         {f.type.includes('image') ? '🖼️' : 
                          f.type.includes('audio') ? '🎵' : 
                          f.type.includes('video') ? '🎬' : 
                          f.type.includes('pdf') ? '📕' : 
                          f.type.includes('word') || f.type.includes('document') ? '📝' : '📄'}
                       </span>
                       <span className="font-medium truncate max-w-[200px] sm:max-w-md" title={f.name}>{f.name}</span>
                     </td>
                     <td className="py-3 text-xs font-mono text-slate-400 max-w-[100px] truncate" title={f.type}>{f.type}</td>
                     <td className="py-3 text-xs font-mono text-slate-400">{f.size}</td>
                     <td className="py-3 text-xs text-slate-400">{f.date}</td>
                     <td className="py-3 text-right pr-2">
                       <div className="flex items-center justify-end gap-2">
                        <button 
                          onClick={() => handleDownloadFile(f)}
                          className="flex items-center gap-1 px-3 py-1.5 bg-slate-700 hover:bg-green-600 text-slate-300 hover:text-white rounded-md text-xs font-bold transition-all shadow-sm border border-slate-600 hover:border-green-500"
                          title="Tải xuống máy"
                        >
                          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                          Tải về
                        </button>
                        <button 
                          onClick={() => promptDeleteFile(f.id)}
                          className="flex items-center gap-1 px-3 py-1.5 bg-slate-700 hover:bg-red-600 text-slate-300 hover:text-white rounded-md text-xs font-bold transition-all shadow-sm border border-slate-600 hover:border-red-500"
                          title="Xóa vĩnh viễn"
                        >
                          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                          Xóa
                        </button>
                       </div>
                     </td>
                   </tr>
                 ))}
                 {savedFiles.length === 0 && (
                   <tr>
                     <td colSpan={5} className="py-16 text-center text-slate-500 italic flex flex-col items-center justify-center border-none">
                       <svg className="w-12 h-12 mb-2 opacity-20" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 19a2 2 0 01-2-2V7a2 2 0 012-2h4l2 2h4a2 2 0 012 2v1M5 19h14a2 2 0 002-2v-5a2 2 0 00-2-2H9a2 2 0 00-2 2v5a2 2 0 01-2 2z" /></svg>
                       Chưa có tập tin nào. Hãy tải lên ngay!
                     </td>
                   </tr>
                 )}
               </tbody>
             </table>
           </div>
        </div>
      )}

      {/* --- NOTES VIEW --- */}
      {activeTab === 'notes' && (
        <div className="flex gap-6 h-full animate-fade-in">
           {/* List */}
           <div className="w-1/3 bg-slate-800 rounded-xl border border-slate-700 p-4 overflow-y-auto">
              <button 
                onClick={() => { setEditingNote(null); setNoteTitle(''); setNoteContent(''); }}
                className="w-full py-3 mb-4 border-2 border-dashed border-slate-600 rounded-lg text-slate-400 hover:border-indigo-500 hover:text-indigo-400 font-bold transition-all"
              >
                + Tạo ghi chú mới
              </button>
              <div className="space-y-3">
                {notes.map(note => (
                  <div key={note.id} className="bg-slate-700 p-4 rounded-lg cursor-pointer hover:bg-slate-600 group relative" onClick={() => editNote(note)}>
                    <h3 className="font-bold text-white mb-1 truncate pr-6">{note.title || "Không tiêu đề"}</h3>
                    <p className="text-xs text-slate-400 line-clamp-2">{note.content}</p>
                    <span className="text-[10px] text-slate-500 mt-2 block">{note.date}</span>
                    <button 
                      onClick={(e) => { e.stopPropagation(); deleteNote(note.id); }}
                      className="absolute top-2 right-2 text-slate-500 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      🗑️
                    </button>
                  </div>
                ))}
              </div>
           </div>
           
           {/* Editor */}
           <div className="flex-1 bg-slate-800 rounded-xl border border-slate-700 p-6 flex flex-col">
              <input 
                type="text" 
                value={noteTitle}
                onChange={(e) => setNoteTitle(e.target.value)}
                placeholder="Tiêu đề ghi chú..."
                className="bg-transparent text-2xl font-bold text-white placeholder-slate-500 outline-none mb-4"
              />
              <textarea 
                value={noteContent}
                onChange={(e) => setNoteContent(e.target.value)}
                placeholder="Nội dung..."
                className="flex-1 bg-transparent text-slate-300 outline-none resize-none leading-relaxed"
              ></textarea>
              <div className="flex justify-end mt-4 pt-4 border-t border-slate-700">
                <button onClick={saveNote} className="px-6 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded font-bold">
                  {editingNote ? 'Cập nhật' : 'Lưu ghi chú'}
                </button>
              </div>
           </div>
        </div>
      )}

      {/* --- SCHEDULE & AI VIEW --- */}
      {activeTab === 'schedule' && (
        <div className="flex flex-col lg:flex-row gap-6 h-full animate-fade-in overflow-hidden">
           
           {/* Schedule List */}
           <div className="flex-1 bg-slate-800 rounded-xl border border-slate-700 p-6 flex flex-col overflow-hidden">
              <h2 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                <span>📅</span> Lịch trình của bạn
              </h2>
              <div className="flex-1 overflow-y-auto space-y-2 pr-2">
                {tasks.length === 0 ? (
                  <div className="text-center py-10 text-slate-500">
                    <p>Chưa có lịch trình.</p>
                    <p className="text-sm mt-2">Hãy chat với Trợ lý AI bên cạnh để lập kế hoạch!</p>
                  </div>
                ) : (
                  tasks.map(task => (
                    <div key={task.id} className={`flex items-center gap-3 p-3 rounded-lg border transition-all ${task.status === 'completed' ? 'bg-slate-900/50 border-slate-700 opacity-60' : 'bg-slate-700 border-slate-600'}`}>
                       <button 
                         onClick={() => toggleTask(task.id)}
                         className={`w-5 h-5 rounded border flex items-center justify-center transition-colors ${task.status === 'completed' ? 'bg-green-500 border-green-500 text-white' : 'border-slate-400 hover:border-white'}`}
                       >
                         {task.status === 'completed' && '✓'}
                       </button>
                       <div className="flex-1">
                         <span className={`text-xs font-bold px-2 py-0.5 rounded bg-slate-800 text-indigo-300 mr-2`}>{task.time}</span>
                         <span className={`font-medium ${task.status === 'completed' ? 'text-slate-500 line-through' : 'text-white'}`}>{task.task}</span>
                       </div>
                       <button onClick={() => setTasks(tasks.filter(t => t.id !== task.id))} className="text-slate-500 hover:text-red-400 text-sm">✕</button>
                    </div>
                  ))
                )}
              </div>
           </div>

           {/* AI Chat Organizer */}
           <div className="w-full lg:w-96 bg-slate-900 rounded-xl border border-indigo-500/30 flex flex-col shadow-2xl">
              <div className="p-4 border-b border-slate-800 bg-indigo-900/20">
                <h3 className="font-bold text-indigo-300 flex items-center gap-2">
                  🤖 Trợ lý Tổ Chức
                </h3>
                <p className="text-[10px] text-slate-400">Tôi sẽ giúp bạn sắp xếp thời gian hợp lý.</p>
              </div>
              
              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                 {chatHistory.map((msg, idx) => (
                   <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                     <div className={`max-w-[85%] p-3 rounded-lg text-sm ${msg.role === 'user' ? 'bg-indigo-600 text-white rounded-br-none' : 'bg-slate-800 text-slate-200 border border-slate-700 rounded-bl-none'}`}>
                       {msg.text}
                     </div>
                   </div>
                 ))}
                 {isProcessingAI && (
                    <div className="flex justify-start">
                       <div className="bg-slate-800 p-3 rounded-lg border border-slate-700 rounded-bl-none">
                         <span className="animate-pulse text-slate-400 text-xs">Đang lên lịch...</span>
                       </div>
                    </div>
                 )}
                 <div ref={chatEndRef}></div>
              </div>

              <div className="p-3 border-t border-slate-800 bg-slate-900">
                 {chatFile && (
                    <div className="bg-slate-800 px-3 py-1 rounded text-xs text-indigo-300 mb-2 flex justify-between items-center border border-indigo-500/30">
                        <span className="truncate max-w-[200px]">📎 {chatFile.name}</span>
                        <button onClick={() => setChatFile(null)} className="text-red-400 hover:text-red-300">✕</button>
                    </div>
                 )}
                 <div className="flex gap-2 items-end">
                   <div className="relative">
                      <button 
                        onClick={() => chatFileInputRef.current?.click()}
                        className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white rounded border border-slate-700 transition-colors"
                        title="Đính kèm file (Ảnh, PDF...)"
                      >
                         📎
                      </button>
                      <input 
                        type="file" 
                        ref={chatFileInputRef}
                        onChange={handleChatFileChange}
                        className="hidden"
                        accept="*/*"
                      />
                   </div>
                   <textarea 
                     value={chatInput}
                     onChange={(e) => setChatInput(e.target.value)}
                     onKeyDown={(e) => {
                         if(e.key === 'Enter' && !e.shiftKey) {
                             e.preventDefault();
                             handleChat();
                         }
                     }}
                     placeholder="VD: Chiều nay 2h rảnh..."
                     className="flex-1 bg-slate-800 border border-slate-700 rounded px-3 py-2 text-sm text-white focus:border-indigo-500 outline-none resize-none max-h-20"
                     rows={1}
                   />
                   <button onClick={handleChat} disabled={isProcessingAI} className="p-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded h-full self-stretch flex items-center">
                     ➤
                   </button>
                 </div>
              </div>
           </div>
        </div>
      )}
    </div>
  );
};

export default Workspace;
