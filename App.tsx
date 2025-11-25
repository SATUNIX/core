
import React, { useState, useEffect, useRef } from 'react';
import { DndContext, useDraggable, useSensor, useSensors, PointerSensor, DragOverlay, DragEndEvent } from '@dnd-kit/core';
import { CSS } from '@dnd-kit/utilities';
import { storageService } from './services/storageService';
import { AppState, WidgetData, WidgetType, Role, Page, User, Theme, RenderType, WidgetConfig } from './types';
import { UniversalWidget, ClockWidget, NoteWidget, ExecuteWidget, AIChatWidget, IframeWidget, ImageWidget, LinkWidget } from './components/Widgets';
import { WIDGET_PRESETS } from './services/presets';

// --- Icons (SVG Placeholders) ---
const IconDrag = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4"><circle cx="9" cy="12" r="1" /><circle cx="9" cy="5" r="1" /><circle cx="9" cy="19" r="1" /><circle cx="15" cy="12" r="1" /><circle cx="15" cy="5" r="1" /><circle cx="15" cy="19" r="1" /></svg>;
const IconCopy = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4"><rect x="9" y="9" width="13" height="13" rx="2" ry="2" /><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" /></svg>;
const IconSettings = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4"><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" /></svg>;
const IconX = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>;
const IconLock = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4"><rect x="3" y="11" width="18" height="11" rx="2" ry="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></svg>;
const IconUnlock = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4"><rect x="3" y="11" width="18" height="11" rx="2" ry="2" /><path d="M7 11V7a5 5 0 0 1 9.9-1" /></svg>;
const IconPage = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /><line x1="16" y1="13" x2="8" y2="13" /><line x1="16" y1="17" x2="8" y2="17" /><polyline points="10 9 9 9 8 9" /></svg>;
const IconTrash = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4"><polyline points="3 6 5 6 21 6" /><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" /></svg>;
const IconUser = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" /></svg>;
const IconMenu = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4"><line x1="3" y1="12" x2="21" y2="12" /><line x1="3" y1="6" x2="21" y2="6" /><line x1="3" y1="18" x2="21" y2="18" /></svg>;
const IconPlus = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4"><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>;
const IconZoomIn = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4"><circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" /><line x1="11" y1="8" x2="11" y2="14" /><line x1="8" y1="11" x2="14" y2="11" /></svg>;
const IconZoomOut = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4"><circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" /><line x1="8" y1="11" x2="14" y2="11" /></svg>;
const IconGrid = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4"><rect x="3" y="3" width="7" height="7" /><rect x="14" y="3" width="7" height="7" /><rect x="14" y="14" width="7" height="7" /><rect x="3" y="14" width="7" height="7" /></svg>;

// --- Type definitions for props ---
interface CanvasWidgetProps {
  widget: WidgetData;
  isLocked: boolean;
  corsProxy?: string;
  borderRadius?: string;
  allowUnsafeEval?: boolean;
  onRemove: (id: string) => void;
  onEdit: (id: string) => void;
  onUpdate: (id: string, updates: any) => void;
  onClone: (id: string) => void;
  bringToFront: (id: string) => void;
}

interface SidebarProps {
  isOpen: boolean;
  setIsOpen: (v: boolean) => void;
  pages: Page[];
  activePageId: string;
  isLocked: boolean;
  user: User | null;
  onToggleLock: () => void;
  onSelectPage: (id: string) => void;
  onAddPage: () => void;
  onDeletePage: (id: string) => void;
  onLogout: () => void;
  onOpenSettings: () => void;
}

const CanvasWidget: React.FC<CanvasWidgetProps> = ({ widget, isLocked, corsProxy, borderRadius, allowUnsafeEval, onRemove, onEdit, onUpdate, onClone, bringToFront }) => {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: widget.id,
    disabled: isLocked,
    data: { x: widget.config.x, y: widget.config.y }
  });

  const [localDim, setLocalDim] = useState({ w: widget.config.w || 300, h: widget.config.h || 200 });

  useEffect(() => {
    setLocalDim({ w: widget.config.w || 300, h: widget.config.h || 200 });
  }, [widget.config.w, widget.config.h]);

  const x = (widget.config.x || 0) + (transform ? transform.x : 0);
  const y = (widget.config.y || 0) + (transform ? transform.y : 0);

  const style: React.CSSProperties = {
    transform: CSS.Translate.toString({ x, y, scaleX: 1, scaleY: 1 }),
    position: 'absolute',
    top: 0,
    left: 0,
    width: localDim.w,
    height: localDim.h,
    zIndex: isDragging ? 9999 : (widget.config.zIndex || 1),
  };
  
  // Radius calculation
  const getRadius = () => {
    if (widget.config.customBorderRadius) return widget.config.customBorderRadius;
    if (borderRadius === 'rounded-md') return '6px';
    if (borderRadius === 'rounded-lg') return '8px';
    if (borderRadius === 'rounded-full') return '24px';
    return '0px';
  };
  const finalRadius = getRadius();
  
  // Custom Border Logic
  const customBorderColor = widget.config.customBorderColor || 'var(--nexus-border)';
  const customBorderWidth = widget.config.customBorderWidth || '1px';

  // Header Auto-Hide Logic
  const headerClass = widget.config.hideHeader && isLocked
    ? 'absolute top-0 left-0 right-0 z-40 opacity-0 group-hover:opacity-100 transition-opacity duration-200 bg-black/80 backdrop-blur-md'
    : 'relative z-30 bg-carbon-gray100 border-b border-carbon-gray80';

  const handleResizeStart = (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    const startX = e.clientX;
    const startY = e.clientY;
    const startW = localDim.w;
    const startH = localDim.h;

    const onMove = (mv: MouseEvent) => {
      const newW = Math.max(100, startW + (mv.clientX - startX));
      const newH = Math.max(100, startH + (mv.clientY - startY));
      setLocalDim({ w: newW, h: newH });
    };

    const onUp = (mv: MouseEvent) => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
      const finalW = Math.max(100, startW + (mv.clientX - startX));
      const finalH = Math.max(100, startH + (mv.clientY - startY));
      onUpdate(widget.id, { w: finalW, h: finalH });
    };

    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  const renderContent = () => {
    const props = { data: widget, corsProxy, allowUnsafeEval, onUpdate };
    switch (widget.type) {
      case WidgetType.CLOCK: return <ClockWidget {...props} />;
      case WidgetType.UNIVERSAL: return <UniversalWidget {...props} />;
      case WidgetType.EXECUTE: return <ExecuteWidget {...props} />;
      case WidgetType.NOTE: return <NoteWidget {...props} />;
      case WidgetType.AI_CHAT: return <AIChatWidget {...props} />;
      case WidgetType.IFRAME: return <IframeWidget {...props} />;
      case WidgetType.IMAGE: return <ImageWidget {...props} />;
      case WidgetType.LINK: return <LinkWidget {...props} />;
      default: return <div className="p-4 text-red-500">Unknown Widget</div>;
    }
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`nexus-widget group font-mono select-none`}
      onMouseDown={() => bringToFront(widget.id)}
    >
      {/* 
        LAYER 1: The Content Container (Clipped) 
        This holds the actual background and content.
      */}
      <div 
        className="absolute inset-0 overflow-hidden flex flex-col bg-carbon-gray90"
        style={{ borderRadius: finalRadius }}
      >
        {/* Header */}
        <div 
           className={`flex items-center justify-between px-3 py-1 shrink-0 h-8 ${headerClass}`}
           style={{
             borderBottomColor: customBorderColor,
             borderTopLeftRadius: finalRadius,
             borderTopRightRadius: finalRadius
           }}
        >
          <div className="flex items-center gap-2 overflow-hidden w-full">
             {!isLocked && (
               <div {...attributes} {...listeners} className="touch-none cursor-move text-carbon-gray60 hover:text-white p-1">
                 <IconDrag />
               </div>
             )}
            <span className="text-[10px] font-bold uppercase tracking-wider text-carbon-gray60 truncate flex-1 leading-none pt-0.5">
              {widget.title}
            </span>
          </div>
          
          {/* Header Controls - High Z-Index to ensure clickability */}
          <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity pl-2 relative z-50">
            <button onClick={() => onClone(widget.id)} className="text-carbon-gray60 hover:text-white p-1" title="Clone"><IconCopy /></button>
            <button onClick={() => onEdit(widget.id)} className="text-carbon-gray60 hover:text-white p-1" title="Settings"><IconSettings /></button>
            {!isLocked && <button onClick={() => onRemove(widget.id)} className="text-carbon-gray60 hover:text-google-red p-1" title="Remove"><IconX /></button>}
          </div>
        </div>
        
        {/* Content */}
        <div className="flex-1 overflow-hidden relative bg-carbon-gray90">
          {renderContent()}
        </div>
      </div>

      {/* 
        LAYER 2: The Border Overlay (Unclipped, On Top)
        This sits ON TOP of everything (z-50) but lets clicks pass through.
        It guarantees the border is never covered by content.
      */}
      <div 
        className="absolute inset-0 pointer-events-none z-50 group-hover:border-google-blue transition-colors duration-200"
        style={{ 
          borderRadius: finalRadius,
          borderWidth: customBorderWidth,
          borderColor: customBorderColor,
          borderStyle: 'solid'
        }}
      />

      {/* 
        LAYER 3: Resize Handle (On Top of Border)
      */}
      {!isLocked && (
          <div 
            onMouseDown={handleResizeStart}
            className="absolute -bottom-1 -right-1 w-6 h-6 cursor-nwse-resize z-[60] flex items-center justify-center opacity-0 group-hover:opacity-100"
          >
             <div className="w-2 h-2 border-r border-b border-google-blue" />
          </div>
      )}
    </div>
  );
};

