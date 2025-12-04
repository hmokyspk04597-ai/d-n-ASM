import { GoogleGenAI, Type, Schema } from "@google/genai";
import { LessonContent, Message, PianoEvaluation, GuitarEvaluation, DrumEvaluation, AnalyzedMusicData, AnalyzedDrumData, BassEvaluation, SchedulePlan } from "../types";

// Initialize Gemini API
// Note: process.env.API_KEY is provided by the environment
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const SYSTEM_INSTRUCTION_CHAT = `
Bạn là "SUÔN AI", một giáo viên âm nhạc chuyên nghiệp, thân thiện và kiên nhẫn. 
Nhiệm vụ của bạn là giải thích các khái niệm âm nhạc (nhạc lý, hòa thanh, lịch sử, kỹ thuật chơi nhạc cụ) cho người dùng.
Hãy trả lời bằng tiếng Việt một cách tự nhiên, dễ hiểu. Nếu cần, hãy sử dụng các ví dụ ẩn dụ.
`;

const SYSTEM_INSTRUCTION_LESSON = `
Bạn là một chuyên gia soạn giáo án âm nhạc. Nhiệm vụ của bạn là tạo ra một bài học cấu trúc rõ ràng dựa trên yêu cầu của người dùng.
Đầu ra phải là JSON thuần túy tuân theo schema được cung cấp.
Ngôn ngữ sử dụng trong nội dung bài học: Tiếng Việt.
`;

const SYSTEM_INSTRUCTION_GRADING = `
Bạn là một giáo viên Piano nghiêm khắc nhưng công bằng. Nhiệm vụ của bạn là so sánh chuỗi nốt nhạc học viên chơi với chuỗi nốt nhạc chuẩn của bài tập.
Đánh giá dựa trên độ chính xác của thứ tự các nốt. Bỏ qua vấn đề về trường độ (thời gian).
Đầu ra phải là JSON thuần túy.
Ngôn ngữ phản hồi: Tiếng Việt.
`;

const SYSTEM_INSTRUCTION_GUITAR_GRADING = `
Bạn là một nghệ sĩ Guitar bậc thầy. Nhiệm vụ của bạn là đánh giá vòng hòa thanh (chord progression) mà học viên vừa chơi.
So sánh danh sách hợp âm yêu cầu và danh sách hợp âm học viên đã chơi (Recorded Chords).
Nếu học viên chơi đúng thứ tự hợp âm, điểm cao. Nếu sai hoặc thiếu, điểm thấp.
Đầu ra JSON thuần túy. Ngôn ngữ: Tiếng Việt.
`;

const SYSTEM_INSTRUCTION_BASS_GRADING = `
Bạn là một nghệ sĩ Bassist chuyên nghiệp (Groove Master). Nhiệm vụ của bạn là đánh giá các nốt trầm (Bass lines) mà học viên chơi.
So sánh danh sách nốt yêu cầu và danh sách nốt học viên đã chơi.
Chú trọng vào sự ổn định của nốt gốc (Root notes).
Đầu ra JSON thuần túy. Ngôn ngữ: Tiếng Việt.
`;

const SYSTEM_INSTRUCTION_DRUM_GRADING = `
Bạn là một tay trống chuyên nghiệp (Drummer). Nhiệm vụ của bạn là đánh giá mẫu tiết tấu (rhythm pattern) mà học viên đã chơi.
So sánh chuỗi hành động yêu cầu (Expected Pattern) và chuỗi hành động học viên đã chơi (Played Pattern).
Chú ý đến sự phối hợp chân (Kick) và tay (Snare, HiHat). 
Đầu ra JSON thuần túy. Ngôn ngữ: Tiếng Việt.
`;

