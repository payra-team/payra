# Payra — Feature cycles (`FEATURE_CYCLES.md`)

SDP viva / teammate guide — how each feature flows through the code.

Use this file when a teacher asks: *“You implemented X — how does it work? Show me the code cycle.”*  
Walk **UI → MainWindow → service → database (or external API)** and point to the files below.

---

## 0. Big picture (say this first)

| Layer | Where | Job |
|-------|--------|-----|
| **UI** | `src/payra/ui/…` (PySide6) | Buttons, lists, composer, dialogs |
| **Shell** | `src/payra/ui/windows/main_window.py` | Connects signals → services, holds in-memory chats |
| **Services** | `src/payra/services/…` | Auth, chat, storage, realtime, AI |
| **Config** | `src/payra/config.py` + project `.env` | `SUPABASE_URL`, `SUPABASE_ANON_KEY`, optional `GEMINI_API_KEY` |
| **Database** | Supabase Postgres + Auth + Storage + Realtime | Tables, RLS, RPCs, buckets |

**Stack one-liner:** Desktop messenger in **Python + PySide6**, backend **Supabase** (Auth, Postgres, Realtime, Storage). Payra AI uses **Gemini free tier** via `httpx` (not stored in Supabase).

**Live vs demo:** If `.env` has real Supabase keys → live DB. If not → local/demo mode (`~/.payra/`, fake contacts). Check with `python scripts/check_env.py`.

```text
[User clicks / types]
        ↓
   UI widget signal
        ↓
   MainWindow slot (run_busy / background)
        ↓
   services/*.py  →  Supabase client (PostgREST / Auth / Storage / Realtime)
        ↓
   Postgres tables + RLS   (or Gemini HTTPS for AI)
        ↓
   UI updates (list / bubble / dialog)
```

---

## 1. Chat list search (top of Recent Chats)

**Teacher prompt:** *“How does search above the conversation list work?”*

### Cycle

1. User types in the search box on `ChatListPanel`.
2. `textChanged` fires → `MainWindow._on_search_changed`.
3. Query is stored; `_filtered()` keeps chats whose **name / preview / initials** match.
4. `chat_list.set_conversations(...)` redraws the list.

**Important (honest viva answer):** Search is **client-side** on conversations already loaded into memory by `list_conversations()`. It does **not** run a SQL `ILIKE` on every keystroke. Data still originally comes from Supabase membership + conversations.

### Code map

| Step | File | Symbol |
|------|------|--------|
| Search box | `src/payra/ui/widgets/chat_list.py` | `ChatListPanel.search` |
| Wire signal | `src/payra/ui/windows/main_window.py` | `search.textChanged` → `_on_search_changed` |
| Filter | same | `_filtered()` |
| Load chats (DB) | `src/payra/services/chat.py` | `list_conversations()` |

```167:172:src/payra/ui/widgets/chat_list.py
        self.search = QLineEdit()
        self.search.setObjectName("SearchField")
        self.search.setPlaceholderText("Search people & groups…")
        self.search.setClearButtonEnabled(True)
        self.search.setToolTip("Filter chats by name or last message preview")
```

```98:98:src/payra/ui/windows/main_window.py
        self.chat_list.search.textChanged.connect(self._on_search_changed)
```

```544:575:src/payra/ui/windows/main_window.py
    def _on_search_changed(self, text: str) -> None:
        """Filter Recent Chats as the user types (client-side on loaded conversations)."""
        self._search_query = (text or "").strip().lower()
        self.chat_list.set_conversations(self._filtered())
        ...
    def _filtered(self) -> list[Conversation]:
        items = list(self._conversations.values())
        ...
        if query:
            items = [
                c
                for c in items
                if query in (c.name or "").lower()
                or query in (c.preview or "").lower()
                or query in (c.initials or "").lower()
            ]
        return items
```

**DB side (how the list was filled earlier):**

