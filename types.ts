
export enum WidgetType {
  CLOCK = 'CLOCK',
  NOTE = 'NOTE',
  AI_CHAT = 'AI_CHAT',
  UNIVERSAL = 'UNIVERSAL',
  EXECUTE = 'EXECUTE',
  IFRAME = 'IFRAME',
  IMAGE = 'IMAGE',
  LINK = 'LINK'
}

export enum RenderType {
  LINE = 'line',
  BAR = 'bar',
  AREA = 'area',
  METRIC = 'metric', // Legacy
  CALLOUT = 'callout',
  LIST = 'list',
  JSON = 'json',
  STATUS = 'status',
  GAUGE = 'gauge',
  PROGRESS = 'progress',
  TEMPLATE = 'template'
}

export enum Role {
  ADMIN = 'ADMIN',
  EDITOR = 'EDITOR',
  VIEWER = 'VIEWER'
}

export interface WidgetConfig {
  // Canvas Coordinates (Pixels)
  x?: number;
  y?: number;
  w?: number;
  h?: number;
  zIndex?: number;

  // Data Source Config
  sourceType?: 'static' | 'api' | 'event';
  endpoint?: string;
  refreshInterval?: number;
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  headers?: string; 
  body?: string; 
  
  // Authentication Config
  authType?: 'none' | 'basic' | 'bearer' | 'apiKey';
  authUsername?: string;
  authPassword?: string;
  authToken?: string; 
  authHeaderName?: string; 

  // Event Chaining
  listenId?: string; 
  broadcastId?: string; 
  enableContextAwareness?: boolean;
  webhookUrl?: string;

  // AI Chat Config
  aiEndpoint?: string;
  aiModel?: string;
  aiApiKey?: string;
  aiSystemPrompt?: string;

  // Iframe / Image / Link Config
  iframeUrl?: string;
  imageUrl?: string;
  linkUrl?: string;

  // Data Mapping & Transformation
  dataKey?: string; 
  jsTransform?: string; 
  xAxisKey?: string;
  yAxisKey?: string;
  
  // Visual Config
  title?: string;
  icon?: string;
  enableHistory?: boolean;
  historyLimit?: number;
  hideHeader?: boolean; // New: Auto-hide header when locked

  // Styling
  renderType?: RenderType | string;
  chartColor?: string;
  textColor?: string;
  backgroundColor?: string;
  fontSize?: 'text-xs' | 'text-sm' | 'text-base' | 'text-lg' | 'text-xl' | 'text-2xl' | 'text-4xl' | 'text-6xl';
  textAlign?: 'text-left' | 'text-center' | 'text-right';
  listLimit?: number; 
  templateString?: string; 
  
  // Custom Styling Overrides
  customBorderRadius?: string; // e.g. '16px'
  customBorderColor?: string;  // e.g. '#ff0000'
  customBorderWidth?: string;  // e.g. '2px'

  // Gauge/Progress limits
  minValue?: number;
  maxValue?: number;
  unit?: string;

  // Status Indicator Config
  successMatch?: string; 
  errorMatch?: string;   

  // Action Config (Execute Widget)
  buttonLabel?: string;

  // Security
  allowedRoles?: Role[];
  
  // Legacy Grid Props (Deprecated but kept for type safety during migration)
  width?: string;
  height?: string;
  colSpan?: number;
  pixelHeight?: number;
  
  [key: string]: any;
}

export interface WidgetData {
  id: string;
  type: WidgetType;
  title: string;
  config: WidgetConfig;
  content?: any;
}

export interface Page {
  id: string;
  name: string;
  widgetIds: string[]; 
  allowedRoles?: Role[];
}

export interface Theme {
  id: string;
  name: string;
  colors: {
    primary: string;
    background: string;
    surface: string;
    border: string;
    text: string;
    textMuted: string;
  };
  // Canvas Customization
  canvasBackground?: string;
  canvasDotColor?: string;
  
  borderRadius: string; // 'rounded-none', 'rounded-lg', etc.
  customCss: string;    // Raw CSS string
}

export interface AppConfig {
  title: string;
  corsProxy?: string; 
  logoUrl?: string;
  
  // Security Settings
  allowUnsafeEval?: boolean; // Required to run jsTransform
  
  // Theming
  activeThemeId: string;
  themes: Theme[];
  showCanvasDots?: boolean;
  
  // Legacy fields for migration support (optional)
  themeColor?: string;
  sidebarColor?: string;
  borderRadius?: string;
}

export interface User {
  username: string;
  password?: string; // Stored as hash
  role: Role;
  isAuthenticated?: boolean;
}

export interface AppState {
  config: AppConfig;
  pages: Page[];
  widgets: Record<string, WidgetData>; 
  activePageId: string;
  isLocked: boolean;
  users: User[];
}

export interface Manifest {
  id: string;
  name: string;
  version: string;
  description: string;
  entry_point: string;
}

// Shared props for widget components
export interface WidgetProps {
  data: WidgetData;
  corsProxy?: string;
  borderRadius?: string;
  allowUnsafeEval?: boolean;
  onUpdate: (id: string, updates: any) => void;
}
