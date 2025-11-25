
import React, { useEffect, useState, useRef } from 'react';
import { LineChart, Line, AreaChart, Area, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Cell, PieChart, Pie } from 'recharts';
import { eventBus } from '../services/eventBus';
import { storageService } from '../services/storageService';
import { WidgetData, WidgetType, RenderType, WidgetProps } from '../types';
import ReactMarkdown from 'react-markdown';
import { geminiService } from '../services/geminiService';

// --- Icons ---
const IconAlert = () => <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-full h-full"><circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" /></svg>;
const IconCheck = () => <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-full h-full"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" /><polyline points="22 4 12 14.01 9 11.01" /></svg>;
const IconXCircle = () => <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-full h-full"><circle cx="12" cy="12" r="10" /><line x1="15" y1="9" x2="9" y2="15" /><line x1="9" y1="9" x2="15" y2="15" /></svg>;

// --- Helpers ---
const getNested = (obj: any, path: string) => {
  if (!obj || !path) return undefined;
  // Handle array access like users[0].name
  const cleanPath = path.replace(/\[(\d+)\]/g, '.$1'); 
  return cleanPath.split('.').reduce((acc, part) => acc && acc[part], obj);
};

const getAuthHeaders = (config: any) => {
  const headers: Record<string, string> = {};
  if (config.authType === 'basic' && config.authUsername && config.authPassword) {
    headers['Authorization'] = 'Basic ' + btoa(`${config.authUsername}:${config.authPassword}`);
  } else if (config.authType === 'bearer' && config.authToken) {
    headers['Authorization'] = 'Bearer ' + config.authToken;
  } else if (config.authType === 'apiKey' && config.authHeaderName && config.authToken) {
    headers[config.authHeaderName] = config.authToken;
  }
  return headers;
};

const buildUrl = (endpoint: string, proxy?: string) => {
  if (proxy && endpoint && endpoint.startsWith('http')) {
    return `${proxy}${encodeURIComponent(endpoint)}`;
  }
  return endpoint;
};

// --- Error Boundary ---
export class WidgetErrorBoundary extends React.Component<{title: string, children: React.ReactNode}, {hasError: boolean, error: string}> {
  constructor(props: any) {
    super(props);
    this.state = { hasError: false, error: '' };
  }
  static getDerivedStateFromError(error: any) {
    return { hasError: true, error: error.toString() };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="flex flex-col items-center justify-center h-full p-4 text-center text-red-500 bg-red-900/10 font-mono">
          <div className="w-6 h-6 mb-2"><IconAlert /></div>
          <div className="mt-2 text-[10px] font-bold uppercase tracking-widest">System Error</div>
          <div className="text-[10px] opacity-75 truncate max-w-full">{this.state.error}</div>
        </div>
      );
    }
    return this.props.children;
  }
}

// --- Other Widgets ---
export const ClockWidget = ({ data }: WidgetProps) => {
    const [time, setTime] = useState(new Date());
    useEffect(() => {
        const t = setInterval(() => setTime(new Date()), 1000);
        return () => clearInterval(t);
    }, []);
    return (
        <div className="flex items-center justify-center h-full text-4xl font-mono p-4 font-light tracking-tighter" style={{color: data.config.textColor}}>
            {time.toLocaleTimeString()}
        </div>
    );
};

export const NoteWidget = ({ data }: WidgetProps) => (
    <div className="p-4 h-full overflow-auto whitespace-pre-wrap font-mono text-sm leading-relaxed" style={{color: data.config.textColor}}>
        {data.content?.text || data.config.templateString || 'Double click to edit note...'}
    </div>
);

export const ExecuteWidget = ({ data }: WidgetProps) => {
    const throttleRef = useRef(0);
    
    // Listen for trigger events from AI or other widgets
    useEffect(() => {
        const id = `TRIGGER_WIDGET:${data.id}`;
        const unsub = eventBus.on(id, () => {
             const now = Date.now();
             if (now - throttleRef.current > 1000) {
                 handleClick();
                 throttleRef.current = now;
             }
        });
        return () => unsub();
    }, [data.id]);

    const handleClick = async () => {
        const { endpoint, method, headers, webhookUrl } = data.config;
        if(endpoint) {
             try {
                const h = headers ? JSON.parse(headers) : {};
                const authH = getAuthHeaders(data.config);
                await fetch(endpoint, { method: method || 'POST', headers: {...h, ...authH} });
                
                // Broadcast result
                if(webhookUrl) {
                    fetch(webhookUrl, { method: 'POST', body: JSON.stringify({status: 'executed', widgetId: data.id})});
                }
             } catch(e) { console.error(e); }
        }
    };

    return (
        <div className="flex items-center justify-center h-full">
            <button onClick={handleClick} className="bg-carbon-gray80 hover:bg-white hover:text-black text-white font-bold py-3 px-6 shadow-none active:scale-95 font-mono text-sm uppercase tracking-widest transition-colors border border-transparent hover:border-google-blue">
                {data.config.buttonLabel || 'EXECUTE'}
            </button>
        </div>
    );
};