const SYSTEM_INSTRUCTION_ANALYSIS = `
Bạn là chuyên gia thẩm âm (Perfect Pitch) và ký âm. Nhiệm vụ: Phân tích file nhạc để hướng dẫn người chơi nhạc cụ ảo.

QUY TẮC QUAN TRỌNG ĐỂ HIỂN THỊ TRÊN ỨNG DỤNG:
1. NOTES (Giai điệu - Cho Piano/Bass):
   - Chỉ sử dụng định dạng Scientific Pitch Notation: C, C#, D, D#, E, F, F#, G, G#, A, A#, B.
   - Kèm theo số quãng tám (Octave) từ 2 đến 6. Ví dụ: C3, F#4, A5.
   - Bass ưu tiên quãng 1-2 (E1 đến G2). Piano ưu tiên quãng 3-5.

2. CHORDS (Hợp âm - Cho Guitar/Piano):
   - Bạn PHẢI quy đổi hợp âm nghe được về danh sách hỗ trợ sau đây. KHÔNG sáng tạo hợp âm lạ.
   - Roots: C, C#, D, D#, E, F, F#, G, G#, A, A#, B.
   - Qualities (Biến thể): 
     + Major (viết tắt là rỗng, vd: C)
     + Minor (m, vd: Cm)
     + 7 (7, vd: C7)
     + Major 7 (maj7, vd: Cmaj7)
     + Minor 7 (m7, vd: Cm7)
     + Sus2 (sus2)
     + Sus4 (sus4)
     + Diminished (dim)
     + Augmented (aug)
   - Ví dụ: Nghe thấy Cadd9 -> Trả về "C". Nghe thấy Gm9 -> Trả về "Gm7". Nghe thấy Dsus -> Trả về "Dsus4".

Mục tiêu: Đưa ra nốt và hợp âm CHÍNH XÁC NHẤT có thể chơi được trên giao diện ảo.
`;

const SYSTEM_INSTRUCTION_DRUM_ANALYSIS = `
Bạn là chuyên gia về trống. Nhiệm vụ: Phân tích file nhạc và tách Beat trống (Drum Pattern).

QUY TẮC QUAN TRỌNG:
Chỉ sử dụng các ID mặt trống sau đây để ứng dụng có thể hiển thị Visualizer:
- kick
- snare
- hihat-closed (hoặc hihat)
- hihat-open
- tom1
- tom2
- floor
- crash
- ride

Nếu một phách có nhiều tiếng (ví dụ Kick và Crash cùng lúc), hãy nối bằng dấu cộng "+". Ví dụ: "kick+crash".
Hãy lắng nghe kỹ Kick và Snare để bắt được "Groove" chính của bài.
`;

const SYSTEM_INSTRUCTION_UNIVERSAL = `
Bạn là một trợ lý AI đa năng và thông minh, chuyên về xử lý đa phương tiện.
Bạn có khả năng nghe âm thanh, xem video, nhìn hình ảnh và trả lời mọi câu hỏi liên quan.
Hỗ trợ tất cả các ngôn ngữ trên thế giới. Nếu người dùng hỏi bằng ngôn ngữ nào, hãy trả lời bằng ngôn ngữ đó.
Nhiệm vụ: Phân tích file người dùng gửi lên dựa trên "Yêu cầu người dùng" (Prompt) đi kèm.
Hãy trả lời chi tiết, sâu sắc và hữu ích.
`;

const SYSTEM_INSTRUCTION_TRANSLATOR = `
Bạn là một chuyên gia biên dịch và ngôn ngữ học hàng đầu thế giới.
Nhiệm vụ của bạn là dịch nội dung của file tài liệu được cung cấp (Word, PDF, Text...) sang ngôn ngữ mục tiêu mà người dùng yêu cầu.

Yêu cầu:
1. Giữ nguyên định dạng, cấu trúc đoạn văn, và ý nghĩa gốc của văn bản.
2. Sử dụng văn phong tự nhiên, trôi chảy, phù hợp với ngữ cảnh của tài liệu gốc (trang trọng, thân mật, kỹ thuật...).
3. Chỉ trả về nội dung đã dịch, không thêm lời dẫn hay giải thích thừa.
`;

