import React, { useState, useEffect, useRef, useCallback } from 'react';
import { 
  FiMaximize, FiUploadCloud, FiX, 
  FiCheckCircle, FiColumns, FiAlignJustify, FiCalendar, 
  FiType, FiInfo 
} from 'react-icons/fi';
import { supabase } from './Auth/supabaseClient';
import API_BASE_URL from './Auth/Config';
import '../Styles/playground.css';

const Playground = () => {
  // --- CORE STATE ---
  const [html, setHtml] = useState('<h1>Hello World</h1>');
  const [css, setCss] = useState('h1 { color: #FF1493; }');
  const [js, setJs] = useState('');
  const [activeTab, setActiveTab] = useState('html');
  const [isUploaded, setIsUploaded] = useState(false);
  const [theme, setTheme] = useState(localStorage.getItem('app-theme') || 'light');

  // --- ADMIN & ROLE STATE ---
  const [isAdmin] = useState(localStorage.getItem('userRole')?.toLowerCase() === 'admin');
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [title, setTitle] = useState('');
  const [submissionType, setSubmissionType] = useState('dailyTasks');

  // --- LAYOUT & UI STATE ---
  const [srcDoc, setSrcDoc] = useState('');
  const [leftWidth, setLeftWidth] = useState(50);
  const [isResizing, setIsResizing] = useState(false);
  const [showSubmitPanel, setShowSubmitPanel] = useState(false);
  const [description, setDescription] = useState('');
  const [submitFiles, setSubmitFiles] = useState({ html: true, css: true, js: true });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState('');
  const [layout, setLayout] = useState('row');
  const [topHeight, setTopHeight] = useState(50);

  const playgroundRef = useRef(null);

  // --- THEME & PERSISTENCE ---
  useEffect(() => {
    localStorage.setItem('app-theme', theme);
    window.dispatchEvent(new Event('themeChange'));
  }, [theme]);

  useEffect(() => {
    const handleThemeChange = () => setTheme(localStorage.getItem('app-theme') || 'light');
    window.addEventListener('themeChange', handleThemeChange);
    return () => window.removeEventListener('themeChange', handleThemeChange);
  }, []);

  // --- LIVE PREVIEW ---
  useEffect(() => {
    const timeout = setTimeout(() => {
      setSrcDoc(`<html><style>${css}</style><body>${html}</body><script>${js}</script></html>`);
    }, 250);
    return () => clearTimeout(timeout);
  }, [html, css, js]);

  // --- RESIZING LOGIC ---
  const startResizing = useCallback(() => setIsResizing(true), []);
  const stopResizing = useCallback(() => setIsResizing(false), []);

  const resize = useCallback((e) => {
    if (isResizing && playgroundRef.current) {
      const containerRect = playgroundRef.current.getBoundingClientRect();
      if (layout === 'row') {
        const newWidth = ((e.clientX - containerRect.left) / containerRect.width) * 100;
        if (newWidth > 10 && newWidth < 90) setLeftWidth(newWidth);
      } else {
        const newHeight = ((e.clientY - containerRect.top) / containerRect.height) * 100;
        if (newHeight > 10 && newHeight < 90) setTopHeight(newHeight);
      }
    }
  }, [isResizing, layout]);

  useEffect(() => {
    window.addEventListener('mousemove', resize);
    window.addEventListener('mouseup', stopResizing);
    return () => {
      window.removeEventListener('mousemove', resize);
      window.removeEventListener('mouseup', stopResizing);
    };
  }, [resize, stopResizing]);

  // --- SUBMISSION LOGIC ---
  const handleSubmit = async () => {
    // Validation
    if (isAdmin) {
      if (!title.trim() || !description.trim() || !selectedDate) {
        setMessage("All fields are mandatory for Admin uploads.");
        return;
      }
    } else {
      if (!description.trim()) {
        setMessage("Description is mandatory.");
        return;
      }
    }

    setIsSubmitting(true);
    setMessage("");

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error("Authentication required.");

      const formData = new FormData();
      
      if (isAdmin) {
        // --- ADMIN BRANCH: Send to /api/admin/create-content ---
        formData.append('title', title);
        formData.append('description', description);
        formData.append('role', submissionType);
        formData.append('created_at', selectedDate);
        
        // Convert strings to Files for Multer backend
        formData.append('html', new File([html], 'admin_index.html', { type: 'text/plain' }));
        formData.append('css', new File([css], 'admin_style.css', { type: 'text/plain' }));

        const res = await fetch(`${API_BASE_URL}/api/admin/create-content`, {
          method: 'POST',
          headers: { 'Authorization': `Bearer ${session.access_token}` },
          body: formData
        });
        
        if (!res.ok) {
            const errorData = await res.json();
            throw new Error(errorData.error || "Admin publish failed.");
        }
        
      } else {
        // --- USER BRANCH: API Submission (Daily Tasks / CSS Battles) ---
        formData.append(submissionType === 'dailyTasks' ? 'description' : 'title', description);
        if (submitFiles.html) formData.append('html', new File([html], 'html.txt', { type: 'text/plain' }));
        if (submitFiles.css) formData.append('css', new File([css], 'css.txt', { type: 'text/plain' }));
        
        const endpoint = submissionType === 'dailyTasks' ? '/api/submissions/submit' : '/api/css-battles/submit';
        const res = await fetch(`${API_BASE_URL}${endpoint}`, {
          method: 'POST',
          headers: { 'Authorization': `Bearer ${session.access_token}` },
          body: formData
        });
        if (!res.ok) throw new Error("Upload failed.");
      }

      setMessage("Success!");
      setTimeout(() => {
        setShowSubmitPanel(false);
        setMessage("");
      }, 2000);
      
      setTitle("");
      setDescription("");

    } catch (err) {
      console.error("Submission Error:", err);
      setMessage(err.message || "Something went wrong.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className={`Play_container Play_${theme} ${layout === 'col' ? 'Play_col' : ''}`} ref={playgroundRef}>
      <div className="Play_workspace">
        <div className="Play_editorSection" style={layout === 'row' ? { width: `${leftWidth}%` } : { height: `${topHeight}%`, width: '100%' }}>
          <div className="Play_toolbar">
            <div className="Play_tabs">
              <button className={activeTab === 'html' ? 'active' : ''} onClick={() => setActiveTab('html')}>HTML</button>
              <button className={activeTab === 'css' ? 'active' : ''} onClick={() => setActiveTab('css')}>CSS</button>
              <button className={activeTab === 'js' ? 'active' : ''} onClick={() => setActiveTab('js')}>JS</button>
            </div>
            <div className="Play_actions">
              {!isUploaded && (
                <button onClick={() => setShowSubmitPanel(!showSubmitPanel)} className={showSubmitPanel ? 'active' : ''} title="Upload">
                  <FiUploadCloud />
                </button>
              )}
              <button onClick={() => setLayout(layout === 'row' ? 'col' : 'row')}>
                {layout === 'row' ? <FiAlignJustify /> : <FiColumns />}
              </button>
              <button onClick={() => { if (!document.fullscreenElement) playgroundRef.current.requestFullscreen(); else document.exitFullscreen(); }}>
                <FiMaximize />
              </button>
            </div>
          </div>

          {showSubmitPanel && (
            <div className="Play_submitPanel">
              <div className="Play_panelHeader">
                <h3>{isAdmin ? "Admin: Create Content" : "Submit Activity"}</h3>
                <button onClick={() => setShowSubmitPanel(false)}><FiX /></button>
              </div>
              <div className="Play_panelBody">
                <div className="Play_formGroup">
                  <label>Category *</label>
                  <select value={submissionType} onChange={(e) => setSubmissionType(e.target.value)} className="Play_select">
                    <option value="dailyTasks">Daily Task</option>
                    <option value="cssBattles">CSS Battle</option>
                  </select>
                </div>

                {isAdmin && (
                  <>
                    <div className="Play_formGroup">
                      <label><FiCalendar /> Scheduled Date *</label>
                      <input type="date" className="Play_input" value={selectedDate} onChange={(e) => setSelectedDate(e.target.value)} />
                    </div>
                    <div className="Play_formGroup">
                      <label><FiType /> Activity Title *</label>
                      <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Title" className="Play_input" />
                    </div>
                  </>
                )}

                <div className="Play_formGroup">
                  <label><FiInfo /> {isAdmin ? "Instructions *" : "Description *"}</label>
                  <input type="text" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Provide details..." className="Play_input" />
                </div>

                {!isAdmin && (
                  <div className="Play_formGroup">
                    <label>Files to Include</label>
                    <div className="Play_fileSwitches">
                      <label><input type="checkbox" checked={submitFiles.html} onChange={(e) => setSubmitFiles({ ...submitFiles, html: e.target.checked })} /> HTML</label>
                      <label><input type="checkbox" checked={submitFiles.css} onChange={(e) => setSubmitFiles({ ...submitFiles, css: e.target.checked })} /> CSS</label>
                    </div>
                  </div>
                )}

                {message && <div className={`Play_message ${message === 'Success!' ? 'success' : 'error'}`}>{message}</div>}

                <button className="Play_submitBtn" onClick={handleSubmit} disabled={isSubmitting}>
                  {isSubmitting ? 'Processing...' : <><FiCheckCircle /> {isAdmin ? 'Publish' : 'Submit'}</>}
                </button>
              </div>
            </div>
          )}

          <textarea className="Play_textarea" value={activeTab === 'html' ? html : activeTab === 'css' ? css : js} onChange={(e) => {
            const val = e.target.value;
            if (activeTab === 'html') setHtml(val);
            else if (activeTab === 'css') setCss(val);
            else setJs(val);
          }} spellCheck="false" />
        </div>

        <div className={`Play_resizer ${isResizing ? 'isResizing' : ''} ${layout === 'col' ? 'Play_resizer_h' : ''}`} onMouseDown={startResizing} />

        <div className="Play_previewSection" style={layout === 'row' ? { width: `${100 - leftWidth}%` } : { height: `${100 - topHeight}%`, width: '100%' }}>
          <div className="Play_previewHeader"><span>Browser Preview</span></div>
          <iframe srcDoc={srcDoc} title="output" sandbox="allow-scripts" className={isResizing ? 'disable-pointer' : ''} />
        </div>
      </div>
    </div>
  );
};

export default Playground;