const Sidebar: React.FC<SidebarProps> = ({ 
  isOpen, setIsOpen, pages, activePageId, isLocked, user, onToggleLock, onSelectPage, onAddPage, onDeletePage, onLogout, onOpenSettings
}) => {
  return (
    <>
      {isOpen && <div className="fixed inset-0 bg-black/60 z-40 backdrop-blur-sm" onClick={() => setIsOpen(false)} />}
      
      <div 
        className={`nexus-sidebar fixed inset-y-0 left-0 w-72 bg-carbon-gray90 border-r border-carbon-gray80 z-50 transform transition-transform duration-300 ${isOpen ? 'translate-x-0' : '-translate-x-full'}`}
        // Inherit global radius for sidebar container if desired, typically standard square for full height sidebar.
      >
        <div className="h-full flex flex-col font-mono text-sm">
          <div className="h-12 flex items-center justify-between px-4 border-b border-carbon-gray80 bg-carbon-gray100">
            <span className="font-bold tracking-widest text-xs uppercase">System Nav</span>
            <button onClick={() => setIsOpen(false)} className="hover:text-white"><IconX /></button>
          </div>
          
          <div className="flex-1 overflow-y-auto p-4 space-y-6">
             <div className="p-3 bg-black/30 border border-white/5 flex items-center gap-3">
               <div className="p-2 bg-carbon-gray80 rounded-full"><IconUser /></div>
               <div>
                  <div className="text-xs text-gray-400 uppercase">Operator</div>
                  <div className="font-bold text-google-blue">{user?.username}</div>
               </div>
             </div>

            <div>
               <div className="text-[10px] font-bold text-gray-500 uppercase mb-3 tracking-widest">Dashboard Control</div>
               {user?.role === Role.ADMIN ? (
                 <button 
                    onClick={onToggleLock} 
                    className={`w-full flex items-center gap-2 px-3 py-3 text-xs uppercase font-bold border transition-colors ${isLocked ? 'border-google-blue text-google-blue bg-blue-900/10' : 'border-carbon-gray80 text-gray-300 hover:bg-carbon-gray80'}`}
                 >
                   {isLocked ? <><IconLock /> Interface Locked</> : <><IconUnlock /> Interface Editable</>}
                 </button>
               ) : (
                 <div className="text-xs text-gray-500 px-2 italic">Read Only Access</div>
               )}

              <div className="text-[10px] font-bold text-gray-500 uppercase mb-3 mt-6 tracking-widest">Pages</div>
              <ul className="space-y-1">
                {pages.map(p => (
                  <li key={p.id} className="group flex items-center justify-between hover:bg-white/5 pr-2 transition-colors">
                    <button 
                      onClick={() => { onSelectPage(p.id); setIsOpen(false); }}
                      className={`flex-1 text-left px-3 py-2 text-xs uppercase font-bold truncate flex items-center gap-2 ${p.id === activePageId ? 'text-google-blue border-l-2 border-google-blue pl-2.5' : 'text-gray-400'}`}
                    >
                      {p.name}
                    </button>
                    {pages.length > 1 && !isLocked && user?.role === Role.ADMIN && (
                      <button onClick={() => onDeletePage(p.id)} className="text-gray-600 hover:text-google-red p-1" title="Delete Page">
                        <IconTrash />
                      </button>
                    )}
                  </li>
                ))}
              </ul>
              {!isLocked && user?.role === Role.ADMIN && (
                <button onClick={onAddPage} className="w-full mt-3 py-2 border border-dashed border-gray-700 text-gray-500 text-xs hover:border-google-blue hover:text-google-blue transition-colors uppercase">
                  + Create Page
                </button>
              )}
            </div>
          </div>

          <div className="p-4 border-t border-carbon-gray80 space-y-1">
            <button onClick={() => { onOpenSettings(); setIsOpen(false); }} className="w-full flex items-center gap-2 px-3 py-2 text-xs uppercase font-bold text-gray-400 hover:text-white hover:bg-white/5">
              <IconSettings /> System Settings
            </button>
            <button onClick={onLogout} className="w-full text-left px-3 py-2 text-xs uppercase font-bold text-google-red hover:bg-red-900/10">
              Terminate Session
            </button>
          </div>
        </div>
      </div>
    </>
  );
};

