import React from 'react';
import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '@/app/App';
import { db } from '@/database/db';
import { useGameStore, DEFAULT_GAME_SETTINGS } from '@/stores/gameStore';
import { useQuizStore } from '@/stores/quizStore';

describe('Integration Test – Full Flow: Tạo bộ câu hỏi → Thêm câu hỏi → Lưu → Bắt đầu chơi → Hiện câu hỏi → Chờ thiếu nhi trả lời → Công bố đáp án → Chuyển câu → Hoàn thành', () => {
  beforeEach(async () => {
    localStorage.clear();
    await db.quizzes.clear();
    await db.questions.clear();
    await db.customCategories.clear();
    await db.kvStore.clear();
    useGameStore.getState().exitGame();
    useGameStore.getState().updateSettings(DEFAULT_GAME_SETTINGS);
    useQuizStore.getState().setSearchQuery('');
    useQuizStore.getState().setSelectedCategory('Tất cả');
    await useQuizStore.getState().initialize();
  });

  it('Thực hiện trọn vẹn luồng sử dụng của Giáo lý viên và Thiếu nhi từ đầu đến cuối', async () => {
    const user = userEvent.setup({ delay: null });
    render(<App />);

    // 1. Trang chủ tải xong và hiển thị bộ câu hỏi mẫu
    await waitFor(() => {
      expect(
        screen.getAllByText('Bé tìm hiểu về Chúa Giêsu').length
      ).toBeGreaterThan(0);
    });

    // 2. Mở Bộ câu hỏi và tạo bộ mới
    await user.click(screen.getByTestId('nav-quizzes'));
    const createButtons = await screen.findAllByRole('button', {
      name: /Tạo bộ câu hỏi mới/i,
    });
    await user.click(createButtons[0]);

    // 3. Nhập thông tin Bộ câu hỏi mới
    const titleInput = await screen.findByLabelText(/Tên bộ câu hỏi/i);
    await user.clear(titleInput);
    await user.type(titleInput, 'Đố vui Giáo lý Khai Tâm');

    // 4. Nhập Câu hỏi số 1
    const q1Content = screen.getByLabelText(/Nội dung câu hỏi/i);
    await user.type(q1Content, 'Chúa Giêsu đã sinh ra tại thành phố nào?');

    await user.type(screen.getByLabelText(/Nội dung đáp án A/i), 'Thành Bêlem');
    await user.type(screen.getByLabelText(/Nội dung đáp án B/i), 'Thành Nadarét');
    await user.type(screen.getByLabelText(/Nội dung đáp án C/i), 'Thành Giêrusalem');
    await user.type(screen.getByLabelText(/Nội dung đáp án D/i), 'Thành Cana');

    await user.click(screen.getByRole('button', { name: /Chọn A làm đáp án đúng/i }));

    // 5. Thêm Câu hỏi số 2
    await user.click(screen.getByRole('button', { name: /Thêm câu hỏi mới/i }));

    const q2Content = screen.getByLabelText(/Nội dung câu hỏi/i);
    await user.type(q2Content, 'Mẹ của Chúa Giêsu tên là gì?');
    await user.type(screen.getByLabelText(/Nội dung đáp án A/i), 'Bà Êlisabét');
    await user.type(screen.getByLabelText(/Nội dung đáp án B/i), 'Đức Trinh Nữ Maria');
    await user.type(screen.getByLabelText(/Nội dung đáp án C/i), 'Thánh Mađalêna');
    await user.type(screen.getByLabelText(/Nội dung đáp án D/i), 'Thánh Têrêsa');

    await user.click(screen.getByRole('button', { name: /Chọn B làm đáp án đúng/i }));

    // 6. Bấm "Lưu & Chơi ngay" -> Mở hộp thoại cài đặt trò chơi
    await user.click(screen.getByRole('button', { name: /Lưu & Chơi ngay/i }));

    await waitFor(() => {
      expect(
        screen.getByText(/Đố vui giáo lý ABCD/i)
      ).toBeInTheDocument();
    });

    // 7. Bấm "Bắt đầu trình chiếu (2 câu)"
    await user.click(
      screen.getByRole('button', { name: /^Bắt đầu$/i })
    );

    // 8. Màn hình chơi hiện Câu hỏi số 1
    await waitFor(() => {
      expect(screen.getByTestId('presentation-question-content')).toHaveTextContent(
        'Chúa Giêsu đã sinh ra tại thành phố nào?'
      );
    });

    // Đảm bảo đáp án đúng CHƯA bị lộ trước khi Giáo lý viên công bố
    expect(screen.queryByTestId('correct-indicator-A')).not.toBeInTheDocument();

    // 9. Chờ thiếu nhi trả lời: Giáo lý viên đánh dấu lựa chọn của em (chọn A)
    await user.click(screen.getByTestId('answer-option-A'));
    expect(
      screen.getByText(/Đang đánh dấu lựa chọn của em: Đáp án A/i)
    ).toBeInTheDocument();
    expect(screen.queryByTestId('correct-indicator-A')).not.toBeInTheDocument();

    // 10. Giáo lý viên bấm "Hiện đáp án" trên thanh điều khiển
    await user.click(screen.getByTestId('btn-reveal-answer-main'));

    // Lúc này đáp án đúng A mới hiện dấu tick và thông báo chúc mừng
    expect(screen.getByTestId('correct-indicator-A')).toBeInTheDocument();
    expect(screen.getByText(/Chính xác! Giỏi quá!/i)).toBeInTheDocument();

    // 11. Giáo lý viên bấm "Tiếp tục"
    await user.click(screen.getByTestId('btn-next-question-main'));

    // Hiện câu hỏi số 2, trạng thái câu 1 đã được reset sạch sẽ
    await waitFor(() => {
      expect(screen.getByTestId('presentation-question-content')).toHaveTextContent(
        'Mẹ của Chúa Giêsu tên là gì?'
      );
    });
    expect(screen.queryByTestId('correct-indicator-A')).not.toBeInTheDocument();
    expect(screen.queryByTestId('correct-indicator-B')).not.toBeInTheDocument();

    // Giả sử ở câu 2, em thiếu nhi chọn nhầm đáp án A (trong khi B mới đúng)
    await user.click(screen.getByTestId('answer-option-A'));
    await user.click(screen.getByTestId('btn-reveal-answer-main'));

    expect(screen.getByTestId('correct-indicator-B')).toBeInTheDocument();
    expect(
      screen.getByText(/Chúng mình cùng học thêm nhé!/i)
    ).toBeInTheDocument();

    // 12. Bấm "Hoàn thành bài học"
    await user.click(screen.getByTestId('btn-next-question-main'));

    // 13. Màn hình chúc mừng hoàn thành hiển thị đầy đủ
    await waitFor(() => {
      expect(
        screen.getByText(
          /Chúc mừng các em đã hoàn thành hành trình khám phá giáo lý!/i
        )
      ).toBeInTheDocument();
    });
    expect(
      screen.getByText(/Đã học 2 câu giáo lý bổ ích!/i)
    ).toBeInTheDocument();
  });

  it('Trang trò chơi chỉ cho bắt đầu ABCD', async () => {
    const user = userEvent.setup({ delay: null });
    render(<App />);
    await user.click(screen.getByTestId('nav-games'));
    expect(await screen.findByText('Đố vui giáo lý ABCD')).toBeInTheDocument();
    expect(screen.queryByText('Lật ô bí mật')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Bắt đầu trình chiếu' }));
    await waitFor(() => expect(screen.getByTestId('presentation-question-content')).toBeInTheDocument());
    expect(useGameStore.getState().settings.gameMode).toBe('classic-quiz');
  });
});
