import React, { useState } from 'react';
import { generateLesson } from '../services/geminiService';
import { LessonContent } from '../types';

const LessonView: React.FC = () => {
  const [topic, setTopic] = useState('');
  const [difficulty, setDifficulty] = useState('Beginner');
  const [lesson, setLesson] = useState<LessonContent | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [quizAnswers, setQuizAnswers] = useState<number[]>([]);
  const [showResults, setShowResults] = useState(false);

  const handleGenerate = async () => {
    if (!topic.trim()) return;
    setIsLoading(true);
    setLesson(null);
    setQuizAnswers([]);
    setShowResults(false);

    const result = await generateLesson(topic, difficulty);
    setLesson(result);
    setIsLoading(false);
  };

  const handleQuizSelect = (questionIndex: number, optionIndex: number) => {
    const newAnswers = [...quizAnswers];
    newAnswers[questionIndex] = optionIndex;
    setQuizAnswers(newAnswers);
  };

  const checkResults = () => {
    setShowResults(true);
  };

  return (
    <div className="w-full max-w-4xl mx-auto space-y-8">
      {/* Input Section */}
      <div className="bg-slate-800 p-6 rounded-xl border border-slate-700 shadow-lg">
        <h2 className="text-2xl font-bold text-white mb-6">Tạo Bài Học Mới</h2>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="md:col-span-3">
            <label className="block text-sm font-medium text-slate-400 mb-2">Chủ đề bạn muốn học</label>
            <input
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="Ví dụ: Nhịp 4/4, Vòng tròn bậc 5, Gam Đô trưởng..."
              className="w-full bg-slate-900 border border-slate-600 rounded-lg px-4 py-3 text-white focus:ring-2 focus:ring-teal-500 outline-none transition-all"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-400 mb-2">Trình độ</label>
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value)}
              className="w-full bg-slate-900 border border-slate-600 rounded-lg px-4 py-3 text-white focus:ring-2 focus:ring-teal-500 outline-none transition-all appearance-none"
            >
              <option value="Beginner">Cơ bản</option>
              <option value="Intermediate">Trung bình</option>
              <option value="Advanced">Nâng cao</option>
            </select>
          </div>
        </div>
        <button
          onClick={handleGenerate}
          disabled={isLoading || !topic}
          className="mt-4 w-full bg-teal-600 hover:bg-teal-500 disabled:bg-slate-700 disabled:cursor-not-allowed text-white font-semibold py-3 rounded-lg transition-colors flex justify-center items-center gap-2"
        >
          {isLoading ? (
            <>
              <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
              Đang soạn giáo án...
            </>
          ) : (
            'Bắt đầu học ngay'
          )}
        </button>
      </div>

      {/* Lesson Content */}
      {lesson && (
        <div className="bg-slate-800 rounded-xl border border-slate-700 shadow-xl overflow-hidden animate-fade-in">
          {/* Header */}
          <div className="bg-slate-900 p-8 border-b border-slate-700">
            <div className="flex items-center gap-3 mb-2">
              <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider
                ${lesson.difficulty === 'Beginner' ? 'bg-green-900 text-green-300' : 
                  lesson.difficulty === 'Intermediate' ? 'bg-yellow-900 text-yellow-300' : 
                  'bg-red-900 text-red-300'}`}>
                {lesson.difficulty === 'Beginner' ? 'Cơ bản' : lesson.difficulty === 'Intermediate' ? 'Trung cấp' : 'Nâng cao'}
              </span>
            </div>
            <h1 className="text-3xl font-bold text-white mb-4">{lesson.title}</h1>
            <p className="text-slate-300 text-lg leading-relaxed italic border-l-4 border-teal-500 pl-4">{lesson.introduction}</p>
          </div>

          {/* Sections */}
          <div className="p-8 space-y-8">
            {lesson.sections.map((section, idx) => (
              <div key={idx} className="prose prose-invert max-w-none">
                <h3 className="text-xl font-bold text-teal-400 mb-3">{idx + 1}. {section.heading}</h3>
                <div className="text-slate-300 leading-7 whitespace-pre-wrap">{section.content}</div>
              </div>
            ))}
            
            {/* Practice */}
            <div className="bg-slate-900/50 p-6 rounded-lg border border-slate-600">
              <h3 className="text-xl font-bold text-purple-400 mb-3 flex items-center gap-2">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z"></path></svg>
                Bài tập thực hành
              </h3>
              <p className="text-slate-200">{lesson.practiceExercise}</p>
            </div>
          </div>

          {/* Quiz Section */}
          <div className="bg-slate-900 p-8 border-t border-slate-700">
            <h3 className="text-2xl font-bold text-white mb-6">Kiểm tra kiến thức</h3>
            <div className="space-y-6">
              {lesson.quiz.map((q, qIdx) => (
                <div key={qIdx} className="bg-slate-800 p-4 rounded-lg border border-slate-700">
                  <p className="font-semibold text-white mb-3">{qIdx + 1}. {q.question}</p>
                  <div className="space-y-2">
                    {q.options.map((opt, oIdx) => {
                      const isSelected = quizAnswers[qIdx] === oIdx;
                      let optionClass = "w-full text-left p-3 rounded transition-all border ";
                      
                      if (showResults) {
                         if (oIdx === q.correctAnswerIndex) {
                           optionClass += "bg-green-900/50 border-green-500 text-green-200";
                         } else if (isSelected && oIdx !== q.correctAnswerIndex) {
                           optionClass += "bg-red-900/50 border-red-500 text-red-200";
                         } else {
                           optionClass += "bg-slate-900 border-slate-700 text-slate-500";
                         }
                      } else {
                        if (isSelected) {
                          optionClass += "bg-teal-900/50 border-teal-500 text-teal-100";
                        } else {
                          optionClass += "bg-slate-900 border-slate-700 text-slate-300 hover:bg-slate-700";
                        }
                      }

                      return (
                        <button
                          key={oIdx}
                          onClick={() => !showResults && handleQuizSelect(qIdx, oIdx)}
                          className={optionClass}
                          disabled={showResults}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                  {showResults && (
                    <div className="mt-3 text-sm text-slate-400 italic">
                      💡 {q.explanation}
                    </div>
                  )}
                </div>
              ))}
            </div>
            
            {!showResults && quizAnswers.length === lesson.quiz.length && (
               <button
                 onClick={checkResults}
                 className="mt-6 w-full py-3 bg-purple-600 hover:bg-purple-500 text-white font-bold rounded-lg transition-colors"
               >
                 Nộp bài
               </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default LessonView;