```480:504:src/payra/services/chat.py
def list_conversations() -> list[Conversation]:
    """Conversations for the current user, newest activity first."""
    ...
    mine = (
        client.table("conversation_members")
        .select("*")
        .eq("user_id", me)
        .execute()
    )
    ...
    convs = (
        client.table("conversations")
        .select("*")
        .in_("id", conv_ids)
        .order("updated_at", desc=True)
        .execute()
    )
```

**Tables:** `conversation_members` → `conversations` (+ last message / profiles for title & preview).

---

## 2. Login / register

**Teacher prompt:** *“Show authentication from UI to Supabase.”*

### Cycle

1. `AuthWindow` login/register pages collect email + password.
2. `run_busy` calls `auth_service.login` / `register`.
3. Live: Supabase Auth `sign_in_with_password` / `sign_up`; profile row in `profiles` (usually via signup trigger).
4. Session kept in memory + tokens under `~/.payra/supabase_session.json`.
5. `main.py` `AppController` swaps to `MainWindow` when session exists.

| Step | File | Symbol |
|------|------|--------|
| Gate | `src/payra/main.py` | `AppController` |
| UI | `src/payra/ui/windows/auth_window.py` | `_LoginPage._submit`, `_RegisterPage._submit` |
| Service | `src/payra/services/auth.py` | `login`, `register` |
| Client | `src/payra/services/supabase_client.py` | `get_client`, token save |
| DB | Supabase Auth + `profiles` | |

```327:348:src/payra/services/auth.py
def login(email: str, password: str) -> SessionUser:
    ...
    if supabase_ready():
        ...
            response = client.auth.sign_in_with_password(
                {"email": mail, "password": password}
            )
            session_user = _session_from_auth_response(response)
        ...
        _session = session_user
        return session_user
```

---

## 3. Open a chat + load messages (pagination)

**Teacher prompt:** *“What happens when I click a conversation?”*

### Cycle

1. `ChatListPanel` emits `conversation_selected(id)`.
2. `MainWindow._open_conversation` shows shimmer, calls `chat_service.get_conversation`.
3. `get_conversation` → `load_messages` (page size 40) + members/media; `mark_read` updates `conversation_members.last_read_at`.
4. `ChatPane.show_conversation` builds bubbles.
5. Scroll near top → `load_older_requested` → `load_older_messages(before=created_at)`.

| Step | File | Symbol |
|------|------|--------|
| Click row | `chat_list.py` | `conversation_selected` |
| Open | `main_window.py` | `_open_conversation` |
| Load | `chat.py` | `get_conversation`, `load_messages`, `mark_read` |
| Older page | `chat_pane.py` + `main_window.py` | `load_older_requested`, `_load_older_messages` |

```598:620:src/payra/ui/windows/main_window.py
    def _open_conversation(self, conversation_id: str) -> None:
        ...
        def work():
            loaded = chat_service.get_conversation(cid)
            if loaded:
                chat_service.mark_read(cid)
            return loaded
```

```314:337:src/payra/services/chat.py
def load_messages(
    conversation_id: str,
    *,
    limit: int = MESSAGE_PAGE_SIZE,
    before: str | None = None,
) -> tuple[list[Message], bool]:
    ...
    query = (
        client.table("messages")
        .select("*")
        .eq("conversation_id", conversation_id)
        .order("created_at", desc=True)
        .limit(limit + 1)
    )
    if before:
        query = query.lt("created_at", before)
```

**Table:** `messages` (RLS: members of that conversation can select/insert).

---

## 4. Send a text message

**Teacher prompt:** *“Trace send from the composer to the database.”*

### Cycle

1. Composer Enter/Send → `ChatPane._emit_send` → `send_requested(text, reply_to_id)`.
2. `MainWindow._on_send` → `chat_service.send_message(...)`.
3. Insert into `messages` (`conversation_id`, `sender_id`, `content`, optional `image_path`, `reply_to_id`).
4. UI appends bubble; Realtime notifies other devices.

