
import { AppState, WidgetType, RenderType, Role, User, Theme } from '../types';

const STORAGE_KEY = 'nexus_lab_v2';
const USER_KEY = 'nexus_lab_user';
const RUNTIME_KEY_PREFIX = 'nexus_runtime_';

// Simple hash for demo purposes (replace with bcrypt/argon2 in real backend)
const simpleHash = (str: string) => {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash = hash & hash; // Convert to 32bit integer
  }
  return hash.toString(16);
};

const DEFAULT_THEMES: Theme[] = [
  {
    id: 'theme-carbon',
    name: 'Carbon Dark (Default)',
    colors: {
      primary: '#4285F4',
      background: '#161616',
      surface: '#262626',
      border: '#393939',
      text: '#f4f4f4',
      textMuted: '#a1a1a1'
    },
    canvasBackground: '#161616',
    canvasDotColor: '#333333',
    borderRadius: 'rounded-none',
    customCss: ''
  },
  {
    id: 'theme-light',
    name: 'Nexus Light',
    colors: {
      primary: '#2563eb',
      background: '#f3f4f6',
      surface: '#ffffff',
      border: '#e5e7eb',
      text: '#111827',
      textMuted: '#6b7280'
    },
    canvasBackground: '#e5e7eb',
    canvasDotColor: '#cbd5e1',
    borderRadius: 'rounded-md',
    customCss: ''
  }
];

// Initial default state
const DEFAULT_STATE: AppState = {
  config: {
    title: 'NEXUS_LAB',
    corsProxy: '',
    logoUrl: '',
    allowUnsafeEval: false,
    activeThemeId: 'theme-carbon',
    themes: DEFAULT_THEMES,
    showCanvasDots: true
  },
  activePageId: 'p-1',
  isLocked: false,
  users: [
    { username: 'admin', password: simpleHash('admin'), role: Role.ADMIN },
    { username: 'viewer', password: simpleHash('123'), role: Role.VIEWER },
    { username: 'editor', password: simpleHash('123'), role: Role.EDITOR }
  ],
  pages: [
    { id: 'p-1', name: 'Home', widgetIds: ['w-1', 'w-2', 'w-3'], allowedRoles: [Role.ADMIN, Role.EDITOR, Role.VIEWER] },
    { id: 'p-2', name: 'Server Specs', widgetIds: ['w-4', 'w-5', 'w-6'], allowedRoles: [Role.ADMIN] }
  ],
  widgets: {
    'w-1': {
      id: 'w-1',
      type: WidgetType.CLOCK,
      title: 'Local Time',
      config: { x: 20, y: 20, w: 300, h: 200 }
    },
    'w-2': {
      id: 'w-2',
      type: WidgetType.UNIVERSAL,
      title: 'Mock Server Load',
      config: { 
        sourceType: 'static',
        renderType: 'area',
        x: 340, y: 20, w: 600, h: 300,
        chartColor: '#4285F4' 
      }
    },
    'w-3': {
      id: 'w-3',
      type: WidgetType.AI_CHAT,
      title: 'Assistant',
      config: { 
        x: 960, y: 20, w: 350, h: 500,
        enableContextAwareness: true,
        aiEndpoint: 'https://api.openai.com/v1/chat/completions',
        aiModel: 'gpt-3.5-turbo',
        aiSystemPrompt: 'You are a helpful home lab assistant.'
      }
    },
    'w-4': {
      id: 'w-4',
      type: WidgetType.UNIVERSAL,
      title: 'CPU Usage',
      config: { 
        x: 20, y: 240, w: 300, h: 200, 
        renderType: RenderType.GAUGE, 
        sourceType: 'static', 
        chartColor: '#FBBC05',
        unit: '%',
        maxValue: 100 
      }
    },
    'w-5': {
      id: 'w-5',
      type: WidgetType.UNIVERSAL,
      title: 'Storage /var/lib',
      config: { 
        x: 20, y: 460, w: 600, h: 150, 
        renderType: RenderType.PROGRESS, 
        sourceType: 'static', 
        chartColor: '#EA4335',
        unit: '%',
        maxValue: 100 
      }
    },
    'w-6': {
      id: 'w-6',
      type: WidgetType.NOTE,
      title: 'Scratchpad',
      config: { x: 640, y: 460, w: 300, h: 200 },
      content: { text: 'To-do list for server maintenance...' }
    }
  }
};

