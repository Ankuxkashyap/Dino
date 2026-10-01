import { create } from "zustand";
import type { WorkspaceConfig, ChatMessage, ProposedEdit } from "@ai-agent/shared-types";
import {
  registerWorkspace,
  listWorkspaces,
  sendMessage,
  applyEdit,
  rejectEdit,
} from "@/lib/apis/api"; // adjust path to your api file

// Mirrors ChatProgressEvent from ChatService — adjust if the shape differs
export interface ChatProgressEvent {
  turn: number;
  status: "thinking" | "tool_call" | "final_answer" | "token";
  detail?: string;
}

export interface ChatSessionPreview {
  sessionId: string;
  workspaceId: string;
  title: string;
  messages: ChatMessage[];
  proposedEdits: ProposedEdit[];
}

interface ChatState {
  // workspace
  workspace: WorkspaceConfig | null;
  workspaces: WorkspaceConfig[];
  workspaceLoading: boolean;
  workspaceError: string | null;

  // chat
  sessionId: string | null;
  messages: ChatMessage[];
  chats: ChatSessionPreview[];
  progress: ChatProgressEvent | null; // latest progress event, for a status line
  isSending: boolean;
  chatError: string | null;

  // edits
  proposedEdits: ProposedEdit[];
  editActionLoading: Record<string, boolean>; // editId -> in-flight

  // actions
  createWorkspace: (rootPath: string, name: string) => Promise<void>;
  loadWorkspaces: () => Promise<void>;
  selectWorkspace: (workspace: WorkspaceConfig) => void;
  startNewChat: () => void;
  selectChat: (sessionId: string) => void;
  pushUserMessage: (message: string) => void;
  approveEdit: (editId: string, workspaceId: string) => Promise<void>;
  setSessionId: (sessionId: string) => void;

  sendChatMessage: (workspaceId: string, message: string) => Promise<void>;
  // for socket-driven updates
  handleProgress: (event: ChatProgressEvent) => void;
  handleFinal: (result: { reply: ChatMessage; proposedEdits: ProposedEdit[] }) => void;
  handleSocketError: (message: string) => void;

  //   approveEdit: (editId: string) => Promise<void>;
  discardEdit: (editId: string) => Promise<void>;

  reset: () => void;
}

const initialState = {
  workspace: null,
  workspaces: [],
  workspaceLoading: false,
  workspaceError: null,

  sessionId: null,
  messages: [],
  chats: [],
  progress: null,
  isSending: false,
  chatError: null,

  proposedEdits: [],
  editActionLoading: {},
};