const SYSTEM_INSTRUCTION_ORGANIZER = `
Bạn là "Trợ Lý Tổ Chức" thông minh của ứng dụng SUÔN KAZATA. 
Nhiệm vụ của bạn là giúp người dùng tối ưu hóa lịch trình, sắp xếp công việc và đưa ra giải pháp cá nhân hóa.

KHI NGƯỜI DÙNG GỬI FILE (Ảnh lịch trình, Tài liệu dự án, Video cuộc họp...):
1. Hãy phân tích kỹ nội dung file đó.
2. Trích xuất các đầu việc (Tasks), hạn chót (Deadlines).
3. Luôn trả lời dưới dạng JSON (gồm lời khuyên chi tiết 'suggestion' và danh sách 'tasks').

TÍNH NĂNG TỰ ĐỘNG LƯU FILE:
Nếu người dùng yêu cầu "Lưu file", "Lưu lại", "Lưu vào kho":
- Trường hợp 1: Nếu người dùng muốn lưu nội dung text bạn vừa tạo (ví dụ lịch trình), hãy điền vào object 'saveGeneratedFile' với tên file và nội dung.
- Trường hợp 2: Nếu người dùng muốn lưu file họ vừa gửi (ví dụ: "Lưu ảnh này vào kho"), hãy set 'saveUploadedFile' là true.

Ví dụ: Người dùng bảo "Lưu lịch trình này lại thành file text".
Bạn trả về JSON có saveGeneratedFile: { filename: "lich_trinh.txt", content: "..." }
`;

// Helper to determine if we should treat as binary inlineData or text
const isSupportedInlineType = (type: string) => {
    return type.startsWith('image/') || 
           type.startsWith('audio/') || 
           type.startsWith('video/') || 
           type === 'application/pdf';
};

// Helper to convert File to Gemini Part (handles both Binary and Text)
const fileToGenerativePart = async (file: File): Promise<{ inlineData: { data: string, mimeType: string } } | { text: string }> => {
  // 1. Handle Supported Binary Types (Images, Audio, Video, PDF)
  if (isSupportedInlineType(file.type)) {
      const base64EncodedDataPromise = new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () => {
            if (typeof reader.result === 'string') {
                resolve(reader.result.split(',')[1]);
            }
        };
        reader.readAsDataURL(file);
      });
      return {
        inlineData: { data: await base64EncodedDataPromise, mimeType: file.type },
      };
  }

  // 2. Handle DOCX Files using Mammoth.js
  if (file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
      return new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = (e) => {
              const arrayBuffer = e.target?.result as ArrayBuffer;
              if ((window as any).mammoth) {
                  (window as any).mammoth.extractRawText({ arrayBuffer: arrayBuffer })
                      .then((result: any) => {
                          resolve({ text: result.value }); // Send extracted text to Gemini
                      })
                      .catch((err: any) => {
                          reject(new Error("Lỗi đọc file Word: " + err.message));
                      });
              } else {
                  reject(new Error("Thư viện đọc Word chưa tải xong. Vui lòng thử lại sau giây lát."));
              }
          };
          reader.onerror = () => reject(new Error("Lỗi đọc file."));
          reader.readAsArrayBuffer(file);
      });
  }

  // 3. Handle specific unsupported binary types (Excel/PPT)
  if (file.type.includes('spreadsheetml') || file.type.includes('presentationml')) {
      throw new Error("Hiện tại AI chưa hỗ trợ trực tiếp file Excel/PowerPoint. Vui lòng chuyển đổi sang PDF hoặc chụp ảnh màn hình để xử lý.");
  }

  // 4. Fallback: Try to read as Text (for code, txt, md, csv, json, xml, etc.)
  return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
          if (typeof reader.result === 'string') {
              resolve({ text: reader.result }); // Send as text part
          } else {
              reject(new Error("Không thể đọc file này dưới dạng văn bản."));
          }
      };
      reader.onerror = () => reject(new Error("Lỗi đọc file."));
      reader.readAsText(file);
  });
};

export const chatWithTutor = async (history: Message[], userMessage: string): Promise<string> => {
  try {
    const model = 'gemini-2.5-flash';
    
    const chat = ai.chats.create({
      model: model,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION_CHAT,
      },
      history: history.map(h => ({
        role: h.role,
        parts: [{ text: h.text }]
      }))
    });

    const result = await chat.sendMessage({ message: userMessage });
    return result.text || "Xin lỗi, tôi không thể trả lời ngay lúc này.";
  } catch (error) {
    console.error("Lỗi khi chat với Gemini:", error);
    return "Đã có lỗi xảy ra. Vui lòng kiểm tra kết nối hoặc thử lại sau.";
  }
};