export const storageService = {
  getState: (sanitizeForExport = false): AppState => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const state = JSON.parse(stored);
        
        // --- Migrations ---
        if (!state.users) state.users = DEFAULT_STATE.users;
        if (!state.config.themes) {
          state.config.themes = DEFAULT_THEMES;
          state.config.activeThemeId = 'theme-carbon';
        }
        if (state.config.showCanvasDots === undefined) state.config.showCanvasDots = true;
        
        // Canvas Coordinates Migration
        // If a widget doesn't have x/y/w/h, assign them based on a layout grid
        let nextX = 20;
        let nextY = 20;
        const colWidth = 320;
        const rowHeight = 250;
        const maxWidth = 1600;

        Object.values(state.widgets).forEach((w: any) => {
          if (w.config) {
             // Basic size defaults if missing
             if (w.config.w === undefined) {
                // Approximate conversion from Grid classes if present
                if (w.config.width && typeof w.config.width === 'string') {
                   const span = parseInt(w.config.width.replace('col-span-', '')) || 3;
                   w.config.w = span * 100;
                } else {
                   w.config.w = 300;
                }
             }
             if (w.config.h === undefined) {
                 if (w.config.height === 'h-32') w.config.h = 128;
                 else if (w.config.height === 'h-64') w.config.h = 256;
                 else if (w.config.height === 'h-96') w.config.h = 384;
                 else if (w.config.height && w.config.height.startsWith('h-[')) {
                     // try parse 'h-[32rem]'
                     w.config.h = 400; 
                 } else {
                    w.config.h = 250;
                 }
             }

             // Position assignment if missing
             if (w.config.x === undefined || w.config.y === undefined) {
                w.config.x = nextX;
                w.config.y = nextY;
                
                nextX += w.config.w + 20;
                if (nextX > maxWidth) {
                  nextX = 20;
                  nextY += rowHeight + 20;
                }
             }
          }
        });

        if (sanitizeForExport) {
           // Strip sensitive data
           const cleanWidgets = { ...state.widgets };
           Object.keys(cleanWidgets).forEach(k => {
             const w = { ...cleanWidgets[k] };
             if (w.config) {
               w.config = { ...w.config };
               delete w.config.authPassword;
               delete w.config.authToken;
               delete w.config.aiApiKey;
             }
             cleanWidgets[k] = w;
           });
           
           // Strip users passwords
           const cleanUsers = state.users.map((u: User) => ({ username: u.username, role: u.role }));
           
           return { ...state, widgets: cleanWidgets, users: cleanUsers };
        }

        return state;
      }
      return DEFAULT_STATE;
    } catch (e) {
      console.error('Failed to load state', e);
      return DEFAULT_STATE;
    }
  },

  saveState: (state: AppState) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      console.error("Storage Quota Exceeded. Failed to save state.", e);
      alert("Warning: Storage Full. Some settings may not be saved.");
    }
  },

  // Auth
  login: (username: string, password: string): User | null => {
    const state = storageService.getState();
    const hashed = simpleHash(password);
    
    // Check hash or legacy plain text (migration fallback)
    const user = state.users.find(u => 
      u.username === username && (u.password === hashed || u.password === password)
    );
    
    if (user) {
      const authenticatedUser = { ...user, isAuthenticated: true };
      const { password, ...safeUser } = authenticatedUser;
      localStorage.setItem(USER_KEY, JSON.stringify(safeUser));
      return safeUser as User;
    }
    return null;
  },

  getUser: (): User | null => {
    const stored = localStorage.getItem(USER_KEY);
    return stored ? JSON.parse(stored) : null;
  },

  logout: () => {
    localStorage.removeItem(USER_KEY);
  },

  // Runtime State Persistence (History, Logs)
  saveRuntimeState: (widgetId: string, data: any) => {
    try {
      // Limit data size before saving to prevent crashes
      let payload = data;
      if (Array.isArray(data)) {
        // Keep last 50 items max
        if (data.length > 50) payload = data.slice(-50);
      }
      
      localStorage.setItem(`${RUNTIME_KEY_PREFIX}${widgetId}`, JSON.stringify(payload));
    } catch (e) {
      // Quota exceeded or error
      console.warn('Failed to save runtime state (Quota Exceeded)', e);
    }
  },

  loadRuntimeState: (widgetId: string) => {
     try {
       const stored = localStorage.getItem(`${RUNTIME_KEY_PREFIX}${widgetId}`);
       return stored ? JSON.parse(stored) : null;
     } catch (e) {
       return null;
     }
  },

  checkAccess: (userRole: Role | undefined, allowedRoles?: Role[]) => {
    if (!allowedRoles || allowedRoles.length === 0) return true;
    if (!userRole) return false;
    return allowedRoles.includes(userRole);
  },
  
  hashPassword: (pwd: string) => simpleHash(pwd)
};