export const LinkWidget = ({ data }: WidgetProps) => (
    <a href={data.config.linkUrl} target="_blank" rel="noopener noreferrer" className="flex flex-col items-center justify-center h-full p-4 hover:bg-white/5 transition-colors group">
        <div className="text-gray-500 group-hover:text-google-blue mb-3 transform group-hover:scale-110 transition-transform duration-300">
           <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="w-10 h-10"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" /><polyline points="15 3 21 3 21 9" /><line x1="10" y1="14" x2="21" y2="3" /></svg>
        </div>
        <div className="text-xs font-bold uppercase tracking-widest" style={{ color: data.config.textColor }}>OPEN LINK</div>
    </a>
);

export const AIChatWidget = ({ data, allowUnsafeEval }: WidgetProps) => {
    const [messages, setMessages] = useState<{role: string, content: string}[]>([]);
    const [input, setInput] = useState("");
    const [loading, setLoading] = useState(false);
    
    // Load persisted history
    useEffect(() => {
        const hist = storageService.loadRuntimeState(data.id);
        if(hist) setMessages(hist);
    }, [data.id]);

    const send = async () => {
        if(!input.trim()) return;
        const userMsg = {role: 'user', content: input};
        const newMsgs = [...messages, userMsg];
        setMessages(newMsgs);
        storageService.saveRuntimeState(data.id, newMsgs);
        
        setInput("");
        setLoading(true);
        try {
            // Context Awareness: Inject dashboard state if enabled
            let prompt = input;
            if (data.config.enableContextAwareness) {
                // In a real app, we'd gather data from other widgets via the event bus buffer or shared state
                // For this demo, we assume the AI is just chatty
            }
            
            const reply = await geminiService.askGemini(prompt);
            
            // Tool Execution Parsing (Naive)
            if (reply.includes('{"tool":')) {
                try {
                    const match = reply.match(/\{"tool":.*?\}/);
                    if (match) {
                        const tool = JSON.parse(match[0]);
                        if (tool.tool === 'trigger' && tool.widgetId) {
                            eventBus.emit(`TRIGGER_WIDGET:${tool.widgetId}`, {});
                        }
                    }
                } catch(e) {}
            }

            const finalMsgs = [...newMsgs, {role: 'assistant', content: reply}];
            setMessages(finalMsgs);
            storageService.saveRuntimeState(data.id, finalMsgs);
        } catch(e) {
            setMessages(p => [...p, {role: 'system', content: "Error: " + e}]);
        }
        setLoading(false);
    };

    return (
        <div className="flex flex-col h-full p-2 text-xs font-mono">
            <div className="flex-1 overflow-y-auto space-y-3 mb-2 p-2">
                {messages.map((m, i) => (
                    <div key={i} className={`p-3 border ${m.role === 'user' ? 'bg-blue-900/10 border-blue-900/30 ml-4' : 'bg-carbon-gray100 border-carbon-gray80 mr-4'}`}>
                        <strong className="block opacity-50 mb-1 text-[10px] uppercase tracking-wider text-google-blue">{m.role}</strong>
                        <div className="prose prose-invert prose-xs leading-relaxed">
                           <ReactMarkdown>{m.content}</ReactMarkdown>
                        </div>
                    </div>
                ))}
                {loading && <div className="text-gray-500 italic animate-pulse px-2">Processing...</div>}
            </div>
            <div className="flex gap-2">
                <input className="flex-1 bg-black border border-carbon-gray80 p-2 text-white text-xs outline-none focus:border-google-blue transition-colors" value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => e.key === 'Enter' && send()} placeholder="COMMAND..." />
                <button onClick={send} className="bg-google-blue px-4 py-1 text-white font-bold text-xs uppercase tracking-widest hover:bg-white hover:text-black transition-colors">Send</button>
            </div>
        </div>
    );
};

