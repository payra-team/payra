"""Simple Payra AI chat — separate from human conversations."""

from __future__ import annotations

from PySide6.QtCore import Qt, Signal
from PySide6.QtGui import QKeyEvent, QTextOption
from PySide6.QtWidgets import (
    QFrame,
    QHBoxLayout,
    QLabel,
    QMessageBox,
    QPushButton,
    QScrollArea,
    QSizePolicy,
    QTextEdit,
    QToolButton,
    QVBoxLayout,
    QWidget,
)

from payra.services import ai as ai_service
from payra.ui.effects import apply_card_shadow
from payra.ui.widgets.loading import run_busy


class _Bubble(QFrame):
    def __init__(self, text: str, *, outgoing: bool, parent: QWidget | None = None) -> None:
        super().__init__(parent)
        self.setAttribute(Qt.WA_StyledBackground, True)
        self.setMaximumWidth(520)
        bg = "#E6DFFF" if outgoing else "#FFFFFF"
        self.setStyleSheet(
            f"QFrame {{ background: {bg}; border-radius: 14px; border: 1px solid #E8E4F2; }}"
        )
        lay = QVBoxLayout(self)
        lay.setContentsMargins(12, 10, 12, 10)
        label = QLabel(text)
        label.setWordWrap(True)
        label.setTextInteractionFlags(Qt.TextSelectableByMouse)
        label.setStyleSheet(
            "background: transparent; border: none; color: #1C1730; font-size: 14px;"
        )
        lay.addWidget(label)


class _AiInput(QTextEdit):
    """Growing composer — Enter sends, Shift+Enter newline (same as chat)."""

    send_requested = Signal()

    def __init__(self, parent: QWidget | None = None) -> None:
        super().__init__(parent)
        self.setObjectName("ComposerInput")
        self.setPlaceholderText("Message Payra AI…")
        self.setToolTip("Enter to send · Shift+Enter for new line")
        self.setAcceptRichText(False)
        self.setWordWrapMode(QTextOption.WrapAtWordBoundaryOrAnywhere)
        self.setVerticalScrollBarPolicy(Qt.ScrollBarAlwaysOff)
        self.setHorizontalScrollBarPolicy(Qt.ScrollBarAlwaysOff)
        self.setSizePolicy(QSizePolicy.Expanding, QSizePolicy.Minimum)
        self.setMinimumHeight(40)
        self.setMaximumHeight(130)
        self.textChanged.connect(self._fit_height)
        self._fit_height()

    def _fit_height(self) -> None:
        doc = self.document()
        doc.setTextWidth(max(self.viewport().width(), 100))
        h = int(doc.size().height()) + 18
        self.setFixedHeight(max(40, min(130, h)))

    def keyPressEvent(self, event: QKeyEvent) -> None:  # noqa: N802
        if event.key() in (Qt.Key_Return, Qt.Key_Enter) and not (
            event.modifiers() & Qt.ShiftModifier
        ):
            self.send_requested.emit()
            event.accept()
            return
        super().keyPressEvent(event)

    def plain(self) -> str:
        return self.toPlainText().strip()


