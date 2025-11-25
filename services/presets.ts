
import { WidgetConfig, WidgetType, RenderType } from '../types';

export interface WidgetPreset {
  name: string;
  description: string;
  type: WidgetType;
  config: Partial<WidgetConfig>;
}

export const WIDGET_PRESETS: WidgetPreset[] = [
  {
    name: "Weather (OpenMeteo)",
    description: "Current temperature (No Auth required)",
    type: WidgetType.UNIVERSAL,
    config: {
      sourceType: 'api',
      endpoint: 'https://api.open-meteo.com/v1/forecast?latitude=40.71&longitude=-74.01&current_weather=true',
      dataKey: 'current_weather.temperature',
      renderType: RenderType.CALLOUT,
      title: 'NYC Temperature',
      unit: '°C',
      refreshInterval: 600
    }
  },
  {
    name: "IP Cam / Image",
    description: "Auto-refreshing Image URL",
    type: WidgetType.IMAGE,
    config: {
      imageUrl: 'https://picsum.photos/800/600',
      refreshInterval: 5,
      title: 'Security Feed',
      height: 'h-64'
    }
  },
  {
    name: "Dynamic Status Card",
    description: "Markdown with Variables",
    type: WidgetType.UNIVERSAL,
    config: {
      sourceType: 'static',
      renderType: RenderType.TEMPLATE,
      title: 'System Summary',
      templateString: "# System is **{{ status }}**\n\n- CPU: `{{ cpu }}%`\n- Memory: `{{ mem }}MB`\n\n> Updated at {{ time }}",
      refreshInterval: 5
    }
  },
  {
    name: "Crypto Price (CoinGecko)",
    description: "Bitcoin Price in USD",
    type: WidgetType.UNIVERSAL,
    config: {
      sourceType: 'api',
      endpoint: 'https://api.coingecko.com/api/v3/simple/price?ids=bitcoin&vs_currencies=usd',
      dataKey: 'bitcoin.usd',
      renderType: RenderType.CALLOUT,
      title: 'Bitcoin Price',
      unit: 'USD',
      chartColor: '#F7931A',
      refreshInterval: 60
    }
  },
  {
    name: "Server CPU Mock",
    description: "Simulated CPU Gauge",
    type: WidgetType.UNIVERSAL,
    config: {
      sourceType: 'static',
      renderType: RenderType.GAUGE,
      title: 'CPU Load',
      unit: '%',
      maxValue: 100,
      chartColor: '#FBBC05'
    }
  },
  {
    name: "Protected API (Example)",
    description: "Template for Basic Auth",
    type: WidgetType.UNIVERSAL,
    config: {
      sourceType: 'api',
      endpoint: 'https://httpbin.org/basic-auth/user/pass',
      authType: 'basic',
      authUsername: 'user',
      authPassword: 'pass',
      renderType: RenderType.JSON,
      title: 'Auth Test'
    }
  }
];
