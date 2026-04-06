import React from 'react';
import { Brain } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, RadarChart, Radar, PolarGrid, PolarAngleAxis } from 'recharts';
const MODELS = [
  { name: 'RoBERTa Text', accuracy: 95.3, precision: 94.8, recall: 95.1, f1: 94.9, latency: 120, classes: 7 },
  { name: 'CNN-LSTM Audio', accuracy: 93.8, precision: 93.2, recall: 94.1, f1: 93.6, latency: 280, classes: 7 },
  { name: 'EfficientNet Facial', accuracy: 94.1, precision: 93.7, recall: 94.4, f1: 94.0, latency: 195, classes: 7 },
  { name: 'Fusion Ensemble', accuracy: 96.2, precision: 95.9, recall: 96.4, f1: 96.1, latency: 640, classes: 7 },
];
const confusion = [
  { emotion: 'Joy', joy: 94, sadness: 2, anger: 1, fear: 1, surprise: 1, disgust: 0, neutral: 1 },
  { emotion: 'Sadness', joy: 1, sadness: 93, anger: 2, fear: 2, surprise: 0, disgust: 1, neutral: 1 },
  { emotion: 'Anger', joy: 0, sadness: 2, anger: 95, fear: 1, surprise: 0, disgust: 1, neutral: 1 },
  { emotion: 'Fear', joy: 1, sadness: 3, anger: 1, fear: 92, surprise: 2, disgust: 0, neutral: 1 },
  { emotion: 'Surprise', joy: 2, sadness: 0, anger: 0, fear: 2, surprise: 94, disgust: 1, neutral: 1 },
  { emotion: 'Disgust', joy: 0, sadness: 1, anger: 2, fear: 0, surprise: 1, disgust: 95, neutral: 1 },
  { emotion: 'Neutral', joy: 1, sadness: 1, anger: 0, fear: 1, surprise: 0, disgust: 0, neutral: 97 },
];
export default function AdminAIMetrics() {
  const barData = MODELS.map(m => ({ name: m.name.split(' ')[0], accuracy: m.accuracy, f1: m.f1 }));
  const radarData = [
    { subject: 'Accuracy', RoBERTa: 95.3, Audio: 93.8, Facial: 94.1, Fusion: 96.2 },
    { subject: 'Precision', RoBERTa: 94.8, Audio: 93.2, Facial: 93.7, Fusion: 95.9 },
    { subject: 'Recall', RoBERTa: 95.1, Audio: 94.1, Facial: 94.4, Fusion: 96.4 },
    { subject: 'F1', RoBERTa: 94.9, Audio: 93.6, Facial: 94.0, Fusion: 96.1 },
  ];
  return (
    <div className="p-6 space-y-5">
      <div className="flex items-center gap-2.5"><Brain className="w-5 h-5 text-pulse" /><h1 className="font-display text-lg font-bold text-text-primary">AI Model Performance Metrics</h1></div>
      <div className="grid grid-cols-4 gap-3">
        {MODELS.map(m => (
          <div key={m.name} className="glass rounded-xl p-4">
            <p className="text-xs text-text-muted mb-2">{m.name}</p>
            <p className="text-2xl font-display font-black text-accent">{m.accuracy}%</p>
            <p className="text-xs text-text-muted">Accuracy</p>
            <div className="mt-3 space-y-1.5 text-xs font-mono">
              {[['Precision',m.precision],['Recall',m.recall],['F1',m.f1],['Latency',`${m.latency}ms`]].map(([k,v]) => (
                <div key={k as string} className="flex justify-between"><span className="text-text-muted">{k}</span><span className="text-text-secondary">{v}</span></div>
              ))}
            </div>
          </div>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="glass rounded-xl p-4">
          <p className="text-sm font-display font-semibold text-text-primary mb-3">Accuracy & F1 Comparison</p>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={barData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1a2540" />
              <XAxis dataKey="name" tick={{ fill: '#4a5568', fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis domain={[88, 100]} tick={{ fill: '#4a5568', fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ background: '#0f1628', border: '1px solid #1a2540', borderRadius: 8, fontSize: 12 }} />
              <Bar dataKey="accuracy" fill="#00d4ff" radius={[4,4,0,0]} opacity={0.8} name="Accuracy" />
              <Bar dataKey="f1" fill="#7c3aed" radius={[4,4,0,0]} opacity={0.8} name="F1 Score" />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="glass rounded-xl p-4">
          <p className="text-sm font-display font-semibold text-text-primary mb-3">Multi-Model Performance Radar</p>
          <ResponsiveContainer width="100%" height={180}>
            <RadarChart data={radarData}>
              <PolarGrid stroke="#1a2540" />
              <PolarAngleAxis dataKey="subject" tick={{ fill: '#8b9ab5', fontSize: 10 }} />
              {['RoBERTa','Audio','Facial','Fusion'].map((k, i) => (
                <Radar key={k} dataKey={k} stroke={['#00d4ff','#ec4899','#10b981','#7c3aed'][i]} fill={['#00d4ff','#ec4899','#10b981','#7c3aed'][i]} fillOpacity={0.08} strokeWidth={1.5} />
              ))}
            </RadarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
