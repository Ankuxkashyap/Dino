import { create } from "zustand";
import type {
  WorkspaceConfig,
  ChatMessage,
  ProposedEdit,
} from "@ai-agent/shared-types";
import {
  registerWorkspace,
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

interface ChatState {
  // workspace
  workspace: WorkspaceConfig | null;
  workspaceLoading: boolean;
  workspaceError: string | null;

  // chat
  sessionId: string | null;
  messages: ChatMessage[];
  progress: ChatProgressEvent | null; // latest progress event, for a status line
  isSending: boolean;
  chatError: string | null;

  // edits
  proposedEdits: ProposedEdit[];
  editActionLoading: Record<string, boolean>; // editId -> in-flight

  // actions
  createWorkspace: (rootPath: string, name: string) => Promise<void>;
  setSessionId: (sessionId: string) => void;

  sendChatMessage: (workspaceId: string, message: string) => Promise<void>;
  // for socket-driven updates
  handleProgress: (event: ChatProgressEvent) => void;
  handleFinal: (result: {
    reply: ChatMessage;
    proposedEdits: ProposedEdit[];
  }) => void;
  handleSocketError: (message: string) => void;

  //   approveEdit: (editId: string) => Promise<void>;
  discardEdit: (editId: string) => Promise<void>;

  reset: () => void;
}

const initialState = {
  workspace: null,
  workspaceLoading: false,
  workspaceError: null,

  sessionId: null,
  messages: [],
  progress: null,
  isSending: false,
  chatError: null,

  proposedEdits: [],
  editActionLoading: {},
};

export const useChatStore = create<ChatState>((set, get) => ({
  ...initialState,

  createWorkspace: async (rootPath, name) => {
    set({ workspaceLoading: true, workspaceError: null });
    try {
      const workspace = await registerWorkspace(rootPath, name);
      set({ workspace, workspaceLoading: false });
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
    set((state) => ({
      messages: [...state.messages, result.reply],
      proposedEdits: [...state.proposedEdits, ...result.proposedEdits],
      isSending: false,
      progress: null,
    }));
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
