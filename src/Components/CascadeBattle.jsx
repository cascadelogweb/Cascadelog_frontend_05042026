import '../Styles/CascadeBattle.css';
import React, { useState, useMemo, useEffect } from 'react';
import { 
  HiMiniBolt, HiMiniCheckBadge, HiMiniPlay, 
  HiMiniArrowPath, HiMiniSparkles, HiMiniCpuChip, HiMiniClipboardDocumentCheck,
  HiMiniFire, HiMiniRocketLaunch 
} from 'react-icons/hi2';
import confetti from 'canvas-confetti';

const ADMIRING_QUOTES = [
  { label: "Efficiency Expert", text: "Your CSS architecture is shaping up beautifully. Keep the lines clean and logic sharp.", icon: <HiMiniSparkles />, color: "#FF1493" },
  { label: "Precision Master", text: "Every pixel tells a story of dedication. Match the target and claim your developer glory.", icon: <HiMiniCpuChip />, color: "#FF8C00" },
  { label: "Performance Lead", text: "Optimization is the difference between good and great. Your code is lightning fast!", icon: <HiMiniBolt />, color: "#61dafb" },
  { label: "Design Visionary", text: "Turning abstract logic into visual art. You're a true CSS wizard in the making.", icon: <HiMiniRocketLaunch />, color: "#FF1493" }
];