```1028:1036:src/payra/ui/widgets/chat_pane.py
    def _emit_send(self) -> None:
        text = self._input.plain()
        if not text:
            return
        reply_id = self._reply_to.id if self._reply_to else ""
        ...
        self.send_requested.emit(text, reply_id or "")
```

```621:635:src/payra/services/chat.py
    payload: dict[str, Any] = {
        "conversation_id": conversation_id,
        "sender_id": me,
        "content": text,
        "image_path": image_path,
    }
    reply_id = (reply_to_id or "").strip() or None
    if reply_id:
        payload["reply_to_id"] = reply_id
    result = client.table("messages").insert(payload).execute()
    ...
    mark_read(conversation_id)
```

**Table:** `messages`. Trigger updates `conversations.updated_at` so the chat jumps to the top of the list.

---

## 5. Reply + jump to original message

**Teacher prompt:** *“How does reply work, and how do you scroll to the quoted message?”*

### Cycle

1. Right-click bubble → WhatsApp-style popup → **Reply** → reply bar above composer (`set_reply_target`).
2. Send includes `reply_to_id` (see §4).
3. Bubble shows green quote strip; click strip → `jump_to_message` → `scroll_to_message` (loads older pages if needed) + flash highlight.

| Step | File | Symbol |
|------|------|--------|
| Menu / quote | `chat_pane.py` | `_MessageActionsPopup`, `_on_reply_preview_click` |
| Jump | `chat_pane.py` | `scroll_to_message` |
| Schema | `supabase/migrations/20261130153000_message_reply_and_reactions.sql` | `messages.reply_to_id` |

```3:4:supabase/migrations/20261130153000_message_reply_and_reactions.sql
ALTER TABLE public.messages
  ADD COLUMN IF NOT EXISTS reply_to_id uuid REFERENCES public.messages(id) ON DELETE SET NULL;
```

```967:982:src/payra/ui/widgets/chat_pane.py
    def scroll_to_message(self, message_id: str) -> None:
        """Scroll the thread to a message (e.g. tapped reply quote) and flash it."""
        ...
            if self._has_more and not self._loading_older:
                self._pending_jump_id = message_id
                self._loading_older = True
                self.load_older_requested.emit()
```

---

## 6. Message reactions

**Teacher prompt:** *“Where are emoji reactions stored?”*

### Cycle

1. Popup emoji or chip click → `react_requested(message_id, emoji)`.
2. `MainWindow._on_react` → `set_message_reaction` (toggle same emoji = delete; else upsert).
3. Table `message_reactions` (`message_id`, `user_id`, `emoji`), one row per user per message.
4. Realtime on `message_reactions` updates chips for others.

```194:228:src/payra/services/chat.py
def set_message_reaction(message_id: str, emoji: str) -> list[MessageReaction]:
    ...
    if current == emoji:
        client.table("message_reactions").delete()...
    else:
        client.table("message_reactions").upsert({...}).execute()
```

**Migration / RLS:** same file `20261130153000_message_reply_and_reactions.sql` — select if conversation member; insert/update/delete only own `user_id`.

---

## 7. New chat (1:1 DM)

**Teacher prompt:** *“How do you start a direct conversation?”*

1. Nav **New chat** → `NewChatDialog` → pick profile.
2. `chat_service.start_direct(user_id, first_message)`.
3. RPC **`get_or_create_direct_conversation`** finds or creates `conversations` + two `conversation_members`.
4. Optional first `send_message`; then `get_conversation` for UI.

```659:666:src/payra/services/chat.py
def start_direct(other_user_id: str, first_message: str = "") -> Conversation:
    result = _rpc_call(
        "get_or_create_direct_conversation",
        {"other_user_id": other_user_id},
    )
```

**Directory of people:** `list_directory()` → `profiles` excluding me.

---

## 8. New group + add members

1. Nav **New group** → title + members → `create_group` → RPC **`create_group_conversation`**.
2. Later, detail panel **Add members** → `add_members` → RPC **`add_group_members`**.
3. Roles via `set_group_member_role` / remove via `remove_group_member` (admin rules + RLS).