export const useChatStore = create<ChatState>((set, get) => ({
  ...initialState,

  loadWorkspaces: async () => {
    try {
      const workspaces = await listWorkspaces();
      set((state) => {
        const workspace =
          state.workspace && workspaces.some((item) => item.id === state.workspace?.id)
            ? state.workspace
            : (workspaces[0] ?? null);
        if (!workspace || workspace.id === state.workspace?.id) return { workspaces, workspace };
        const sessionId = crypto.randomUUID();
        return {
          workspaces,
          workspace,
          sessionId,
          messages: [],
          proposedEdits: [],
          chats: [
            {
              sessionId,
              workspaceId: workspace.id,
              title: "New chat",
              messages: [],
              proposedEdits: [],
            },
            ...state.chats,
          ],
        };
      });
    } catch (err) {
      set({ workspaceError: (err as Error).message });
    }
  },

  selectWorkspace: (workspace) => {
    const sessionId = crypto.randomUUID();
    set((state) => ({
      workspace,
      workspaceError: null,
      sessionId,
      messages: [],
      proposedEdits: [],
      chats: [
        {
          sessionId,
          workspaceId: workspace.id,
          title: "New chat",
          messages: [],
          proposedEdits: [],
        },
        ...state.chats,
      ],
      chatError: null,
      progress: null,
      isSending: false,
    }));
  },

  startNewChat: () =>
    set((state) => {
      if (!state.workspace) return {};
      const sessionId = crypto.randomUUID();
      return {
        sessionId,
        messages: [],
        proposedEdits: [],
        chats: [
          {
            sessionId,
            workspaceId: state.workspace.id,
            title: "New chat",
            messages: [],
            proposedEdits: [],
          },
          ...state.chats,
        ],
        chatError: null,
        progress: null,
        isSending: false,
      };
    }),

  selectChat: (sessionId) =>
    set((state) => {
      const chat = state.chats.find((item) => item.sessionId === sessionId);
      if (!chat) return {};
      return {
        sessionId,
        messages: chat.messages,
        proposedEdits: chat.proposedEdits,
        chatError: null,
        progress: null,
        isSending: false,
      };
    }),

  pushUserMessage: (content) =>
    set((state) => {
      const message = {
        id: crypto.randomUUID(),
        role: "user",
        content,
        createdAt: new Date().toISOString(),
      } satisfies ChatMessage;
      const messages = [...state.messages, message];
      return {
        messages,
        chats: state.chats.map((chat) =>
          chat.sessionId === state.sessionId
            ? {
                ...chat,
                title: chat.title === "New chat" ? content.slice(0, 32) : chat.title,
                messages,
              }
            : chat,
        ),
        isSending: true,
        chatError: null,
        progress: null,
      };
    }),

  approveEdit: async (editId, workspaceId) => {
    set((state) => ({ editActionLoading: { ...state.editActionLoading, [editId]: true } }));
    try {
      await applyEdit({ editId, workspaceId });
      set((state) => ({
        proposedEdits: state.proposedEdits.filter((edit) => edit.id !== editId),
        chats: state.chats.map((chat) =>
          chat.sessionId === state.sessionId
            ? { ...chat, proposedEdits: chat.proposedEdits.filter((edit) => edit.id !== editId) }
            : chat,
        ),
        editActionLoading: { ...state.editActionLoading, [editId]: false },
      }));
    } catch (err) {
      set((state) => ({
        chatError: (err as Error).message,
        editActionLoading: { ...state.editActionLoading, [editId]: false },
      }));
    }
  },

  createWorkspace: async (rootPath, name) => {
    set({ workspaceLoading: true, workspaceError: null });
    try {
      const workspace = await registerWorkspace(rootPath, name);
      const sessionId = crypto.randomUUID();
      set((state) => ({
        workspace,
        workspaces: [workspace, ...state.workspaces.filter((item) => item.id !== workspace.id)],
        workspaceLoading: false,
        sessionId,
        messages: [],
        proposedEdits: [],
        chats: [
          {
            sessionId,
            workspaceId: workspace.id,
            title: "New chat",
            messages: [],
            proposedEdits: [],
          },
        ],
        chatError: null,
        progress: null,
        isSending: false,
      }));
    } catch (err) {
      set({
        workspaceError: (err as Error).message,
        workspaceLoading: false,
      });
    }
  },

  setSessionId: (sessionId) => set({ sessionId }),

  // Used for the plain-HTTP (non-socket) path: fire the request and wait
  // for the full response, same as sendMessage in your api.ts
  sendChatMessage: async (workspaceId, message) => {
    const { sessionId } = get();
    if (!sessionId) {
      set({ chatError: "No active session" });
      return;
    }

    set({ isSending: true, chatError: null, progress: null });

    // optimistic user message
    const userMessage: ChatMessage = {
      id: crypto.randomUUID(),
      role: "user",
      content: message,
      createdAt: new Date().toISOString(),
    };
    set((state) => ({ messages: [...state.messages, userMessage] }));

    try {
      const result = await sendMessage({ workspaceId, sessionId, message });
      set((state) => ({
        messages: [...state.messages, result.reply],
        proposedEdits: [...state.proposedEdits, ...result.proposedEdits],
        isSending: false,
        progress: null,
      }));
    } catch (err) {
      set({ chatError: (err as Error).message, isSending: false });
    }
  },

  // Called from your socket "progress" listener
  handleProgress: (event) => {
    set({ progress: event, isSending: true });
  },

  // Called from your socket "final" listener
  handleFinal: (result) => {
    set((state) => {
      const messages = [...state.messages, result.reply];
      const proposedEdits = [...state.proposedEdits, ...result.proposedEdits];
      return {
        messages,
        proposedEdits,
        chats: state.chats.map((chat) =>
          chat.sessionId === state.sessionId ? { ...chat, messages, proposedEdits } : chat,
        ),
        isSending: false,
        progress: null,
      };
    });
  },

  // Called from your socket "error" listener
  handleSocketError: (message) => {
    set({ chatError: message, isSending: false, progress: null });
  },

  //   approveEdit: async (editId) => {
  //     set((state) => ({
  //       editActionLoading: { ...state.editActionLoading, [editId]: true },
  //     }));
  //     try {
  //       await applyEdit({ editId });
  //       set((state) => ({
  //         proposedEdits: state.proposedEdits.filter((e) => e.id !== editId),
  //         editActionLoading: { ...state.editActionLoading, [editId]: false },
  //       }));
  //     } catch (err) {
  //       set((state) => ({
  //         chatError: (err as Error).message,
  //         editActionLoading: { ...state.editActionLoading, [editId]: false },
  //       }));
  //     }
  //   },

  discardEdit: async (editId) => {
    set((state) => ({
      editActionLoading: { ...state.editActionLoading, [editId]: true },
    }));
    try {
      await rejectEdit(editId);
      set((state) => ({
        proposedEdits: state.proposedEdits.filter((e) => e.id !== editId),
        chats: state.chats.map((chat) =>
          chat.sessionId === state.sessionId
            ? { ...chat, proposedEdits: chat.proposedEdits.filter((edit) => edit.id !== editId) }
            : chat,
        ),
        editActionLoading: { ...state.editActionLoading, [editId]: false },
      }));
    } catch (err) {
      set((state) => ({
        chatError: (err as Error).message,
        editActionLoading: { ...state.editActionLoading, [editId]: false },
      }));
    }
  },

  reset: () => set(initialState),
}));