export const IframeWidget = ({ data }: WidgetProps) => (
    <iframe src={data.config.iframeUrl} className="w-full h-full border-0 bg-white" title={data.title} />
);

export const ImageWidget = ({ data }: WidgetProps) => {
    const [blobUrl, setBlobUrl] = useState<string | null>(null);
    const blobRef = useRef<string | null>(null);

    const cleanup = () => {
        if (blobRef.current) {
            URL.revokeObjectURL(blobRef.current);
            blobRef.current = null;
        }
    };

    const fetchImage = async () => {
        const { imageUrl, authType } = data.config;
        if (!imageUrl) return;

        if (authType && authType !== 'none') {
             try {
                 const headers = getAuthHeaders(data.config);
                 const res = await fetch(imageUrl, { headers });
                 const blob = await res.blob();
                 cleanup(); // Clear old
                 const url = URL.createObjectURL(blob);
                 blobRef.current = url;
                 setBlobUrl(url);
             } catch(e) { console.error("Image fetch failed", e); }
        } else {
             // Basic cache busting for public images
             setBlobUrl(`${imageUrl}${imageUrl.includes('?') ? '&' : '?'}t=${Date.now()}`);
        }
    };

    useEffect(() => {
        fetchImage();
        if (data.config.refreshInterval) {
            const i = setInterval(fetchImage, data.config.refreshInterval * 1000);
            return () => { clearInterval(i); cleanup(); };
        }
        return cleanup;
    }, [data.config.imageUrl, data.config.refreshInterval, data.config.authType]);

    return (
        <img src={blobUrl || ''} className="w-full h-full object-cover" alt={data.title} />
    );
};