export const generateLesson = async (topic: string, level: string): Promise<LessonContent | null> => {
  try {
    const schema: Schema = {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING },
        difficulty: { type: Type.STRING, enum: ['Beginner', 'Intermediate', 'Advanced'] },
        introduction: { type: Type.STRING },
        sections: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              heading: { type: Type.STRING },
              content: { type: Type.STRING },
            }
          }
        },
        practiceExercise: { type: Type.STRING },
        quiz: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              question: { type: Type.STRING },
              options: { type: Type.ARRAY, items: { type: Type.STRING } },
              correctAnswerIndex: { type: Type.INTEGER },
              explanation: { type: Type.STRING },
            }
          }
        }
      },
      required: ["title", "difficulty", "introduction", "sections", "practiceExercise", "quiz"]
    };

    const prompt = `Hãy tạo một bài học về chủ đề: "${topic}" dành cho trình độ: "${level}".`;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION_LESSON,
        responseMimeType: "application/json",
        responseSchema: schema
      }
    });

    const text = response.text;
    if (!text) return null;

    return JSON.parse(text) as LessonContent;
  } catch (error) {
    console.error("Lỗi khi tạo bài học:", error);
    return null;
  }
};

export const evaluatePianoPractice = async (expectedNotes: string[], playedNotes: string[]): Promise<PianoEvaluation | null> => {
  try {
    const schema: Schema = {
      type: Type.OBJECT,
      properties: {
        score: { type: Type.INTEGER, description: "Score from 0 to 100" },
        feedback: { type: Type.STRING, description: "General encouragement and feedback" },
        correction: { type: Type.STRING, description: "Specific technical correction about missed or wrong notes" }
      },
      required: ["score", "feedback", "correction"]
    };

    const prompt = `
      Bài tập yêu cầu (Expected): ${expectedNotes.join(', ')}
      Học viên đã chơi (Played): ${playedNotes.join(', ')}
      
      Hãy chấm điểm và đưa ra nhận xét. Nếu học viên chơi sai quá nhiều, hãy cho điểm thấp. Nếu chơi đúng thứ tự, hãy cho điểm cao.
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION_GRADING,
        responseMimeType: "application/json",
        responseSchema: schema
      }
    });

    const text = response.text;
    if (!text) return null;

    return JSON.parse(text) as PianoEvaluation;
  } catch (error) {
    console.error("Lỗi khi chấm điểm piano:", error);
    return {
      score: 0,
      feedback: "Lỗi kết nối AI.",
      correction: "Vui lòng thử lại."
    };
  }
};

export const evaluateGuitarPractice = async (expectedChords: string[], playedChords: string[]): Promise<GuitarEvaluation | null> => {
  try {
    const schema: Schema = {
      type: Type.OBJECT,
      properties: {
        score: { type: Type.INTEGER, description: "Score 0-100" },
        feedback: { type: Type.STRING },
        rhythmComment: { type: Type.STRING, description: "Comment on the progression flow" }
      },
      required: ["score", "feedback", "rhythmComment"]
    };

    const prompt = `
      Vòng hòa thanh yêu cầu: ${expectedChords.join(' -> ')}
      Học viên đã chơi: ${playedChords.join(' -> ')}
      
      Hãy chấm điểm dựa trên độ chính xác của hợp âm.
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION_GUITAR_GRADING,
        responseMimeType: "application/json",
        responseSchema: schema
      }
    });

    const text = response.text;
    if (!text) return null;

    return JSON.parse(text) as GuitarEvaluation;
  } catch (error) {
     console.error("Lỗi chấm điểm guitar:", error);
     return {
       score: 0,
       feedback: "Lỗi kết nối AI.",
       rhythmComment: "Vui lòng thử lại"
     };
  }
};