const SettingsView: React.FC<{
  appState: AppState;
  onImport: (json: string) => void;
  onUpdateConfig: (cfg: any) => void;
  onUpdateUsers: (users: User[]) => void;
  onClose: () => void;
  currentUser?: User;
}> = ({ appState, onImport, onUpdateConfig, onUpdateUsers, onClose, currentUser }) => {
  const [activeTab, setActiveTab] = useState('general');
  const [importText, setImportText] = useState('');
  
  const [title, setTitle] = useState(appState.config.title);
  const [proxyUrl, setProxyUrl] = useState(appState.config.corsProxy || '');
  const [logoUrl, setLogoUrl] = useState(appState.config.logoUrl || '');
  const [allowUnsafeEval, setAllowUnsafeEval] = useState(appState.config.allowUnsafeEval || false);
  const [showCanvasDots, setShowCanvasDots] = useState(appState.config.showCanvasDots !== false);
  
  const [activeThemeId, setActiveThemeId] = useState(appState.config.activeThemeId);
  const [themes, setThemes] = useState<Theme[]>(appState.config.themes || []);
  const [editingTheme, setEditingTheme] = useState<Theme | null>(
    themes.find(t => t.id === activeThemeId) ? JSON.parse(JSON.stringify(themes.find(t => t.id === activeThemeId))) : null
  );
  
  // Apply border radius from active theme to modal container
  const activeThemeObj = appState.config.themes.find(t => t.id === appState.config.activeThemeId);
  const modalRadius = activeThemeObj?.borderRadius === 'rounded-full' ? '24px' : 
                      activeThemeObj?.borderRadius === 'rounded-lg' ? '8px' : 
                      activeThemeObj?.borderRadius === 'rounded-md' ? '6px' : '0px';

  const [newUserUser, setNewUserUser] = useState('');
  const [newUserPass, setNewUserPass] = useState('');
  const [newUserRole, setNewUserRole] = useState(Role.VIEWER);

  useEffect(() => {
    const t = themes.find(th => th.id === activeThemeId);
    if (t) setEditingTheme(JSON.parse(JSON.stringify(t)));
  }, [activeThemeId, themes]);

  const handleSaveGeneral = () => {
    onUpdateConfig({ 
      ...appState.config, 
      title,
      corsProxy: proxyUrl,
      logoUrl,
      allowUnsafeEval,
      showCanvasDots
    });
    alert('Configuration Updated');
  };

  const handleSaveThemes = () => {
    if (!editingTheme) return;
    const newThemes = themes.map(t => t.id === editingTheme.id ? editingTheme : t);
    onUpdateConfig({
      ...appState.config,
      activeThemeId,
      themes: newThemes
    });
    setThemes(newThemes);
    alert('Theme Applied');
  };

  const handleCreateTheme = () => {
    if (!editingTheme) return;
    const newId = `theme-${Date.now()}`;
    const newTheme = { ...editingTheme, id: newId, name: `${editingTheme.name} (Copy)` };
    setThemes([...themes, newTheme]);
    setActiveThemeId(newId);
  };

  const handleDeleteTheme = () => {
    if (themes.length <= 1) {
      alert("Default theme cannot be deleted.");
      return;
    }
    const newThemes = themes.filter(t => t.id !== activeThemeId);
    setThemes(newThemes);
    setActiveThemeId(newThemes[0].id);
  };

  const handleAddUser = () => {
    if(!newUserUser || !newUserPass) return;
    const hashedPassword = storageService.hashPassword(newUserPass);
    const newUsers = [...appState.users, { username: newUserUser, password: hashedPassword, role: newUserRole }];
    onUpdateUsers(newUsers);
    setNewUserUser('');
    setNewUserPass('');
  };

  const handleDeleteUser = (username: string) => {
    if(username === 'admin') { alert("Root admin cannot be deleted."); return; }
    onUpdateUsers(appState.users.filter(u => u.username !== username));
  };

  const handleExport = () => {
    const cleanState = storageService.getState(true);
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(cleanState, null, 2));
    const link = document.createElement('a');
    link.href = dataStr;
    link.download = `nexus_export_${Date.now()}.json`;
    link.click();
  };

  const Input = (props: any) => <input {...props} className="w-full bg-transparent border-b border-carbon-gray80 focus:border-google-blue p-2 text-sm outline-none transition-colors font-mono placeholder-gray-700" />;

  return (
    <div className="fixed inset-0 z-50 bg-carbon-gray100 flex flex-col text-carbon-gray10 font-mono">
       <div className="h-12 border-b border-carbon-gray80 flex items-center justify-between px-6 bg-carbon-gray90">
          <h2 className="font-bold text-sm tracking-widest uppercase">System Configuration</h2>
          <button onClick={onClose} className="hover:text-white"><IconX /></button>
       </div>
       
       <div className="flex border-b border-carbon-gray80 bg-carbon-gray90 overflow-x-auto">
         {['general', 'theming', 'data', 'users'].map(t => (
            <button 
              key={t} 
              onClick={() => setActiveTab(t)}
              className={`px-6 py-3 text-xs font-bold uppercase tracking-widest transition-colors ${activeTab === t ? 'bg-carbon-gray100 text-google-blue border-t-2 border-google-blue' : 'text-gray-500 hover:text-white'}`}
            >
              {t}
            </button>
         ))}
       </div>

       <div className="flex-1 p-8 overflow-auto max-w-5xl mx-auto w-full">
         
         {activeTab === 'general' && (
           <div className="bg-carbon-gray90 p-8 border border-carbon-gray80 space-y-8" style={{borderRadius: modalRadius}}>
              <h3 className="text-lg font-bold text-white border-b border-carbon-gray80 pb-2">Global Parameters</h3>
              
              <div className="grid grid-cols-2 gap-8">
                <div>
                  <label className="block text-xs font-bold text-gray-500 mb-2 uppercase">System Name</label>
                  <Input value={title} onChange={(e:any) => setTitle(e.target.value)} />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-500 mb-2 uppercase">Logo Resource URL</label>
                  <Input placeholder="https://..." value={logoUrl} onChange={(e:any) => setLogoUrl(e.target.value)} />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-500 mb-2 uppercase">CORS Proxy Gateway</label>
                <Input value={proxyUrl} onChange={(e:any) => setProxyUrl(e.target.value)} placeholder="http://localhost:8080/" />
                <p className="text-[10px] text-gray-600 mt-1">Required for accessing local APIs without CORS headers.</p>
              </div>

              <div className="pt-4 border-t border-carbon-gray80">
                 <label className="flex items-center gap-3 cursor-pointer group">
                   <div className={`w-4 h-4 border ${showCanvasDots ? 'bg-google-blue border-google-blue' : 'border-gray-600'} flex items-center justify-center`}>
                      {showCanvasDots && <div className="w-2 h-2 bg-white" />}
                   </div>
                   <input type="checkbox" checked={showCanvasDots} onChange={e => setShowCanvasDots(e.target.checked)} className="hidden" />
                   <span className="font-bold text-sm group-hover:text-white transition-colors">Show Coordinate Grid</span>
                </label>
              </div>

              <div className="p-4 bg-red-900/10 border border-red-900/30">
                <label className="flex items-center gap-3 cursor-pointer">
                   <div className={`w-4 h-4 border ${allowUnsafeEval ? 'bg-red-500 border-red-500' : 'border-red-900'} flex items-center justify-center`}>
                      {allowUnsafeEval && <div className="w-2 h-2 bg-white" />}
                   </div>
                   <input type="checkbox" checked={allowUnsafeEval} onChange={e => setAllowUnsafeEval(e.target.checked)} className="hidden" />
                   <div>
                     <span className="block font-bold text-red-400 text-sm">Enable Unsafe JavaScript Transforms</span>
                     <span className="text-[10px] text-red-300/50 uppercase tracking-wider">Security Warning: Review imported code carefully.</span>
                   </div>
                </label>
              </div>

              <button onClick={handleSaveGeneral} className="bg-white text-black hover:bg-google-blue hover:text-white px-6 py-2 text-xs font-bold uppercase tracking-widest transition-colors">Save Configuration</button>
           </div>
         )}
         
         {activeTab === 'theming' && editingTheme && (
           <div className="bg-carbon-gray90 p-8 border border-carbon-gray80 space-y-8" style={{borderRadius: modalRadius}}>
              <div className="flex justify-between items-center border-b border-carbon-gray80 pb-4">
                 <h3 className="text-lg font-bold text-white">Visual Style Editor</h3>
                 <div className="flex gap-2">
                    <button onClick={handleCreateTheme} className="px-4 py-2 border border-carbon-gray80 text-xs hover:bg-white hover:text-black uppercase font-bold">Clone</button>
                    <button onClick={handleDeleteTheme} className="px-4 py-2 bg-red-900/20 text-red-400 border border-red-900/30 text-xs hover:bg-red-900 hover:text-white uppercase font-bold">Delete</button>
                 </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-500 mb-2 uppercase">Selected Theme</label>
                <select 
                  className="w-full bg-carbon-gray100 border-b border-carbon-gray80 p-2 text-sm outline-none focus:border-google-blue" 
                  value={activeThemeId} 
                  onChange={e => setActiveThemeId(e.target.value)}
                >
                  {themes.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                </select>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                 {[
                   { label: 'Accent', key: 'primary' },
                   { label: 'Background', key: 'background' },
                   { label: 'Surface', key: 'surface' },
                   { label: 'Borders', key: 'border' },
                   { label: 'Canvas Bg', key: 'canvasBackground' },
                   { label: 'Grid Dots', key: 'canvasDotColor' },
                 ].map((c) => (
                   <div key={c.key}>
                      <label className="block text-[10px] font-bold text-gray-500 mb-1 uppercase">{c.label}</label>
                      <div className="flex items-center gap-2">
                        <input 
                          type="color" 
                          className="h-8 w-full bg-transparent border border-carbon-gray80 cursor-pointer" 
                          value={(editingTheme as any).colors[c.key] || (editingTheme as any)[c.key]} 
                          onChange={e => {
                             if(c.key === 'canvasBackground' || c.key === 'canvasDotColor') {
                                 setEditingTheme({...editingTheme, [c.key]: e.target.value});
                             } else {
                                 setEditingTheme({
                                    ...editingTheme, 
                                    colors: { ...editingTheme.colors, [c.key]: e.target.value }
                                 });
                             }
                          }} 
                        />
                      </div>
                   </div>
                 ))}
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-500 mb-2 uppercase">Border Radius (Global)</label>
                <select 
                  className="w-full bg-carbon-gray100 border-b border-carbon-gray80 p-2 text-sm outline-none focus:border-google-blue" 
                  value={editingTheme.borderRadius} 
                  onChange={e => setEditingTheme({...editingTheme, borderRadius: e.target.value})}
                >
                  <option value="rounded-none">0px (Terminal Square)</option>
                  <option value="rounded-md">6px (Soft)</option>
                  <option value="rounded-lg">8px (Modern)</option>
                  <option value="rounded-full">24px (Round)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-500 mb-2 uppercase">CSS Overrides</label>
                <textarea 
                  className="w-full h-32 bg-black border border-carbon-gray80 p-3 font-mono text-xs text-green-500 focus:outline-none focus:border-google-blue" 
                  value={editingTheme.customCss} 
                  onChange={e => setEditingTheme({...editingTheme, customCss: e.target.value})}
                  placeholder="/* Custom CSS */"
                />
              </div>

              <button onClick={handleSaveThemes} className="bg-white text-black hover:bg-google-blue hover:text-white px-6 py-2 text-xs font-bold uppercase tracking-widest transition-colors">Apply Theme</button>
           </div>
         )}

         {activeTab === 'users' && (
            <div className="bg-carbon-gray90 p-8 border border-carbon-gray80" style={{borderRadius: modalRadius}}>
              <h3 className="text-lg font-bold mb-6 text-white border-b border-carbon-gray80 pb-2">Access Control List</h3>
              
              {currentUser?.role === Role.ADMIN ? (
                <>
                  <div className="mb-6 grid grid-cols-4 gap-4 items-end">
                     <div>
                        <label className="block text-[10px] font-bold text-gray-500 mb-1 uppercase">Username</label>
                        <Input value={newUserUser} onChange={(e:any) => setNewUserUser(e.target.value)} />
                     </div>
                     <div>
                        <label className="block text-[10px] font-bold text-gray-500 mb-1 uppercase">Password</label>
                        <Input type="password" value={newUserPass} onChange={(e:any) => setNewUserPass(e.target.value)} />
                     </div>
                     <div>
                        <label className="block text-[10px] font-bold text-gray-500 mb-1 uppercase">Role</label>
                        <select className="w-full bg-transparent border-b border-carbon-gray80 p-2 text-sm outline-none" value={newUserRole} onChange={e => setNewUserRole(e.target.value as Role)}>
                            <option value={Role.ADMIN}>ADMIN</option>
                            <option value={Role.EDITOR}>EDITOR</option>
                            <option value={Role.VIEWER}>VIEWER</option>
                        </select>
                     </div>
                     <button onClick={handleAddUser} className="bg-google-blue text-white font-bold text-xs uppercase py-2 hover:bg-blue-500">Create User</button>
                  </div>

                  <table className="w-full text-left text-sm border-collapse">
                    <thead>
                      <tr className="border-b border-carbon-gray80 text-gray-500 text-xs uppercase">
                        <th className="py-2">User</th>
                        <th className="py-2">Role</th>
                        <th className="py-2 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {appState.users.map(u => (
                        <tr key={u.username} className="border-b border-carbon-gray80 last:border-0 hover:bg-white/5">
                          <td className="py-3 font-bold">{u.username}</td>
                          <td className="py-3"><span className="border border-gray-600 px-2 py-0.5 text-[10px] uppercase">{u.role}</span></td>
                          <td className="py-3 text-right">
                             {u.username !== 'admin' && (
                               <button onClick={() => handleDeleteUser(u.username)} className="text-red-500 hover:text-white text-xs uppercase font-bold">Remove</button>
                             )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </>
              ) : (
                <div className="p-4 border border-red-900/50 bg-red-900/10 text-red-400 font-bold text-center">ACCESS DENIED: ADMIN PRIVILEGES REQUIRED</div>
              )}
            </div>
         )}

         {activeTab === 'data' && (
            <div className="bg-carbon-gray90 p-8 border border-carbon-gray80" style={{borderRadius: modalRadius}}>
              <h3 className="text-lg font-bold mb-4 text-white">Backup & Restoration</h3>
              <div className="grid grid-cols-2 gap-8">
                 <div className="border border-carbon-gray80 p-6 flex flex-col items-center justify-center hover:bg-white/5 transition-colors cursor-pointer group" onClick={handleExport}>
                     <div className="text-google-blue mb-2 group-hover:scale-110 transition-transform"><IconCopy /></div>
                     <div className="font-bold text-sm uppercase">Download JSON Configuration</div>
                     <div className="text-[10px] text-gray-500 mt-2">Safe Export (No Secrets)</div>
                 </div>
                 <div className="space-y-2">
                   <textarea 
                     className="w-full h-32 bg-black border border-carbon-gray80 p-3 text-xs font-mono text-gray-300 focus:outline-none focus:border-google-blue" 
                     value={importText} 
                     onChange={e => setImportText(e.target.value)} 
                     placeholder="Paste configuration JSON here..."
                   />
                   <button onClick={() => onImport(importText)} className="w-full bg-white text-black hover:bg-google-blue hover:text-white py-2 font-bold text-xs uppercase transition-colors">Restore from JSON</button>
                 </div>
              </div>
            </div>
         )}
         
       </div>
    </div>
  );
};

// ... WidgetEditor ...
const WidgetEditor: React.FC<{
  widget: WidgetData;
  onUpdate: (id: string, updates: Partial<WidgetConfig>) => void;
  onClose: () => void;
  currentUser?: User;
}> = ({ widget, onUpdate, onClose, currentUser }) => {
  const [activeTab, setActiveTab] = useState('general');
  const [localConfig, setLocalConfig] = useState<WidgetConfig>({ ...widget.config });

  useEffect(() => {
    setLocalConfig({ ...widget.config });
  }, [widget]);

  const update = (key: keyof WidgetConfig, val: any) => {
    const next = { ...localConfig, [key]: val };
    setLocalConfig(next);
    onUpdate(widget.id, { [key]: val });
  };

  const loadPreset = (presetName: string) => {
    const p = WIDGET_PRESETS.find(x => x.name === presetName);
    if(p) {
       const merged = { ...localConfig, ...p.config };
       setLocalConfig(merged);
       onUpdate(widget.id, merged);
    }
  };
  
  const Input = (props: any) => <input {...props} className="w-full bg-transparent border-b border-carbon-gray80 focus:border-google-blue p-2 text-sm outline-none font-mono placeholder-gray-700" />;

  return (
    <div className="fixed inset-0 z-[60] bg-black/80 flex items-center justify-center p-8 backdrop-blur-sm font-mono text-carbon-gray10">
      <div className="bg-carbon-gray90 w-full max-w-5xl h-[85vh] flex flex-col border border-carbon-gray80 shadow-2xl">
        
        <div className="h-14 border-b border-carbon-gray80 flex items-center justify-between px-6 bg-carbon-gray100 shrink-0">
           <div className="flex items-center gap-2">
              <span className="font-bold uppercase tracking-widest text-xs">Widget Config</span>
              <span className="text-gray-600">/</span>
              <span className="text-google-blue font-bold">{widget.title}</span>
           </div>
           <button onClick={onClose} className="hover:text-white"><IconX /></button>
        </div>

        <div className="flex border-b border-carbon-gray80 bg-carbon-gray90 overflow-x-auto shrink-0">
          {['general', 'data', 'visual', 'style', 'actions', 'security', 'ai', 'webhook'].map(t => (
             <button 
               key={t}
               onClick={() => setActiveTab(t)}
               className={`px-6 py-3 text-[10px] font-bold uppercase tracking-widest transition-colors ${activeTab === t ? 'bg-carbon-gray100 text-white border-t-2 border-google-blue' : 'text-gray-500 hover:text-white'}`}
             >
               {t}
             </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-8">
           {activeTab === 'general' && (
             <div className="space-y-6 max-w-2xl">
                <div className="p-4 border border-google-blue/30 bg-blue-900/10">
                   <label className="block text-[10px] font-bold text-google-blue mb-2 uppercase">Load Template</label>
                   <select className="w-full bg-transparent border-b border-blue-500/30 p-2 text-sm text-blue-200 outline-none" onChange={e => loadPreset(e.target.value)} defaultValue="">
                      <option value="" disabled>Select Preset...</option>
                      {WIDGET_PRESETS.map(p => <option key={p.name} value={p.name}>{p.name}</option>)}
                   </select>
                </div>

                <div>
                   <label className="block text-[10px] font-bold text-gray-500 mb-2 uppercase">Widget Title</label>
                   <Input value={localConfig.title || ''} onChange={(e:any) => update('title', e.target.value)} />
                </div>
             </div>
           )}

           {activeTab === 'data' && (
             <div className="space-y-6 max-w-3xl">
               <div className="grid grid-cols-2 gap-8">
                  <div>
                    <label className="block text-[10px] font-bold text-gray-500 mb-2 uppercase">Data Source</label>
                    <select className="w-full bg-transparent border-b border-carbon-gray80 p-2 text-sm outline-none" value={localConfig.sourceType} onChange={e => update('sourceType', e.target.value)}>
                      <option value="static">Static Mock Data</option>
                      <option value="api">External REST API</option>
                      <option value="event">Internal Event Bus</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-gray-500 mb-2 uppercase">Refresh Interval (s)</label>
                    <Input type="number" value={localConfig.refreshInterval || 0} onChange={(e:any) => update('refreshInterval', parseInt(e.target.value))} />
                  </div>
               </div>

               {localConfig.sourceType === 'api' && (
                 <>
                   <div>
                      <label className="block text-[10px] font-bold text-gray-500 mb-2 uppercase">Endpoint URL</label>
                      <Input value={localConfig.endpoint || ''} onChange={(e:any) => update('endpoint', e.target.value)} />
                   </div>
                   <div className="grid grid-cols-2 gap-8">
                     <div>
                        <label className="block text-[10px] font-bold text-gray-500 mb-2 uppercase">HTTP Method</label>
                        <select className="w-full bg-transparent border-b border-carbon-gray80 p-2 text-sm outline-none" value={localConfig.method || 'GET'} onChange={e => update('method', e.target.value)}>
                          <option>GET</option><option>POST</option>
                        </select>
                     </div>
                     <div>
                        <label className="block text-[10px] font-bold text-gray-500 mb-2 uppercase">Auth Mode</label>
                        <select className="w-full bg-transparent border-b border-carbon-gray80 p-2 text-sm outline-none" value={localConfig.authType || 'none'} onChange={e => update('authType', e.target.value)}>
                          <option value="none">None</option>
                          <option value="basic">Basic Auth</option>
                          <option value="bearer">Bearer Token</option>
                          <option value="apiKey">API Key Header</option>
                        </select>
                     </div>
                   </div>

                   {localConfig.authType !== 'none' && (
                     <div className="grid grid-cols-2 gap-4 p-4 border border-gray-700 bg-black/20">
                       {localConfig.authType === 'basic' && (
                          <>
                            <Input placeholder="Username" value={localConfig.authUsername||''} onChange={(e:any)=>update('authUsername',e.target.value)} />
                            <Input type="password" placeholder="Password" value={localConfig.authPassword||''} onChange={(e:any)=>update('authPassword',e.target.value)} />
                          </>
                       )}
                       {localConfig.authType === 'bearer' && (
                            <Input className="col-span-2" type="password" placeholder="Token" value={localConfig.authToken||''} onChange={(e:any)=>update('authToken',e.target.value)} />
                       )}
                       {localConfig.authType === 'apiKey' && (
                          <>
                            <Input placeholder="Header Name (e.g. X-API-Key)" value={localConfig.authHeaderName||''} onChange={(e:any)=>update('authHeaderName',e.target.value)} />
                            <Input type="password" placeholder="Key Value" value={localConfig.authToken||''} onChange={(e:any)=>update('authToken',e.target.value)} />
                          </>
                       )}
                     </div>
                   )}
                 </>
               )}

               <div>
                 <label className="block text-[10px] font-bold text-gray-500 mb-2 uppercase">JSON Path (Data Key)</label>
                 <Input placeholder="root.data[0].value" value={localConfig.dataKey || ''} onChange={(e:any) => update('dataKey', e.target.value)} />
               </div>
               
               <div>
                  <label className="block text-[10px] font-bold text-green-500 mb-2 uppercase">Javascript Transform</label>
                  <textarea className="w-full h-32 bg-black border border-carbon-gray80 p-3 font-mono text-xs text-green-500 outline-none focus:border-green-500" placeholder="return data * 100;" value={localConfig.jsTransform || ''} onChange={e => update('jsTransform', e.target.value)} />
               </div>
             </div>
           )}

           {activeTab === 'visual' && (
             <div className="space-y-6 max-w-3xl">
                <div>
                  <label className="block text-[10px] font-bold text-gray-500 mb-2 uppercase">Visualization Type</label>
                  <select className="w-full bg-transparent border-b border-carbon-gray80 p-2 text-sm outline-none" value={localConfig.renderType} onChange={e => update('renderType', e.target.value)}>
                    <option value={RenderType.LINE}>Line Chart</option>
                    <option value={RenderType.BAR}>Bar Chart</option>
                    <option value={RenderType.AREA}>Area Chart</option>
                    <option value={RenderType.GAUGE}>Gauge</option>
                    <option value={RenderType.PROGRESS}>Progress Bar</option>
                    <option value={RenderType.CALLOUT}>Callout Metric</option>
                    <option value={RenderType.LIST}>Scrolling Log</option>
                    <option value={RenderType.STATUS}>Status Icon</option>
                    <option value={RenderType.TEMPLATE}>Markdown Template</option>
                    <option value={RenderType.JSON}>JSON Debug</option>
                  </select>
                </div>
                
                <div className="grid grid-cols-2 gap-8">
                   <div>
                     <label className="block text-[10px] font-bold text-gray-500 mb-2 uppercase">Accent Color</label>
                     <div className="flex gap-2 items-center">
                        <input type="color" className="h-8 w-8 border-none bg-transparent" value={localConfig.chartColor || '#4285F4'} onChange={e => update('chartColor', e.target.value)} />
                        <Input value={localConfig.chartColor} onChange={(e:any) => update('chartColor', e.target.value)} />
                     </div>
                   </div>
                   <div>
                     <label className="block text-[10px] font-bold text-gray-500 mb-2 uppercase">Text Color</label>
                     <div className="flex gap-2 items-center">
                        <input type="color" className="h-8 w-8 border-none bg-transparent" value={localConfig.textColor || '#ffffff'} onChange={e => update('textColor', e.target.value)} />
                        <Input value={localConfig.textColor} onChange={(e:any) => update('textColor', e.target.value)} />
                     </div>
                   </div>
                </div>
             </div>
           )}
           
           {activeTab === 'style' && (
             <div className="space-y-6 max-w-3xl">
                <div className="grid grid-cols-3 gap-6">
                   <div>
                     <label className="block text-[10px] font-bold text-gray-500 mb-2 uppercase">Text Align</label>
                     <select className="w-full bg-transparent border-b border-carbon-gray80 p-2 text-sm outline-none" value={localConfig.textAlign || 'text-left'} onChange={e => update('textAlign', e.target.value)}>
                       <option value="text-left">Left</option><option value="text-center">Center</option><option value="text-right">Right</option>
                     </select>
                   </div>
                   <div>
                     <label className="block text-[10px] font-bold text-gray-500 mb-2 uppercase">Font Size</label>
                     <select className="w-full bg-transparent border-b border-carbon-gray80 p-2 text-sm outline-none" value={localConfig.fontSize || 'text-base'} onChange={e => update('fontSize', e.target.value)}>
                       <option value="text-xs">XS</option><option value="text-sm">SM</option><option value="text-base">Base</option><option value="text-lg">LG</option><option value="text-2xl">2XL</option><option value="text-4xl">4XL</option>
                     </select>
                   </div>
                   <div>
                      <label className="block text-[10px] font-bold text-gray-500 mb-2 uppercase">Custom Radius</label>
                      <Input placeholder="e.g. 16px" value={localConfig.customBorderRadius || ''} onChange={(e:any) => update('customBorderRadius', e.target.value)} />
                   </div>
                </div>

                <div className="grid grid-cols-2 gap-6">
                   <div>
                      <label className="block text-[10px] font-bold text-gray-500 mb-2 uppercase">Border Color</label>
                      <div className="flex gap-2">
                        <input type="color" className="h-8 w-8 bg-transparent" value={localConfig.customBorderColor || '#393939'} onChange={e => update('customBorderColor', e.target.value)} />
                        <Input value={localConfig.customBorderColor} onChange={(e:any) => update('customBorderColor', e.target.value)} />
                      </div>
                   </div>
                   <div>
                      <label className="block text-[10px] font-bold text-gray-500 mb-2 uppercase">Border Width</label>
                      <Input placeholder="1px" value={localConfig.customBorderWidth || ''} onChange={(e:any) => update('customBorderWidth', e.target.value)} />
                   </div>
                </div>

                <div className="pt-4 border-t border-carbon-gray80">
                   <label className="flex items-center gap-3 cursor-pointer group">
                      <div className={`w-4 h-4 border ${localConfig.hideHeader ? 'bg-google-blue border-google-blue' : 'border-gray-600'} flex items-center justify-center`}>
                          {localConfig.hideHeader && <div className="w-2 h-2 bg-white" />}
                      </div>
                      <input type="checkbox" checked={localConfig.hideHeader || false} onChange={e => update('hideHeader', e.target.checked)} className="hidden" />
                      <span className="font-bold text-sm">Auto-Hide Header (Minimal Mode)</span>
                   </label>
                </div>
             </div>
           )}

           {activeTab === 'security' && (
             <div className="space-y-6">
               <label className="block text-[10px] font-bold text-gray-500 mb-2 uppercase">Role Based Visibility</label>
               <div className="space-y-3">
                 {[Role.ADMIN, Role.EDITOR, Role.VIEWER].map(role => (
                   <label key={role} className="flex items-center gap-3 cursor-pointer">
                     <div className={`w-4 h-4 border ${!localConfig.allowedRoles || localConfig.allowedRoles.includes(role) ? 'bg-google-green border-google-green' : 'border-gray-600'} flex items-center justify-center`}>
                        {(!localConfig.allowedRoles || localConfig.allowedRoles.includes(role)) && <div className="w-2 h-2 bg-white" />}
                     </div>
                     <input 
                       type="checkbox" 
                       className="hidden"
                       checked={localConfig.allowedRoles ? localConfig.allowedRoles.includes(role) : true} 
                       onChange={e => {
                         const current = localConfig.allowedRoles || [];
                         let next;
                         if (e.target.checked) next = [...current, role];
                         else next = current.filter(r => r !== role);
                         update('allowedRoles', next);
                       }} 
                     />
                     <span className="text-sm font-bold uppercase">{role}</span>
                   </label>
                 ))}
               </div>
             </div>
           )}

        </div>
        
        <div className="p-4 border-t border-carbon-gray80 bg-carbon-gray100 flex justify-end">
          <button onClick={onClose} className="px-6 py-2 bg-white text-black font-bold text-xs uppercase tracking-widest hover:bg-google-blue hover:text-white transition-colors">Close Editor</button>
        </div>
      </div>
    </div>
  );
};

// --- MAIN APP COMPONENT ---
export default function App() {
  const [appState, setAppState] = useState<AppState>(storageService.getState());
  const [activePageId, setActivePageId] = useState(appState.activePageId);
  const [user, setUser] = useState<User | null>(storageService.getUser());
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [editingWidgetId, setEditingWidgetId] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);

  // Apply Theme CSS Variables
  useEffect(() => {
    const theme = appState.config.themes.find(t => t.id === appState.config.activeThemeId) || appState.config.themes[0];
    const root = document.documentElement;
    if (theme) {
      root.style.setProperty('--nexus-primary', theme.colors.primary);
      root.style.setProperty('--nexus-bg', theme.colors.background);
      root.style.setProperty('--nexus-surface', theme.colors.surface);
      root.style.setProperty('--nexus-border', theme.colors.border);
      root.style.setProperty('--nexus-text', theme.colors.text);
      root.style.setProperty('--nexus-text-muted', theme.colors.textMuted);
      root.style.setProperty('--nexus-canvas-bg', theme.canvasBackground || theme.colors.background);
      root.style.setProperty('--nexus-canvas-dot', theme.canvasDotColor || theme.colors.border);
    }
  }, [appState.config.activeThemeId, appState.config.themes]);

  const activePage = appState.pages.find(p => p.id === activePageId);
  const activeTheme = appState.config.themes.find(t => t.id === appState.config.activeThemeId);
  const activeWidgets = activePage ? activePage.widgetIds.map(id => appState.widgets[id]).filter(Boolean) : [];

  // Drag Sensors
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));

  // Handlers
  const handleUpdateWidget = (id: string, updates: any) => {
    const newWidgets = { ...appState.widgets, [id]: { ...appState.widgets[id], config: { ...appState.widgets[id].config, ...updates } } };
    const newState = { ...appState, widgets: newWidgets };
    setAppState(newState);
    storageService.saveState(newState);
  };

  const handleDragEnd = (e: DragEndEvent) => {
    if (!e.active || !e.delta) return;
    const wId = e.active.id as string;
    const widget = appState.widgets[wId];
    if (!widget) return;

    let newX = Math.round((widget.config.x || 0) + e.delta.x);
    let newY = Math.round((widget.config.y || 0) + e.delta.y);
    
    newX = Math.max(0, newX);
    newY = Math.max(0, newY);

    newX = Math.round(newX / 10) * 10;
    newY = Math.round(newY / 10) * 10;

    handleUpdateWidget(wId, { x: newX, y: newY });
  };
  
  const handleAutoLayout = () => {
     if (!confirm("Auto-arrange all widgets?")) return;
     
     const pageWidgets = activePage?.widgetIds.map(id => appState.widgets[id]).filter(Boolean) || [];
     
     pageWidgets.sort((a, b) => {
         const ay = a.config.y || 0;
         const by = b.config.y || 0;
         if (Math.abs(ay - by) > 50) return ay - by; 
         return (a.config.x || 0) - (b.config.x || 0);
     });

     const GAP = 20;
     const CONTAINER_WIDTH = Math.max(1200, window.innerWidth - 100);
     
     const placed: {id: string, x: number, y: number, w: number, h: number}[] = [];

     const overlaps = (r: {x:number, y:number, w:number, h:number}) => {
         return placed.some(p => {
             return !(r.x + r.w <= p.x || r.x >= p.x + p.w || r.y + r.h <= p.y || r.y >= p.y + p.h);
         });
     };

     const updates: Record<string, {x: number, y: number}> = {};

     pageWidgets.forEach(w => {
         const width = w.config.w || 300;
         const height = w.config.h || 200;

         let candidates = [{x: 40, y: 40}];
         placed.forEach(p => {
             candidates.push({ x: p.x + p.w + GAP, y: p.y });
             candidates.push({ x: 40, y: p.y + p.h + GAP });
             candidates.push({ x: p.x, y: p.y + p.h + GAP });
         });

         candidates.sort((a, b) => {
             if (a.y !== b.y) return a.y - b.y;
             return a.x - b.x;
         });

         let bestPos = null;
         for (const c of candidates) {
             if (c.x + width > CONTAINER_WIDTH + 40) continue; 
             if (!overlaps({ x: c.x, y: c.y, w: width, h: height })) {
                 bestPos = c;
                 break;
             }
         }

         if (!bestPos) {
              const maxY = placed.reduce((max, p) => Math.max(max, p.y + p.h), 0);
              bestPos = { x: 40, y: maxY + GAP };
         }

         updates[w.id] = { x: bestPos.x, y: bestPos.y };
         placed.push({ id: w.id, x: bestPos.x, y: bestPos.y, w: width, h: height });
     });

     const newWidgets = { ...appState.widgets };
     Object.keys(updates).forEach(id => {
         newWidgets[id] = { ...newWidgets[id], config: { ...newWidgets[id].config, x: updates[id].x, y: updates[id].y } };
     });
     
     const newState = { ...appState, widgets: newWidgets };
     setAppState(newState);
     storageService.saveState(newState);
  };

  const addWidget = () => {
     const id = `w-${Date.now()}`;
     const newWidget: WidgetData = {
        id,
        type: WidgetType.UNIVERSAL,
        title: 'New Widget',
        config: { x: 50, y: 50, w: 300, h: 200, sourceType: 'static', renderType: 'json' }
     };
     const newWidgets = { ...appState.widgets, [id]: newWidget };
     const newPages = appState.pages.map(p => p.id === activePageId ? { ...p, widgetIds: [...p.widgetIds, id] } : p);
     
     const newState = { ...appState, widgets: newWidgets, pages: newPages };
     setAppState(newState);
     storageService.saveState(newState);
  };

  const removeWidget = (id: string) => {
     if (!confirm("Delete widget?")) return;
     const newWidgets = { ...appState.widgets };
     delete newWidgets[id];
     const newPages = appState.pages.map(p => ({ ...p, widgetIds: p.widgetIds.filter(w => w !== id) }));
     const newState = { ...appState, widgets: newWidgets, pages: newPages };
     setAppState(newState);
     storageService.saveState(newState);
  };
  
  const cloneWidget = (id: string) => {
      const source = appState.widgets[id];
      if (!source) return;
      const newId = `w-${Date.now()}`;
      const newWidget = { ...source, id: newId, title: `${source.title} (Copy)`, config: { ...source.config, x: (source.config.x||0)+20, y: (source.config.y||0)+20 } };
      
      const newWidgets = { ...appState.widgets, [newId]: newWidget };
      const newPages = appState.pages.map(p => p.id === activePageId ? { ...p, widgetIds: [...p.widgetIds, newId] } : p);
      setAppState({ ...appState, widgets: newWidgets, pages: newPages });
      storageService.saveState({ ...appState, widgets: newWidgets, pages: newPages });
  };
  
  const bringToFront = (id: string) => {
     const maxZ = Math.max(...Object.values(appState.widgets).map(w => w.config.zIndex || 1));
     handleUpdateWidget(id, { zIndex: maxZ + 1 });
  };

  if (!user) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-black text-white font-mono">
         <div className="w-80 p-8">
            <h1 className="text-xl font-bold mb-6 text-center tracking-widest uppercase">Nexus Access</h1>
            <form onSubmit={e => {
                e.preventDefault();
                const u = (e.target as any).username.value;
                const p = (e.target as any).password.value;
                const loggedIn = storageService.login(u, p);
                if (loggedIn) setUser(loggedIn);
                else alert("Access Denied");
            }}>
               <input name="username" className="w-full mb-3 p-3 bg-black border border-gray-700 text-sm outline-none focus:border-google-blue placeholder-gray-600" placeholder="Username" />
               <input name="password" type="password" className="w-full mb-6 p-3 bg-black border border-gray-700 text-sm outline-none focus:border-google-blue placeholder-gray-600" placeholder="Password" />
               <button className="w-full bg-google-blue text-white p-3 font-bold text-xs uppercase tracking-widest hover:bg-blue-500 transition-colors">Authenticate</button>
            </form>
         </div>
      </div>
    );
  }

  return (
    <div className="h-screen w-screen overflow-hidden flex flex-col bg-carbon-gray100 text-carbon-gray10 font-mono">
      
      {/* --- TOP BAR --- */}
      <div className="h-12 border-b border-carbon-gray80 flex items-center px-4 justify-between bg-carbon-gray100 z-50 shrink-0 select-none">
         <div className="flex items-center gap-4">
            <button onClick={() => setSidebarOpen(true)} className="p-2 hover:bg-white/10 text-gray-400 hover:text-white transition-colors"><IconMenu /></button>
            <div className="font-bold tracking-widest text-sm uppercase flex items-center gap-3">
               {appState.config.logoUrl && <img src={appState.config.logoUrl} className="h-5 w-5 object-contain" alt="" />}
               <span className="text-google-blue">■</span> {appState.config.title} <span className="text-gray-600 mx-1">//</span> {activePage?.name}
            </div>
         </div>
         <div className="flex items-center gap-2">
            {!appState.isLocked && <div className="text-[10px] font-bold text-google-yellow bg-yellow-900/20 border border-yellow-900/50 px-2 py-0.5 uppercase tracking-wider animate-pulse">Edit Mode Active</div>}
            {appState.isLocked && <div className="text-[10px] font-bold text-gray-500 border border-gray-800 px-2 py-0.5 flex items-center gap-2 uppercase tracking-wider bg-black/20"><IconLock /> Locked</div>}
         </div>
      </div>

      {/* --- MAIN CANVAS AREA --- */}
      <div className="flex-1 overflow-auto relative bg-[var(--nexus-canvas-bg)] cursor-crosshair">
         {appState.config.showCanvasDots && !appState.isLocked && (
            <div 
              className="absolute inset-0 pointer-events-none opacity-10" 
              style={{ 
                  backgroundImage: `radial-gradient(var(--nexus-canvas-dot) 1px, transparent 1px)`, 
                  backgroundSize: '20px 20px',
                  width: '5000px', height: '5000px',
                  transform: `scale(${zoom})`, transformOrigin: '0 0'
              }} 
            />
         )}
         
         <div style={{ transform: `scale(${zoom})`, transformOrigin: '0 0', width: '5000px', height: '5000px' }}>
             <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
                <div className="relative w-full h-full">
                   {activeWidgets.map(widget => (
                      storageService.checkAccess(user.role, widget.config.allowedRoles) && (
                        <CanvasWidget 
                           key={widget.id} 
                           widget={widget} 
                           isLocked={appState.isLocked}
                           corsProxy={appState.config.corsProxy}
                           borderRadius={activeTheme?.borderRadius}
                           allowUnsafeEval={appState.config.allowUnsafeEval}
                           onRemove={removeWidget}
                           onEdit={setEditingWidgetId}
                           onUpdate={handleUpdateWidget}
                           onClone={cloneWidget}
                           bringToFront={bringToFront}
                        />
                      )
                   ))}
                </div>
             </DndContext>
         </div>
      </div>
      
      {/* --- COMMAND BAR (Bottom Left) --- */}
      {!appState.isLocked && (
        <div className="fixed bottom-6 left-6 flex items-center gap-0 bg-black/80 backdrop-blur-md border border-carbon-gray80 shadow-2xl z-50 rounded-sm overflow-hidden">
           <button onClick={addWidget} className="w-12 h-10 flex items-center justify-center text-google-blue hover:bg-google-blue hover:text-white transition-colors border-r border-carbon-gray80" title="Add Widget"><IconPlus /></button>
           <button onClick={handleAutoLayout} className="w-10 h-10 flex items-center justify-center text-gray-400 hover:text-white hover:bg-white/10 transition-colors border-r border-carbon-gray80" title="Auto Align"><IconGrid /></button>
           <div className="flex items-center px-2 gap-1">
              <button onClick={() => setZoom(z => Math.max(0.2, z - 0.1))} className="p-2 text-gray-400 hover:text-white" title="Zoom Out"><IconZoomOut /></button>
              <span className="text-[10px] w-8 text-center text-gray-500 font-bold">{Math.round(zoom * 100)}%</span>
              <button onClick={() => setZoom(z => Math.min(2, z + 0.1))} className="p-2 text-gray-400 hover:text-white" title="Zoom In"><IconZoomIn /></button>
           </div>
        </div>
      )}

      {/* --- MODALS --- */}
      <Sidebar 
         isOpen={sidebarOpen} 
         setIsOpen={setSidebarOpen} 
         pages={appState.pages} 
         activePageId={activePageId} 
         isLocked={appState.isLocked}
         user={user}
         onToggleLock={() => { 
            const n = !appState.isLocked; 
            setAppState({...appState, isLocked: n}); 
            storageService.saveState({...appState, isLocked: n}); 
         }}
         onSelectPage={(id) => { setActivePageId(id); setAppState({...appState, activePageId: id}); storageService.saveState({...appState, activePageId: id}); }}
         onAddPage={() => {
            const id = `p-${Date.now()}`;
            const newPages = [...appState.pages, { id, name: 'NEW PAGE', widgetIds: [] }];
            setAppState({ ...appState, pages: newPages, activePageId: id });
            storageService.saveState({ ...appState, pages: newPages, activePageId: id });
         }}
         onDeletePage={(id) => {
            if (appState.pages.length <= 1) return alert("System requires at least one page.");
            if (!confirm("Confirm page deletion?")) return;
            const newPages = appState.pages.filter(p => p.id !== id);
            setAppState({ ...appState, pages: newPages, activePageId: newPages[0].id });
            storageService.saveState({ ...appState, pages: newPages, activePageId: newPages[0].id });
         }}
         onLogout={() => { storageService.logout(); setUser(null); }}
         onOpenSettings={() => setSettingsOpen(true)}
      />

      {settingsOpen && (
         <SettingsView 
            appState={appState} 
            currentUser={user}
            onClose={() => setSettingsOpen(false)}
            onImport={(json) => {
               try {
                  const parsed = JSON.parse(json);
                  parsed.users = appState.users;
                  storageService.saveState(parsed);
                  setAppState(parsed);
                  setSettingsOpen(false);
                  alert("System Restored");
               } catch(e) { alert("Invalid Configuration File"); }
            }}
            onUpdateConfig={(cfg) => {
               const s = { ...appState, config: cfg };
               setAppState(s);
               storageService.saveState(s);
            }}
            onUpdateUsers={(u) => {
               const s = { ...appState, users: u };
               setAppState(s);
               storageService.saveState(s);
            }}
         />
      )}

      {editingWidgetId && appState.widgets[editingWidgetId] && (
         <WidgetEditor 
            widget={appState.widgets[editingWidgetId]} 
            onClose={() => setEditingWidgetId(null)} 
            onUpdate={handleUpdateWidget}
            currentUser={user}
         />
      )}

      {/* Inject Custom CSS from Theme */}
      {activeTheme?.customCss && (
         <style dangerouslySetInnerHTML={{ __html: activeTheme.customCss }} />
      )}
    </div>
  );
}