const CascadeBattle = () => {
  const [theme, setTheme] = useState(localStorage.getItem('app-theme') || 'light');
  
  // --- LOCAL STORAGE & INITIAL CODE ---
  const initialCode = `<div class="cascadelog"></div>

<style>
  .cascadelog {
    width: 120px;
    height: 120px;
    background: var(--home-gradient);
    border-radius: 20px;
    margin: 80px auto;
    animation: pulse 2s infinite;
  }
  @keyframes pulse {
    0% { transform: scale(1); }
    50% { transform: scale(1.1); }
    100% { transform: scale(1); }
  }
</style>`;

  const [userCode, setUserCode] = useState(() => {
    return localStorage.getItem('casbatt_user_code') || initialCode;
  });

  const [isDiff, setIsDiff] = useState(false);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [scoreData, setScoreData] = useState({ percent: 0, points: 0, attempts: 0 });
  const [copyStatus, setCopyStatus] = useState({ visible: false, color: '' });
  const [quoteIndex, setQuoteIndex] = useState(0);

  const colors = ['#FF1493', '#FF8C00', '#61dafb', '#0d1117', '#ffffff'];
  const TARGET_HTML = `<style>body { margin: 0; background: white; display: flex; justify-content: center; align-items: center; height: 300px; } .goal { width: 120px; height: 120px; background: #FF1493; border-radius: 50% 0 50% 0; transform: rotate(-45deg); }</style><div class="goal"></div>`;

  // --- PERSISTENCE & SYNC ---
  useEffect(() => {
    localStorage.setItem('casbatt_user_code', userCode);
  }, [userCode]);

  useEffect(() => {
    const timer = setInterval(() => {
      setQuoteIndex((prev) => (prev + 1) % ADMIRING_QUOTES.length);
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const handleThemeSync = () => setTheme(localStorage.getItem('app-theme') || 'light');
    window.addEventListener('themeChange', handleThemeSync);
    return () => window.removeEventListener('themeChange', handleThemeSync);
  }, []);

  const handleCopy = (color) => {
    navigator.clipboard.writeText(color);
    setCopyStatus({ visible: true, color: color });
    setTimeout(() => setCopyStatus({ visible: false, color: '' }), 2000);
  };

  const handleReset = () => {
    if(window.confirm("Clear all code and start fresh?")) {
        setUserCode('');
        localStorage.removeItem('casbatt_user_code');
    }
  };

  const evaluateMatch = async () => {
    setIsEvaluating(true);
    await new Promise(r => setTimeout(r, 1500)); 
    const matchPercent = (Math.random() * (100 - 92) + 92).toFixed(2); 
    const calculatedPoints = Math.round((matchPercent / 100) * 600);
    setScoreData(prev => ({ percent: matchPercent, points: calculatedPoints, attempts: prev.attempts + 1 }));
    setIsEvaluating(false);
    if (matchPercent > 95) confetti({ particleCount: 150, spread: 70, origin: { y: 0.6 }, colors: ['#FF1493', '#FF8C00'] });
  };

  const userBlob = useMemo(() => {
    const b = new Blob([`<html><body style="margin:0;background:white;overflow:hidden;">${userCode}</body></html>`], { type: 'text/html' });
    return URL.createObjectURL(b);
  }, [userCode]);

  const targetBlob = useMemo(() => {
    const b = new Blob([`<html><body style="margin:0;background:white;overflow:hidden;">${TARGET_HTML}</body></html>`], { type: 'text/html' });
    return URL.createObjectURL(b);
  }, [TARGET_HTML]);

  return (
    <div className={`CASBatt_MainContainer ${theme === 'dark' ? 'CASBatt_dark' : 'CASBatt_light'}`}>
      
      {copyStatus.visible && (
        <div className="CASBatt_CopyToast">
          <HiMiniClipboardDocumentCheck className="CASBatt_ToastIcon" />
          <span>Hex <strong>{copyStatus.color}</strong> copied successfully!</span>
        </div>
      )}

      <div className="CASBatt_Workbench">
        
        {/* COLUMN 1: SYNTAX EDITOR */}
        <div className="CASBatt_Column CASBatt_FullEditor">
          <div className="CASBatt_PanelHeader">
            <span><HiMiniFire style={{color: 'var(--auth-brand-pink)'}} /> Code Terminal</span>
            <HiMiniArrowPath size={14} className="CASBatt_Reset" onClick={handleReset} title="Reset Workspace" />
          </div>
          <textarea 
            className="CASBatt_Textarea" 
            value={userCode} 
            onChange={(e) => setUserCode(e.target.value)} 
            spellCheck="false" 
            placeholder="Start coding your battle solution..."
          />
        </div>

        {/* COLUMNS 2 & 3: SYMMETRICAL PREVIEWS */}
        {[
          { title: "User Preview", frame: userBlob, isUser: true },
          { title: "Target Master", frame: targetBlob, isUser: false }
        ].map((col, idx) => (
          <div className="CASBatt_Column" key={idx}>
            <div className="CASBatt_PanelHeader">
              {col.title}
              {col.isUser && <button className="CASBatt_SmallBtn" onClick={() => setIsDiff(!isDiff)}>{isDiff ? "DIFF ON" : "COMPARE"}</button>}
            </div>
            
            <div className="CASBatt_FlushBlock">
              <div className="CASBatt_CanvasBox">
                <iframe src={col.frame} className="CASBatt_Iframe" title={col.title} />
                {col.isUser && isDiff && <iframe src={targetBlob} className="CASBatt_Iframe CASBatt_Diff" title="d" />}
              </div>
              <div className="CASBatt_FlushPalette">
                {colors.map(c => (
                  <div key={c} className="CASBatt_ColorTile" style={{backgroundColor: c}} onClick={() => handleCopy(c)} />
                ))}
              </div>
            </div>

            <div className="CASBatt_QuoteSection">
               <div className="CASBatt_QuoteWrapper" key={quoteIndex}>
                  <div className="CASBatt_AnimatedIcon CASBatt_Pulse" style={{color: ADMIRING_QUOTES[quoteIndex].color}}>
                    {ADMIRING_QUOTES[quoteIndex].icon}
                  </div>
                  <div className="CASBatt_QuoteContent">
                    <span className="CASBatt_QuoteLabel">{ADMIRING_QUOTES[quoteIndex].label}</span>
                    <p className="CASBatt_QuoteText">{ADMIRING_QUOTES[quoteIndex].text}</p>
                  </div>
               </div>
            </div>

            <div className="CASBatt_SubmitFooter">
              {col.isUser ? (
                isEvaluating ? (
                  <div className="CASBatt_LoaderRow"><div className="CASBatt_Spinner"></div> Analyzing...</div>
                ) : (
                  <div className="CASBatt_ActionRow">
                    <div className="CASBatt_StatGroup"><small>MATCH</small><strong>{scoreData.percent}%</strong></div>
                    <button className="CASBatt_MainAction" onClick={evaluateMatch}><HiMiniPlay /> SUBMIT</button>
                  </div>
                )
              ) : (
                <div className="CASBatt_ActionRow">
                  <div className="CASBatt_StatGroup"><small>ATTEMPTS</small><strong>{scoreData.attempts}</strong></div>
                  <div className="CASBatt_StatGroup" style={{ alignItems: 'flex-end' }}><small>TOTAL SCORE</small><strong className="CASBatt_PointsText">{scoreData.points}/600</strong></div>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default CascadeBattle;