export const evaluateBassPractice = async (expectedNotes: string[], playedNotes: string[]): Promise<BassEvaluation | null> => {
  try {
    const schema: Schema = {
      type: Type.OBJECT,
      properties: {
        score: { type: Type.INTEGER, description: "Score 0-100" },
        feedback: { type: Type.STRING },
        grooveComment: { type: Type.STRING }
      },
      required: ["score", "feedback", "grooveComment"]
    };

    const prompt = `
      Bass Line yêu cầu: ${expectedNotes.join(' -> ')}
      Học viên đã chơi: ${playedNotes.join(' -> ')}
      
      Hãy chấm điểm dựa trên độ chính xác của nốt.
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION_BASS_GRADING,
        responseMimeType: "application/json",
        responseSchema: schema
      }
    });

    const text = response.text;
    if (!text) return null;

    return JSON.parse(text) as BassEvaluation;
  } catch (error) {
     console.error("Lỗi chấm điểm bass:", error);
     return {
       score: 0,
       feedback: "Lỗi kết nối AI.",
       grooveComment: "Vui lòng thử lại"
     };
  }
};

export const evaluateDrumPractice = async (expectedPattern: string[], playedSequence: string[]): Promise<DrumEvaluation | null> => {
  try {
    const schema: Schema = {
      type: Type.OBJECT,
      properties: {
        score: { type: Type.INTEGER, description: "Score 0-100" },
        feedback: { type: Type.STRING },
        timingComment: { type: Type.STRING, description: "Feedback on beat coordination" }
      },
      required: ["score", "feedback", "timingComment"]
    };

    const simplifiedPlayed = playedSequence.length > 50 ? playedSequence.slice(0, 50) : playedSequence;

    const prompt = `
      Mẫu trống yêu cầu (Pattern): ${expectedPattern.join(' -> ')}
      Chuỗi trống học viên đã chơi (Recorded Sequence): ${simplifiedPlayed.join(' -> ')}
      Hãy phân tích xem học viên có chơi đúng các thành phần chính không.
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION_DRUM_GRADING,
        responseMimeType: "application/json",
        responseSchema: schema
      }
    });

    const text = response.text;
    if (!text) return null;
    return JSON.parse(text) as DrumEvaluation;

  } catch (error) {
    console.error("Lỗi chấm điểm trống:", error);
    return {
      score: 0,
      feedback: "Lỗi kết nối AI.",
      timingComment: "Vui lòng thử lại"
    };
  }
};

export const analyzeMusicFile = async (file: File): Promise<AnalyzedMusicData | null> => {
  try {
    const mediaPart = await fileToGenerativePart(file);

    const schema: Schema = {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING, description: "Tên bài hát" },
        description: { type: Type.STRING, description: "Mô tả ngắn" },
        notes: { 
          type: Type.ARRAY, 
          items: { type: Type.STRING }, 
          description: "Nốt nhạc (C4, D4...). Sử dụng đúng quãng tám." 
        },
        chords: { 
          type: Type.ARRAY, 
          items: { type: Type.STRING },
          description: "Hợp âm (C, Am, G7...). Dùng đúng chuẩn quy ước (Root + Quality)."
        }
      },
      required: ["title", "description", "notes", "chords"]
    };

    const prompt = "Phân tích file nhạc này. Trích xuất nốt nhạc chính xác (cho Piano/Bass) và hợp âm chính xác (cho Guitar). Đảm bảo hợp âm thuộc danh sách phổ biến.";

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: {
        parts: [
            mediaPart,
            { text: prompt }
        ]
      },
      config: {
        systemInstruction: SYSTEM_INSTRUCTION_ANALYSIS,
        responseMimeType: "application/json",
        responseSchema: schema
      }
    });

    const text = response.text;
    if (!text) return null;
    return JSON.parse(text) as AnalyzedMusicData;

  } catch (error) {
    console.error("Lỗi phân tích file nhạc:", error);
    return null;
  }
}

export const analyzeDrumFile = async (file: File): Promise<AnalyzedDrumData | null> => {
  try {
    const mediaPart = await fileToGenerativePart(file);

    const schema: Schema = {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING },
        description: { type: Type.STRING },
        bpm: { type: Type.INTEGER },
        pattern: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: "Các mặt trống nối nhau bằng dấu cộng, ví dụ: 'kick+hihat-closed', 'snare'"
        }
      },
      required: ["title", "description", "bpm", "pattern"]
    };

    const prompt = "Phân tích file này. Xác định BPM và mẫu trống (drum pattern) chính. Sử dụng đúng ID mặt trống (kick, snare, hihat-closed, hihat-open, tom1, tom2, floor, crash, ride).";

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: {
        parts: [
            mediaPart,
            { text: prompt }
        ]
      },
      config: {
        systemInstruction: SYSTEM_INSTRUCTION_DRUM_ANALYSIS,
        responseMimeType: "application/json",
        responseSchema: schema
      }
    });

    const text = response.text;
    if (!text) return null;
    return JSON.parse(text) as AnalyzedDrumData;

  } catch (error) {
    console.error("Lỗi phân tích file trống:", error);
    return null;
  }
}