// --- Universal Data Widget ---
const UniversalWidgetInner: React.FC<WidgetProps> = ({ data, corsProxy, allowUnsafeEval }) => {
  const [chartData, setChartData] = useState<any[]>([]);
  const [rawDataObj, setRawDataObj] = useState<any>(null); 
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [listHistory, setListHistory] = useState<any[]>([]);
  const historyRef = useRef<any[]>([]);
  const lastBroadcast = useRef(0);

  // Load persisted history on mount
  useEffect(() => {
    if (data.config.enableHistory) {
      const saved = storageService.loadRuntimeState(data.id);
      if (saved && Array.isArray(saved)) {
        historyRef.current = saved;
        setChartData(saved);
      }
    }
  }, [data.id, data.config.enableHistory]);

  const applyTransform = (rawData: any, code: string) => {
    if (!allowUnsafeEval) return rawData;
    try {
      const fn = new Function('data', code);
      return fn(rawData);
    } catch (e) {
      console.error("Transform Error:", e);
      return rawData;
    }
  };

  const processData = (rawData: any) => {
    const { dataKey, renderType, listLimit, jsTransform, enableHistory, historyLimit, broadcastId, webhookUrl } = data.config;
    
    let transformResult = rawData;
    if (jsTransform && jsTransform.trim()) {
      transformResult = applyTransform(rawData, jsTransform);
    }
    setRawDataObj(transformResult);

    // Broadcast (Loop Protection)
    const now = Date.now();
    if (now - lastBroadcast.current > 500) { // Max 2 broadcasts per second
        eventBus.emit('DATA_UPDATE', { widgetId: data.id, data: transformResult });
        
        if (broadcastId) {
            eventBus.emit(broadcastId, transformResult);
        }
        
        // Outbound Webhook
        if (webhookUrl && webhookUrl.startsWith('http')) {
            fetch(webhookUrl, { 
                method: 'POST', 
                headers: {'Content-Type': 'application/json'},
                body: JSON.stringify({ widgetId: data.id, timestamp: now, data: transformResult }) 
            }).catch(err => console.error("Webhook failed", err));
        }

        lastBroadcast.current = now;
    }

    let finalData = dataKey ? getNested(transformResult, dataKey) : transformResult;

    // Normalization
    let normalizedData: any[] = [];
    if (Array.isArray(finalData)) {
      normalizedData = finalData;
    } else if (finalData !== undefined && finalData !== null) {
      normalizedData = [finalData];
    }

    // --- History / Trending Logic ---
    if (enableHistory) {
        const limit = historyLimit || 50;
        const newPoints = Array.isArray(finalData) ? finalData : [finalData];
        
        const timestampedPoints = newPoints.map(p => {
            if (typeof p === 'object' && p !== null) return { ...p, _ts: Date.now() };
            return { value: p, _ts: Date.now() };
        });

        const newHistory = [...historyRef.current, ...timestampedPoints].slice(-limit);
        historyRef.current = newHistory;
        setChartData(newHistory);
        storageService.saveRuntimeState(data.id, newHistory);
    } else {
        // Fix: Even without history, ensure chart data has _ts for rendering
        const displayPoints = normalizedData.map(p => {
             if (typeof p === 'object' && p !== null) return { ...p, _ts: Date.now() };
             return { value: p, _ts: Date.now() };
        });
        setChartData(displayPoints);
    }

    if (renderType === RenderType.LIST) {
      setListHistory(prev => {
        const newItem = normalizedData[0];
        const newHistory = [newItem, ...prev];
        return newHistory.slice(listLimit || 10);
      });
    }
  };

  const fetchData = async () => {
    const { sourceType, endpoint, method, headers, renderType } = data.config;
    
    // Static / Mock Source Logic
    if (sourceType === 'static') {
      const val = Math.floor(Math.random() * 50) + 20;
      const mockData = {
        time: new Date().toLocaleTimeString(),
        value: val,
        status: val > 60 ? 'HIGH' : 'OK',
        cpu: val,
        mem: val * 10
      };
      
      const isChart = [RenderType.LINE, RenderType.BAR, RenderType.AREA].includes(renderType as RenderType);
      
      // If history is enabled but empty (first load), generate a trend line so chart isn't empty
      if (data.config.enableHistory && historyRef.current.length === 0 && isChart) {
          const arr = Array.from({length: 20}, (_, i) => ({ ...mockData, value: Math.floor(Math.random() * 50) + 20, _ts: Date.now() - (20-i)*1000 }));
          historyRef.current = arr;
          setChartData(arr);
          storageService.saveRuntimeState(data.id, arr);
      } else {
         // Just append new point
         processData(mockData);
      }
      return;
    }

    // API Source Logic
    if (sourceType === 'api' && endpoint) {
      setLoading(true);
      try {
        const h = headers ? JSON.parse(headers) : {};
        const authH = getAuthHeaders(data.config);
        const url = buildUrl(endpoint, corsProxy);
        
        const res = await fetch(url, {
          method: method || 'GET',
          headers: { 'Content-Type': 'application/json', ...h, ...authH }
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = await res.json();
        processData(json);
        setError(null);
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Fetch Failed');
      } finally {
        setLoading(false);
      }
    }
  };

  const { sourceType, endpoint, refreshInterval, method, headers, renderType, dataKey, listenId, broadcastId, allowUnsafeEval: configUnsafe } = data.config;

  // IMPORTANT: Exclude x/y/w/h from dependency array to prevent fetching during drag
  useEffect(() => {
    if (sourceType !== 'event') {
      fetchData();
    }
    if (sourceType !== 'event' && refreshInterval) {
      const intervalMs = refreshInterval * 1000;
      const interval = setInterval(fetchData, intervalMs);
      return () => clearInterval(interval);
    }
    if (sourceType === 'event' && listenId) {
      const unsubscribe = eventBus.on(listenId, (payload) => {
        // Prevent immediate loop if listening to own broadcast
        if (broadcastId === listenId) return;
        processData(payload);
      });
      return () => unsubscribe();
    }
  }, [sourceType, endpoint, refreshInterval, method, headers, renderType, dataKey, listenId, broadcastId, configUnsafe, corsProxy, allowUnsafeEval]); 

  const renderVisuals = () => {
    if (loading && chartData.length === 0) return <div className="text-xs text-gray-500 p-4 animate-pulse">Initializing Link...</div>;
    if (error) return <div className="text-xs text-google-red p-4 border border-red-900/50 bg-red-900/10 h-full flex items-center justify-center">ERR: {error}</div>;

    const { renderType, chartColor, textColor, xAxisKey, yAxisKey, fontSize, textAlign, successMatch, errorMatch, minValue, maxValue, unit, templateString } = data.config;
    const color = chartColor || '#4285F4';
    const txtColor = textColor || '#f4f4f4';
    const align = textAlign || 'text-center';
    const font = fontSize || 'text-4xl';

    const getSingleValue = () => {
        const pt = chartData[chartData.length - 1];
        if (!pt) return 0;
        
        let val: any = pt;
        if (typeof pt === 'object') {
           if (yAxisKey) val = getNested(pt, yAxisKey);
           else if (pt.value !== undefined) val = pt.value;
        }
        
        if (val !== undefined && val !== null && !isNaN(parseFloat(val))) {
          return parseFloat(val);
        }
        return 0;
    };
    
    const getDisplayValue = () => {
      const pt = chartData[chartData.length - 1];
      if (!pt) return '--';
      if (typeof pt === 'object' && yAxisKey) return getNested(pt, yAxisKey);
      if (typeof pt === 'object' && pt.value !== undefined) return pt.value;
      if (typeof pt === 'object') return JSON.stringify(pt);
      return pt;
    };

    if (renderType === RenderType.TEMPLATE) {
      let content = templateString || "No template configured.";
      if (rawDataObj) {
        try {
            content = content.replace(/{{\s*([\w.\[\]]+)\s*}}/g, (_, key) => {
               const val = getNested(rawDataObj, key);
               return val !== undefined ? String(val) : '??';
            });
        } catch (e) {
            content = "Template Error";
        }
      }

      return (
        <div className={`p-4 h-full overflow-y-auto ${align} w-full`} style={{ color: txtColor }}>
           <div className="prose prose-invert prose-sm max-w-none">
             <ReactMarkdown>
               {content}
             </ReactMarkdown>
           </div>
        </div>
      );
    }

    if (renderType === RenderType.GAUGE) {
      const value = getSingleValue();
      const min = minValue || 0;
      const max = maxValue || 100;
      const percentage = Math.min(Math.max((value - min) / (max - min), 0), 1);
      
      return (
        <div className="flex flex-col items-center justify-center h-full w-full relative p-2 font-mono">
           <svg viewBox="0 0 100 50" className="w-full h-full max-h-[120px]">
             <path d="M 10 50 A 40 40 0 0 1 90 50" stroke="#333" strokeWidth="8" fill="none" />
             <path 
               d="M 10 50 A 40 40 0 0 1 90 50" 
               stroke={color} 
               strokeWidth="8" 
               fill="none"
               strokeDasharray="126"
               strokeDashoffset={126 - (126 * percentage)}
               className="transition-all duration-1000 ease-out"
             />
           </svg>
           <div className={`absolute bottom-0 text-center mb-2`}>
             <div className={`${font} font-bold leading-none`} style={{ color: txtColor }}>{value}</div>
             <div className="text-[10px] text-gray-500 uppercase tracking-widest mt-1">{unit}</div>
           </div>
        </div>
      );
    }

    if (renderType === RenderType.PROGRESS) {
       const value = getSingleValue();
       const min = minValue || 0;
       const max = maxValue || 100;
       const percentage = Math.min(Math.max((value - min) / (max - min), 0), 1) * 100;
       
       return (
         <div className="flex flex-col items-center justify-center h-full p-6 w-full font-mono">
           <div className="w-full flex justify-between text-xs text-gray-400 mb-2 font-bold uppercase tracking-wider">
             <span>Metric</span>
             <span style={{color: txtColor}}>{value} {unit}</span>
           </div>
           <div className="w-full h-2 bg-carbon-gray80 overflow-hidden relative">
             <div 
               className="h-full transition-all duration-500 ease-out" 
               style={{ width: `${percentage}%`, backgroundColor: color }}
             />
           </div>
           <div className="w-full flex justify-between text-[10px] text-gray-600 mt-2 font-mono">
              <span>{min}</span>
              <span>{max}</span>
           </div>
         </div>
       );
    }

    if (renderType === RenderType.CALLOUT || renderType === RenderType.METRIC) {
      return (
        <div className={`flex flex-col items-center justify-center h-full p-4 ${align} w-full font-mono`}>
          <span className={`${font} font-bold tracking-tighter`} style={{ color: txtColor }}>{String(getDisplayValue())}</span>
          {unit && <span className="text-xs uppercase tracking-widest opacity-60 mt-1" style={{color: txtColor}}>{unit}</span>}
          {xAxisKey && chartData[0] && <span className="text-[10px] text-gray-500 mt-2">{String(getNested(chartData[0], xAxisKey))}</span>}
        </div>
      );
    }

    if (renderType === RenderType.STATUS) {
      const val = getDisplayValue();
      const strVal = String(val);
      
      let statusColor = 'text-google-yellow';
      let Icon = IconAlert;

      if (successMatch && (strVal === successMatch || new RegExp(successMatch).test(strVal))) {
        statusColor = 'text-google-green';
        Icon = IconCheck;
      } else if (errorMatch && (strVal === errorMatch || new RegExp(errorMatch).test(strVal))) {
        statusColor = 'text-google-red';
        Icon = IconXCircle;
      }

      return (
        <div className="flex flex-col items-center justify-center h-full p-4 w-full font-mono">
          <div className={`w-12 h-12 ${statusColor} mb-2`}>
            <Icon />
          </div>
          <div className="text-xs font-bold uppercase tracking-widest" style={{ color: txtColor }}>
             {strVal}
          </div>
        </div>
      );
    }

    if (renderType === RenderType.LIST) {
      const itemsToRender = data.config.sourceType === 'event' ? listHistory : chartData;
      return (
        <div className="h-full w-full overflow-y-auto p-2 space-y-1 font-mono">
          {itemsToRender.map((item, i) => {
            const val = yAxisKey ? getNested(item, yAxisKey) : (typeof item === 'object' ? JSON.stringify(item) : item);
            return (
              <div key={i} className="text-xs border-b border-carbon-gray80 py-1 last:border-0 truncate flex gap-2" style={{ color: txtColor }}>
                <span className="opacity-40 text-[10px] w-14 shrink-0">{new Date().toLocaleTimeString()}</span>
                <span className="truncate">{String(val)}</span>
              </div>
            );
          })}
        </div>
      );
    }

    // Charts
    if ([RenderType.LINE, RenderType.BAR, RenderType.AREA].includes(renderType as RenderType)) {
      const ChartComponent = renderType === RenderType.BAR ? BarChart : (renderType === RenderType.AREA ? AreaChart : LineChart);
      const DataComponent = renderType === RenderType.BAR ? Bar : (renderType === RenderType.AREA ? Area : Line);
      
      const dataKeyToUse = yAxisKey || 'value';
      const xAxisKeyToUse = xAxisKey || '_ts'; 

      return (
        <div className="absolute inset-0">
          <ResponsiveContainer width="100%" height="100%">
            <ChartComponent data={chartData} margin={{top: 10, right: 10, left: 10, bottom: 5}}>
              <CartesianGrid strokeDasharray="3 3" stroke="#262626" vertical={false} />
              <XAxis dataKey={xAxisKeyToUse} hide={true} />
              <YAxis hide={false} domain={['auto', 'auto']} tick={{fontSize: 9, fill: '#666', fontFamily: 'monospace'}} axisLine={false} tickLine={false} width={30} />
              <Tooltip 
                contentStyle={{ backgroundColor: '#161616', border: '1px solid #333', color: '#f4f4f4', fontSize: '11px', fontFamily: '"JetBrains Mono", monospace', boxShadow: '0 4px 12px rgba(0,0,0,0.5)' }}
                itemStyle={{ color: color }}
                labelStyle={{ display: 'none' }}
                cursor={{ stroke: '#333' }}
              />
              <DataComponent 
                type="monotone" 
                dataKey={dataKeyToUse} 
                stroke={color} 
                fill={renderType === RenderType.AREA ? color : color}
                fillOpacity={renderType === RenderType.AREA ? 0.1 : 1}
                strokeWidth={1.5} 
                dot={false}
                activeDot={{r: 4, strokeWidth: 0}}
                isAnimationActive={true}
              />
            </ChartComponent>
          </ResponsiveContainer>
        </div>
      );
    }

    return (
      <div className="overflow-auto h-full w-full text-[10px] font-mono p-2 text-green-400 bg-black/50">
        <pre>{JSON.stringify(chartData, null, 2)}</pre>
      </div>
    );
  };

  return (
    <div className="h-full w-full relative group font-mono" style={{ backgroundColor: data.config.backgroundColor || 'transparent' }}>
       {renderVisuals()}
       
       {/* Status Overlays */}
       <div className="absolute top-1 right-1 opacity-0 group-hover:opacity-100 transition-opacity flex gap-1 z-10 pointer-events-none">
         {data.config.sourceType !== 'event' && (
           <div className="text-[9px] bg-black/80 px-1 text-gray-400 border border-gray-800 uppercase tracking-wider">LIVE</div>
         )}
         {data.config.sourceType === 'event' && (
            <div className="text-[9px] bg-black/80 px-1 text-google-yellow border border-yellow-900/50 uppercase tracking-wider">EVENT:{data.config.listenId}</div>
         )}
         {corsProxy && data.config.sourceType === 'api' && (
            <div className="text-[9px] bg-blue-900/20 px-1 text-blue-300 border border-blue-900/50 uppercase tracking-wider">PROXY</div>
         )}
       </div>
    </div>
  );
};
export const UniversalWidget = (props: WidgetProps) => <WidgetErrorBoundary title={props.data.title}><UniversalWidgetInner {...props} /></WidgetErrorBoundary>;
