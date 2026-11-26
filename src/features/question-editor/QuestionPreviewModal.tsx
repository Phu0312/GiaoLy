import React, { useState } from 'react';
import { CheckCircle2, Eye, EyeOff, BookOpen, Sparkles, X } from 'lucide-react';
import { QuestionFormValues } from '@/utils/validation';
import { OptionKey } from '@/types/quiz';
import { Button } from '@/components/ui/button';

interface QuestionPreviewModalProps {
  open: boolean;
  question: QuestionFormValues | null;
  questionNumber: number;
  onClose: () => void;
}

const OPTION_STYLES: Record<
  OptionKey,
  { bg: string; border: string; badge: string; text: string }
> = {
  A: {
    bg: 'bg-[#B9DDEB]/65',
    border: 'border-[#8FC0D5]',
    badge: 'bg-[#3D6E87] text-[#FFF9EE]',
    text: 'text-[#213B4A]',
  },
  B: {
    bg: 'bg-[#EFCBD1]/65',
    border: 'border-[#DDA3AD]',
    badge: 'bg-[#8F4452] text-[#FFF9EE]',
    text: 'text-[#4B2129]',
  },
  C: {
    bg: 'bg-[#F5DE9B]/70',
    border: 'border-[#DFC06B]',
    badge: 'bg-[#8E651B] text-[#FFF9EE]',
    text: 'text-[#45300C]',
  },
  D: {
    bg: 'bg-[#C7D9B7]/70',
    border: 'border-[#9FB98B]',
    badge: 'bg-[#3F6B38] text-[#FFF9EE]',
    text: 'text-[#223B1E]',
  },
};

export const QuestionPreviewModal: React.FC<QuestionPreviewModalProps> = ({
  open,
  question,
  questionNumber,
  onClose,
}) => {
  const [showCorrect, setShowCorrect] = useState(false);

  if (!open || !question) return null;

  const options: { key: OptionKey; text: string }[] = [
    { key: 'A', text: question.optionA || '(Chưa nhập đáp án A)' },
    { key: 'B', text: question.optionB || '(Chưa nhập đáp án B)' },
    { key: 'C', text: question.optionC || '(Chưa nhập đáp án C)' },
    { key: 'D', text: question.optionD || '(Chưa nhập đáp án D)' },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#2C1E14]/60 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="relative w-full max-w-4xl rounded-3xl border-2 border-[#DECAB0] bg-[#FFF9EE] p-6 md:p-8 shadow-storybook-lg max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-2.5">
            <span className="rounded-full bg-[#F5E9D5] border border-[#DECAB0] px-3.5 py-1 text-xs font-bold text-[#5B4636]">
              Xem trước câu {questionNumber}
            </span>
            <span className="rounded-full bg-[#F5DE9B]/70 border border-[#DFC06B] px-3 py-1 text-xs font-bold text-[#5C4112]">
              Độ khó: {question.difficulty}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant={showCorrect ? 'outline' : 'emerald'}
              size="sm"
              onClick={() => setShowCorrect((prev) => !prev)}
            >
              {showCorrect ? (
                <>
                  <EyeOff className="w-4 h-4" />
                  Ẩn đáp án đúng
                </>
              ) : (
                <>
                  <Eye className="w-4 h-4" />
                  Thử hiện đáp án
                </>
              )}
            </Button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl bg-[#F5E9D5] p-2 text-[#5B4636] hover:bg-[#EFCBD1]/55 hover:text-[#7A222E]"
              aria-label="Đóng xem trước"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Question Card */}
        <div className="rounded-3xl border-2 border-[#DFCCB2] bg-[#FFFCF7] p-6 md:p-8 shadow-storybook text-center mb-6">
          <p className="text-2xl md:text-3xl font-extrabold text-[#3D2C1E] leading-snug">
            {question.content || '(Chưa nhập nội dung câu hỏi)'}
          </p>

          {question.imageUrl && (
            <div className="mt-5 flex justify-center">
              <img
                src={question.imageUrl}
                alt="Minh họa câu hỏi"
                className="max-h-48 rounded-2xl border border-[#E5D5BE] object-contain shadow-sm"
              />
            </div>
          )}
        </div>

        {/* 4 Pastel Answer Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
          {options.map((opt) => {
            const isCorrect = question.correctAnswer === opt.key;
            const style = OPTION_STYLES[opt.key];

            return (
              <div
                key={opt.key}
                className={`flex items-center gap-4 rounded-2xl border-2 p-5 transition-all ${
                  showCorrect
                    ? isCorrect
                      ? 'bg-[#C7D9B7]/85 border-[#3B6E45] ring-2 ring-[#A9C295]'
                      : 'bg-[#F5E9D5]/45 border-[#E5D5BE] opacity-50'
                    : `${style.bg} ${style.border}`
                }`}
              >
                <div
                  className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-xl font-extrabold shadow-sm ${
                    showCorrect && isCorrect
                      ? 'bg-[#3B6E45] text-[#FFF9EE]'
                      : style.badge
                  }`}
                >
                  {opt.key}
                </div>
                <div className="flex-1 text-left">
                  <p className={`text-lg md:text-xl font-bold ${style.text}`}>
                    {opt.text}
                  </p>
                </div>
                {showCorrect && isCorrect && (
                  <CheckCircle2 className="w-7 h-7 text-[#3B6E45] shrink-0" />
                )}
              </div>
            );
          })}
        </div>

        {showCorrect && (question.explanation || question.bibleVerse) && (
          <div className="rounded-2xl border border-[#A7C192] bg-[#C7D9B7]/45 p-5 space-y-2">
            {question.explanation && (
              <div className="flex items-start gap-2.5 text-[#223B1E]">
                <Sparkles className="w-5 h-5 text-[#3B6E45] shrink-0 mt-0.5" />
                <p className="text-base font-bold">{question.explanation}</p>
              </div>
            )}
            {question.bibleVerse && (
              <div className="flex items-center gap-2 text-sm font-bold text-[#284A24] pl-7">
                <BookOpen className="w-4 h-4" />
                <span>Nguồn / Trích dẫn: {question.bibleVerse}</span>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
