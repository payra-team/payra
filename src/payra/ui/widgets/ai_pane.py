"""Simple Payra AI chat — separate from human conversations."""

from __future__ import annotations

from PySide6.QtCore import Qt, Signal
from PySide6.QtGui import QTextOption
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
        row = QHBoxLayout(composer)
        row.setContentsMargins(12, 10, 12, 10)
        row.setSpacing(10)

        self._input = QTextEdit()
        self._input.setObjectName("ComposerInput")
        self._input.setPlaceholderText("Ask Payra AI…")
        self._input.setAcceptRichText(False)
        self._input.setFixedHeight(44)
        self._input.setWordWrapMode(QTextOption.WrapAtWordBoundaryOrAnywhere)
        row.addWidget(self._input, stretch=1)

        self._send = QPushButton("Ask")
        self._send.setObjectName("SendButton")
        self._send.setCursor(Qt.PointingHandCursor)
        self._send.setMinimumWidth(72)
        self._send.clicked.connect(self._on_send)
        row.addWidget(self._send)
        root.addWidget(composer)

        self._rebuild_thread()
        if not ai_service.is_ready():
            self._append_system(
                "Add GEMINI_API_KEY to your local .env to enable Payra AI "
                "(free Google AI Studio key)."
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

    def _on_send(self) -> None:
        if self._busy:
            return
        text = self._input.toPlainText().strip()
        if not text:
            return
        self._input.clear()
        self._append_bubble(text, outgoing=True)
        prior = list(self._history)
        self._history.append(ai_service.AiMessage(role="user", text=text))
        self._busy = True
        self._send.setEnabled(False)
        self._send.setText("…")

        def work():
            return ai_service.ask(text, history=prior)

        def ok(answer: str) -> None:
            self._busy = False
            self._send.setEnabled(True)
            self._send.setText("Ask")
            self._history.append(ai_service.AiMessage(role="model", text=answer))
            ai_service.save_history(self._history)
            self._append_bubble(answer, outgoing=False)

        def fail(err: str) -> None:
            self._busy = False
            self._send.setEnabled(True)
            self._send.setText("Ask")
            # Roll back the optimistic user turn if the call failed hard mid-flight
            # (keep it in UI so they can retry contextually via history).
            ai_service.save_history(self._history)
            title = "Payra AI"
            if "daily" in err.lower() or "free daily" in err.lower():
                title = "Free limit reached"
            elif "rate limit" in err.lower():
                title = "Slow down"
            elif "api key" in err.lower() or "GEMINI" in err:
                title = "API key needed"
            QMessageBox.information(self.window(), title, err)

        run_busy(
            self.window() or self,
            "Thinking…",
            work,
            on_success=ok,
            on_error=fail,
            wait_cursor=False,
        )
