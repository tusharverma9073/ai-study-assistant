"use client";

import { useState } from "react";
import ReactMarkdown from "react-markdown";

type QuizQuestion = {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
};

export default function Home() {
  const [file, setFile] = useState<File | null>(null);
  const [mode, setMode] = useState<"notes" | "quiz" | "ask">("notes");
  const [question, setQuestion] = useState("");
  const [result, setResult] = useState("");
  const [quiz, setQuiz] = useState<QuizQuestion[]>([]);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>({});
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return alert("Pehle ek PDF file upload karo!");
    if (mode === "ask" && !question.trim()) return alert("Apna question likho!");

    setLoading(true);
    setResult("");
    setQuiz([]);
    setSelectedAnswers({});

    const formData = new FormData();
    formData.append("file", file);
    formData.append("mode", mode);
    formData.append("question", question);

    try {
      const res = await fetch("/api/study", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();

      if (data.error) {
        setResult("Error: " + data.error);
      } else if (data.quiz) {
        setQuiz(data.quiz);
      } else {
        setResult(data.result);
      }
    } catch {
      setResult("Server se connect nahi ho paya.");
    } finally {
      setLoading(false);
    }
  };

  const handleOptionClick = (qIndex: number, optIndex: number) => {
    // Ek baar select karne ke baad lock kar dena
    if (selectedAnswers[qIndex] !== undefined) return;
    setSelectedAnswers((prev) => ({ ...prev, [qIndex]: optIndex }));
  };

  const score = quiz.reduce(
    (acc, q, idx) => (selectedAnswers[idx] === q.correctIndex ? acc + 1 : acc),
    0
  );

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 p-6 md:p-12">
      <div className="max-w-3xl mx-auto">
        <h1 className="text-3xl md:text-4xl font-bold text-sky-400 text-center">
          AI Study Assistant 📚
        </h1>
        <p className="text-slate-400 text-center mt-2 mb-8">
          Upload your PDF notes to generate short notes, interactive quizzes, or ask questions.
        </p>

        <form onSubmit={handleSubmit} className="bg-slate-900 p-6 rounded-2xl border border-slate-800 space-y-6">
          {/* PDF Upload */}
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">
              1. Upload PDF Notes
            </label>
            <input
              type="file"
              accept="application/pdf"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              className="block w-full text-sm text-slate-400 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-sky-500 file:text-slate-950 file:font-semibold hover:file:bg-sky-400 cursor-pointer"
            />
          </div>

          {/* Mode Selection */}
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">
              2. Choose Action
            </label>
            <div className="grid grid-cols-3 gap-3">
              {[
                { id: "notes", label: "📝 Short Notes" },
                { id: "quiz", label: "🎯 Interactive Quiz" },
                { id: "ask", label: "💬 Ask Question" },
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setMode(item.id as "notes" | "quiz" | "ask")}
                  className={`py-2.5 px-3 rounded-xl text-sm font-semibold border transition cursor-pointer ${
                    mode === item.id
                      ? "bg-sky-500 text-slate-950 border-sky-400"
                      : "bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {/* Question Input */}
          {mode === "ask" && (
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">
                3. Your Question
              </label>
              <input
                type="text"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="e.g., Explain the main formula on page 2..."
                className="w-full p-3 rounded-xl bg-slate-800 border border-slate-700 text-white focus:outline-none focus:border-sky-400"
              />
            </div>
          )}

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-sky-400 hover:bg-sky-300 disabled:bg-slate-700 text-slate-950 font-bold rounded-xl transition cursor-pointer"
          >
            {loading ? "Analyzing PDF..." : "Generate Output ✨"}
          </button>
        </form>

        {/* Markdown Output (Notes & Ask Modes) */}
        {result && (
          <div className="mt-8 bg-slate-900 p-6 rounded-2xl border border-slate-800">
            <h2 className="text-xl font-semibold text-sky-400 mb-4">Result</h2>
            <div className="space-y-3 text-slate-200 leading-relaxed text-sm md:text-base">
              <ReactMarkdown
                components={{
                  h1: ({ ...props }) => <h1 className="text-2xl font-bold text-sky-300 mt-4 mb-2" {...props} />,
                  h2: ({ ...props }) => <h2 className="text-xl font-bold text-sky-300 mt-4 mb-2" {...props} />,
                  h3: ({ ...props }) => <h3 className="text-lg font-semibold text-sky-200 mt-3 mb-1" {...props} />,
                  ul: ({ ...props }) => <ul className="list-disc pl-6 space-y-1.5" {...props} />,
                  ol: ({ ...props }) => <ol className="list-decimal pl-6 space-y-1.5" {...props} />,
                  strong: ({ ...props }) => <strong className="font-bold text-white" {...props} />,
                }}
              >
                {result}
              </ReactMarkdown>
            </div>
          </div>
        )}

        {/* Interactive Quiz Output */}
        {quiz.length > 0 && (
          <div className="mt-8 space-y-6">
            <div className="flex justify-between items-center bg-slate-900 p-4 rounded-xl border border-slate-800">
              <h2 className="text-xl font-semibold text-sky-400">Practice Quiz</h2>
              <span className="px-4 py-1.5 bg-sky-500/20 text-sky-300 font-bold rounded-lg border border-sky-500/30">
                Score: {score} / {quiz.length}
              </span>
            </div>

            {quiz.map((q, qIdx) => {
              const userChoice = selectedAnswers[qIdx];
              const isAnswered = userChoice !== undefined;

              return (
                <div key={qIdx} className="bg-slate-900 p-6 rounded-2xl border border-slate-800 space-y-4">
                  <p className="font-semibold text-lg text-white">
                    {qIdx + 1}. {q.question}
                  </p>
                  <div className="grid grid-cols-1 gap-2.5">
                    {q.options.map((opt, optIdx) => {
                      let btnStyle = "bg-slate-800 border-slate-700 hover:bg-slate-700 text-slate-200";
                      if (isAnswered) {
                        if (optIdx === q.correctIndex) {
                          btnStyle = "bg-emerald-500/20 border-emerald-500 text-emerald-300 font-semibold";
                        } else if (optIdx === userChoice) {
                          btnStyle = "bg-rose-500/20 border-rose-500 text-rose-300";
                        } else {
                          btnStyle = "bg-slate-800/50 border-slate-800 text-slate-500";
                        }
                      }

                      return (
                        <button
                          key={optIdx}
                          type="button"
                          onClick={() => handleOptionClick(qIdx, optIdx)}
                          className={`text-left p-3.5 rounded-xl border transition cursor-pointer ${btnStyle}`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>

                  {isAnswered && (
                    <div className="mt-3 p-3.5 rounded-xl bg-slate-800/80 border border-slate-700 text-sm text-slate-300">
                      <span className="font-bold text-sky-400">Explanation: </span>
                      {q.explanation}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
      {/* Tushar Tag */}
        <footer className="mt-12 text-center">
          <span className="inline-block px-4 py-1.5 text-xs font-semibold tracking-widest uppercase bg-slate-900 text-sky-400 border border-slate-800 rounded-full">
            Tushar
          </span>
        </footer>
      </main>
  );
}