class AiPane(QWidget):
    """Dedicated AI assistant surface (nav → Payra AI)."""

    closed_to_chats = Signal()

    def __init__(self, parent: QWidget | None = None) -> None:
        super().__init__(parent)
        self.setObjectName("AiPane")
        self._busy = False
        self._history: list[ai_service.AiMessage] = ai_service.load_history()

        root = QVBoxLayout(self)
        root.setContentsMargins(18, 14, 18, 14)
        root.setSpacing(12)

        header = QHBoxLayout()
        titles = QVBoxLayout()
        titles.setSpacing(2)
        title = QLabel("Payra AI")
        title.setObjectName("ChatHeaderName")
        sub = QLabel("Free Gemini tier · answers stay on this device")
        sub.setObjectName("ChatHeaderStatus")
        sub.setStyleSheet("color: #8B849C; font-size: 12px;")
        titles.addWidget(title)
        titles.addWidget(sub)
        header.addLayout(titles, stretch=1)

        clear = QToolButton()
        clear.setText("Clear")
        clear.setToolTip("Clear local AI history")
        clear.setCursor(Qt.PointingHandCursor)
        clear.setStyleSheet(
            "QToolButton { border: none; color: #7B61FF; font-size: 13px; padding: 8px; }"
            "QToolButton:hover { color: #5A45C8; }"
        )
        clear.clicked.connect(self._clear)
        header.addWidget(clear)
        root.addLayout(header)

        note = QLabel(
            "Uses Google’s free Gemini quota only. If the daily free limit is used up, "
            "Payra shows a message — it will not bill you from this app."
        )
        note.setWordWrap(True)
        note.setStyleSheet(
            "color: #6B6578; font-size: 12px; background: #F7F5FC; "
            "border-radius: 10px; padding: 10px 12px;"
        )
        root.addWidget(note)

        well = QFrame()
        well.setObjectName("MessageArea")
        well.setAttribute(Qt.WA_StyledBackground, True)
        well_lay = QVBoxLayout(well)
        well_lay.setContentsMargins(8, 8, 8, 8)

        self._scroll = QScrollArea()
        self._scroll.setWidgetResizable(True)
        self._scroll.setFrameShape(QFrame.NoFrame)
        self._scroll.setHorizontalScrollBarPolicy(Qt.ScrollBarAlwaysOff)
        self._host = QWidget()
        self._thread = QVBoxLayout(self._host)
        self._thread.setContentsMargins(4, 8, 4, 12)
        self._thread.setSpacing(8)
        self._thread.addStretch()
        self._scroll.setWidget(self._host)
        well_lay.addWidget(self._scroll)
        root.addWidget(well, stretch=1)

        composer = QFrame()
        composer.setObjectName("ComposerBar")
        composer.setAttribute(Qt.WA_StyledBackground, True)
        apply_card_shadow(composer, blur=16, y=3, alpha=24)
        row = QHBoxLayout(composer)
        row.setContentsMargins(12, 10, 12, 10)
        row.setSpacing(10)
        row.setAlignment(Qt.AlignBottom)

        input_wrap = QFrame()
        input_wrap.setObjectName("ComposerInputWrap")
        input_wrap.setAttribute(Qt.WA_StyledBackground, True)
        input_row = QHBoxLayout(input_wrap)
        input_row.setContentsMargins(12, 4, 6, 4)
        input_row.setSpacing(4)
        input_row.setAlignment(Qt.AlignBottom)

        self._input = _AiInput()
        self._input.send_requested.connect(self._on_send)
        input_row.addWidget(self._input, stretch=1)
        row.addWidget(input_wrap, stretch=1)

        self._send = QPushButton("➤")
        self._send.setObjectName("SendButton")
        self._send.setToolTip("Send")
        self._send.setCursor(Qt.PointingHandCursor)
        self._send.clicked.connect(self._on_send)
        row.addWidget(self._send, 0, Qt.AlignBottom)
        root.addWidget(composer)

        self._rebuild_thread()
        if not ai_service.is_ready():
            self._append_system(
                "Add GEMINI_API_KEY to your local .env (uncomment the line), "
                "then fully quit and restart Payra."
            )

    def _append_system(self, text: str) -> None:
        wrap = QHBoxLayout()
        wrap.addStretch()
        label = QLabel(text)
        label.setWordWrap(True)
        label.setAlignment(Qt.AlignCenter)
        label.setMaximumWidth(420)
        label.setStyleSheet(
            "color: #8B849C; font-size: 12px; padding: 8px; background: transparent;"
        )
        wrap.addWidget(label)
        wrap.addStretch()
        host = QWidget()
        host.setLayout(wrap)
        self._thread.insertWidget(self._thread.count() - 1, host)

    def _append_bubble(self, text: str, *, outgoing: bool) -> None:
        row = QHBoxLayout()
        row.setContentsMargins(0, 0, 0, 0)
        bubble = _Bubble(text, outgoing=outgoing)
        if outgoing:
            row.addStretch()
            row.addWidget(bubble, 0, Qt.AlignRight)
        else:
            row.addWidget(bubble, 0, Qt.AlignLeft)
            row.addStretch()
        host = QWidget()
        host.setLayout(row)
        host.setSizePolicy(QSizePolicy.Expanding, QSizePolicy.Maximum)
        self._thread.insertWidget(self._thread.count() - 1, host)
        bar = self._scroll.verticalScrollBar()
        bar.setValue(bar.maximum())

    def _rebuild_thread(self) -> None:
        while self._thread.count() > 1:
            item = self._thread.takeAt(0)
            if item.widget():
                item.widget().deleteLater()
        if not self._history:
            self._append_system("Ask anything — study tips, explanations, or quick ideas.")
            return
        for msg in self._history:
            self._append_bubble(msg.text, outgoing=(msg.role == "user"))

    def _clear(self) -> None:
        if (
            QMessageBox.question(self, "Clear AI chat", "Delete local Payra AI history on this PC?")
            != QMessageBox.Yes
        ):
            return
        ai_service.clear_history()
        self._history = []
        self._rebuild_thread()

    def _set_sending(self, sending: bool) -> None:
        self._busy = sending
        self._input.setEnabled(not sending)
        self._send.setEnabled(not sending)
        self._send.setText("…" if sending else "➤")
        self._input.setPlaceholderText(
            "Thinking…" if sending else "Message Payra AI…"
        )

    def _on_send(self) -> None:
        if self._busy:
            return
        text = self._input.plain()
        if not text:
            return
        self._input.clear()
        self._input._fit_height()
        self._append_bubble(text, outgoing=True)
        prior = list(self._history)
        self._history.append(ai_service.AiMessage(role="user", text=text))
        self._set_sending(True)

        def work():
            return ai_service.ask(text, history=prior)

        def ok(answer: str) -> None:
            self._set_sending(False)
            self._history.append(ai_service.AiMessage(role="model", text=answer))
            ai_service.save_history(self._history)
            self._append_bubble(answer, outgoing=False)
            self._input.setFocus()

        def fail(err: str) -> None:
            self._set_sending(False)
            ai_service.save_history(self._history)
            title = "Payra AI"
            lower = err.lower()
            if "daily" in lower or "free daily" in lower:
                title = "Free limit reached"
            elif "rate limit" in lower or "busy" in lower:
                title = "Slow down"
            elif "api key" in lower or "gemini" in lower:
                title = "API key needed"
            QMessageBox.information(self.window(), title, err)
            self._input.setFocus()

        run_busy(
            self.window() or self,
            "Thinking…",
            work,
            on_success=ok,
            on_error=fail,
            wait_cursor=False,
        )