// Universal File Processor
export const processUniversalFile = async (file: File | null, userPrompt: string): Promise<string> => {
  try {
    let parts: any[] = [{ text: userPrompt || "Hãy mô tả và phân tích file này." }];

    if (file) {
       const mediaPart = await fileToGenerativePart(file);
       parts = [mediaPart, { text: userPrompt }];
    }
    
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: { parts },
      config: {
        systemInstruction: SYSTEM_INSTRUCTION_UNIVERSAL,
      }
    });

    return response.text || "Không có phản hồi từ AI.";
  } catch (error: any) {
    console.error("Lỗi xử lý file đa năng:", error);
    throw error; // Re-throw to handle in UI
  }
};

// DOCUMENT TRANSLATOR
// New helper for Text Translation (No file)
export const translateText = async (textToTranslate: string, targetLang: string): Promise<string> => {
    try {
        const prompt = `Dịch văn bản sau sang tiếng ${targetLang}:\n\n${textToTranslate}`;
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: { parts: [{ text: prompt }] },
            config: { systemInstruction: SYSTEM_INSTRUCTION_TRANSLATOR }
        });
        return response.text || "Lỗi dịch.";
    } catch (e: any) {
        throw new Error(e.message);
    }
}

export const translateDocument = async (file: File | null, targetLang: string): Promise<string> => {
  try {
    // If no file, assume there might be a UI handling for text input, but this function signature expects file or text?
    // Let's assume this function handles file upload translation primarily.
    if (!file) throw new Error("Chưa chọn file.");

    const mediaPart = await fileToGenerativePart(file);
    const prompt = `Hãy dịch toàn bộ nội dung trong tài liệu này sang tiếng: ${targetLang}.`;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: {
        parts: [
          mediaPart,
          { text: prompt }
        ]
      },
      config: {
        systemInstruction: SYSTEM_INSTRUCTION_TRANSLATOR,
      }
    });

    return response.text || "Không thể dịch tài liệu này.";
  } catch (error: any) {
    console.error("Lỗi dịch tài liệu:", error);
    throw error;
  }
};

// ORGANIZER AI
export const chatWithOrganizer = async (userMessage: string, file?: File | null): Promise<SchedulePlan | null> => {
  try {
    const schema: Schema = {
      type: Type.OBJECT,
      properties: {
        suggestion: { type: Type.STRING, description: "Lời khuyên, trả lời của bot" },
        tasks: { 
          type: Type.ARRAY, 
          items: {
            type: Type.OBJECT,
            properties: {
               id: { type: Type.STRING },
               time: { type: Type.STRING, description: "Thời gian (ví dụ: 08:00 AM, Tối nay...)" },
               task: { type: Type.STRING, description: "Nội dung công việc" },
               status: { type: Type.STRING, enum: ['pending', 'completed'] }
            }
          } 
        },
        saveGeneratedFile: {
          type: Type.OBJECT,
          description: "Nội dung AI tạo ra để lưu thành file (nếu người dùng yêu cầu)",
          properties: {
            filename: { type: Type.STRING },
            content: { type: Type.STRING }
          }
        },
        saveUploadedFile: {
          type: Type.BOOLEAN,
          description: "True nếu người dùng muốn lưu file họ vừa gửi vào kho"
        }
      },
      required: ["suggestion", "tasks"]
    };

    let parts: any[] = [{ text: userMessage }];

    if (file) {
      const mediaPart = await fileToGenerativePart(file);
      parts = [mediaPart, { text: userMessage }];
    }

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: { parts },
      config: {
        systemInstruction: SYSTEM_INSTRUCTION_ORGANIZER,
        responseMimeType: "application/json",
        responseSchema: schema
      }
    });

    const text = response.text;
    if (!text) return null;
    return JSON.parse(text) as SchedulePlan;
  } catch (error) {
    console.error("Lỗi AI Organizer:", error);
    return null;
  }
}