```678:684:src/payra/services/chat.py
def create_group(title: str, member_ids: list[str]) -> Conversation:
    result = _rpc_call(
        "create_group_conversation",
        {"group_title": title, "member_ids": member_ids},
    )
```

**Tables:** `conversations` (`type = group`), `conversation_members` (`role` admin/member).  
**SQL notes:** `supabase/migrations/20261126230500_group_roles_avatar_member_add.sql` and harden migrations.

---

## 9. Realtime incoming message

**Teacher prompt:** *“How do messages appear without refresh?”*

1. On live login, `MainWindow` calls `realtime_service.start_messages_listener()`.
2. Background thread + `AsyncRealtimeClient` subscribes to Postgres changes.
3. INSERT on `messages` → Qt signal → `_handle_realtime_message` → append bubble / unread + sound.

```150:158:src/payra/services/realtime.py
    for channel_name, table in (
        ("payra-messages", "messages"),
        ("payra-conversations", "conversations"),
        ("payra-members", "conversation_members"),
        ("payra-reactions", "message_reactions"),
    ):
```

```250:280:src/payra/ui/windows/main_window.py
    def _handle_realtime_message(...):
        ...
        msg = chat_service.row_to_message(record, me_id)
        ...
        if is_active:
            conv.messages.append(msg)
            self.chat_pane.append_message(msg)
```

---

## 10. Payra AI (Gemini free tier)

**Teacher prompt:** *“Is AI part of the chat database? How do you avoid cost?”*

**Answer:** AI is a **separate screen** (nav → Payra AI). History is local (`~/.payra/ai_history.json`). Calls Google Gemini HTTPS with `GEMINI_API_KEY` from `.env`. Caps tokens/history; on free quota 429 shows a friendly dialog — **no billing path in the app**.

| Step | File | Symbol |
|------|------|--------|
| Show pane | `main_window.py` | `_on_section("ai")`, `_show_ai_mode` |
| UI | `ui/widgets/ai_pane.py` | `AiPane._on_send` |
| API | `services/ai.py` | `ask` |
| Key | `config.py` | `gemini_api_key`, `gemini_model` |

```169:187:src/payra/services/ai.py
    url = (
        f"https://generativelanguage.googleapis.com/v1beta/models/"
        f"{model}:generateContent"
    )
    params = {"key": gemini_api_key()}
    ...
            response = client.post(url, params=params, json=payload)
```

---

## 11. Profile photo upload

1. Nav **You** → `MyProfileDialog` → change photo.
2. `storage_service.upload_avatar` → bucket **`avatars`**, path `{user_id}/avatar.webp` (Pillow optimize).
3. `auth.update_avatar_url` → `profiles.avatar_url`.

**Group photos:** `upload_group_avatar` + RPC `set_group_avatar` (folder `groups/{conversation_id}/`).

---

## Quick “where is X?” index

| Topic | Start here |
|-------|------------|
| App entry | `src/payra/main.py` |
| Theme / widths | `src/payra/ui/theme.py` |
| Styles | `src/payra/ui/styles/app.qss` |
| Models | `src/payra/models/demo_data.py` |
| Schema SQL | `supabase/migrations/` |
| Setup | `README.md`, `docs/TEAMMATE_SETUP.md`, `docs/SUPABASE_SETUP.md` |
| Packaging | `docs/PACKAGING.md` |

---

## Viva tips

1. Always draw the **three layers** (UI → service → DB/API) on the board first.
2. Say whether the feature is **live Supabase**, **local demo**, or **external API** (AI).
3. For search: say **client-side filter on already-fetched conversations**; list itself comes from `conversation_members` + `conversations`.
4. For security: desktop uses **anon key only** + **RLS**; never put `service_role` in the app; Gemini key stays in gitignored `.env`.
5. For realtime: WebSocket subscription ≠ HTTP polling; UI updates from change handlers.

---

*SDP-2 · Payra team — keep this file updated when you add a feature.*
